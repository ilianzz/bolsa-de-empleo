"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";

const STORAGE_KEY_PREFIX = "notification_badges_state_v2";

interface BadgeMeta {
    lastSeenCount: number;
    lastSeenAt: number | null;
    firstSeenAt: number | null;
}

interface UseNotificationBadgesOptions {
    role: string;
}

interface UseNotificationBadgesReturn {
    visibleCounts: Record<string, number>;
    unacknowledgedBadges: Set<string>;
    acknowledgeBadge: (badgeKey: string) => void;
    markSectionSeen: (badgeKey: string) => void;
    hasNewNotifications: boolean;
    getBadgeFreshness: (badgeKey: string) => number | null;
}

function loadState(role: string): Record<string, BadgeMeta> {
    if (typeof window === "undefined") return {};
    try {
        const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}_${role}`);
        if (raw) return JSON.parse(raw) as Record<string, BadgeMeta>;
    } catch {
        // localStorage no disponible o datos corruptos
    }
    return {};
}

function saveState(role: string, state: Record<string, BadgeMeta>): void {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}_${role}`, JSON.stringify(state));
    } catch {
        // localStorage lleno o no disponible
    }
}

const SESSION_ID = typeof window !== "undefined" ? Date.now() + "_" + Math.random() : "";

function broadcastAck(role: string, badgeKey: string, lastSeenCount: number, lastSeenAt: number, firstSeenAt: number | null) {
    try {
        const bc = new BroadcastChannel("notification-badges-sync");
        bc.postMessage({
            type: "badge-acknowledged",
            sessionId: SESSION_ID,
            payload: { badgeKey, role, lastSeenCount, lastSeenAt, firstSeenAt },
        });
        bc.close();
    } catch {
        // BroadcastChannel no disponible
    }
}

export function useNotificationBadges(
    counts: Record<string, number>,
    options: UseNotificationBadgesOptions,
): UseNotificationBadgesReturn {
    const { role } = options;

    const [badgeState, setBadgeState] = useState<Record<string, BadgeMeta>>(() => loadState(role));
    const countsRef = useRef(counts);

    useEffect(() => {
        countsRef.current = counts;
    }, [counts]);

    useEffect(() => {
        setBadgeState(loadState(role));
    }, [role]);

    // ── Cross-tab sync ──
    useEffect(() => {
        if (typeof window === "undefined") return;

        let channel: BroadcastChannel | null = null;
        try {
            channel = new BroadcastChannel("notification-badges-sync");
            channel.onmessage = (event) => {
                if (event.data?.sessionId === SESSION_ID) return;
                const { type, payload } = event.data ?? {};
                if (type === "badge-acknowledged" && payload?.role === role) {
                    setBadgeState((prev) => {
                        const existing = prev[payload.badgeKey];
                        if (existing?.lastSeenAt && existing.lastSeenAt >= payload.lastSeenAt) return prev;
                        return {
                            ...prev,
                            [payload.badgeKey]: {
                                lastSeenCount: payload.lastSeenCount,
                                lastSeenAt: payload.lastSeenAt,
                                firstSeenAt: existing?.firstSeenAt ?? payload.firstSeenAt ?? null,
                            },
                        };
                    });
                }
            };
        } catch { /* BroadcastChannel no disponible */ }

        const handleStorage = (e: StorageEvent) => {
            if (e.key !== `${STORAGE_KEY_PREFIX}_${role}` || !e.newValue) return;
            try {
                const incoming = JSON.parse(e.newValue) as Record<string, BadgeMeta>;
                setBadgeState((prev) => {
                    const merged = { ...prev };
                    let changed = false;
                    for (const [key, meta] of Object.entries(incoming)) {
                        const existing = prev[key];
                        if (!existing || (meta.lastSeenAt && (!existing.lastSeenAt || meta.lastSeenAt > existing.lastSeenAt))) {
                            merged[key] = meta;
                            changed = true;
                        }
                    }
                    return changed ? merged : prev;
                });
            } catch { /* ignore parse errors */ }
        };
        window.addEventListener("storage", handleStorage);

        return () => {
            channel?.close();
            window.removeEventListener("storage", handleStorage);
        };
    }, [role]);

    // ── Sincronizar conteos entrantes con badgeState ──
    useEffect(() => {
        setBadgeState((prev) => {
            const next = { ...prev };
            let changed = false;
            const now = Date.now();

            for (const [key, currentCount] of Object.entries(counts)) {
                const existing = next[key];
                if (existing) {
                    if (currentCount > existing.lastSeenCount) {
                        next[key] = {
                            ...existing,
                            firstSeenAt: existing.firstSeenAt ?? now,
                        };
                        changed = true;
                    }
                } else if (currentCount > 0) {
                    next[key] = {
                        lastSeenCount: 0,
                        lastSeenAt: null,
                        firstSeenAt: now,
                    };
                    changed = true;
                }
            }

            if (changed) {
                saveState(role, next);
                return next;
            }
            return prev;
        });
    }, [counts, role]);

    const { visibleCounts, unacknowledgedBadges } = useMemo(() => {
        const visible: Record<string, number> = {};
        const unack = new Set<string>();

        for (const [key, currentCount] of Object.entries(counts)) {
            const meta = badgeState[key];

            if (!meta) {
                if (currentCount > 0) {
                    visible[key] = currentCount;
                    unack.add(key);
                }
                continue;
            }

            if (currentCount > meta.lastSeenCount) {
                visible[key] = currentCount;
                unack.add(key);
            } else {
                visible[key] = 0;
            }
        }

        return { visibleCounts: visible, unacknowledgedBadges: unack };
    }, [counts, badgeState]);

    const markSectionSeen = useCallback(
        (badgeKey: string) => {
            const currentCount = countsRef.current[badgeKey] ?? 0;
            const now = Date.now();
            const prevState = loadState(role);
            const existing = prevState[badgeKey];
            const firstSeenAt = existing?.firstSeenAt ?? null;

            const next = {
                ...prevState,
                [badgeKey]: {
                    lastSeenCount: currentCount,
                    lastSeenAt: now,
                    firstSeenAt: existing?.firstSeenAt ?? now,
                },
            };

            saveState(role, next);
            broadcastAck(role, badgeKey, currentCount, now, firstSeenAt);
            setBadgeState(next);
        },
        [role],
    );

    const acknowledgeBadge = useCallback(
        (badgeKey: string) => {
            markSectionSeen(badgeKey);
        },
        [markSectionSeen],
    );

    const hasNewNotifications = useMemo(() => unacknowledgedBadges.size > 0, [unacknowledgedBadges]);

    const getBadgeFreshness = useCallback(
        (badgeKey: string): number | null => {
            return badgeState[badgeKey]?.firstSeenAt ?? null;
        },
        [badgeState],
    );

    return {
        visibleCounts,
        unacknowledgedBadges,
        acknowledgeBadge,
        markSectionSeen,
        hasNewNotifications,
        getBadgeFreshness,
    };
}
