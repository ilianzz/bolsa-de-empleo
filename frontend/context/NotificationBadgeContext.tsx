"use client";

import React, { createContext, useContext, useMemo } from "react";
import { useNotificationBadges } from "@/hooks/useNotificationBadges";

interface NotificationBadgeContextValue {
    visibleCounts: Record<string, number>;
    unacknowledgedBadges: Set<string>;
    acknowledgeBadge: (badgeKey: string) => void;
    markSectionSeen: (badgeKey: string) => void;
    hasNewNotifications: boolean;
    getBadgeFreshness: (badgeKey: string) => number | null;
}

const NotificationBadgeContext = createContext<NotificationBadgeContextValue | null>(null);

interface NotificationBadgeProviderProps {
    counts: Record<string, number>;
    role: string;
    children: React.ReactNode;
}

export function NotificationBadgeProvider({ counts, role, children }: NotificationBadgeProviderProps) {
    const badgeState = useNotificationBadges(counts, { role });

    const value = useMemo(
        () => ({
            visibleCounts: badgeState.visibleCounts,
            unacknowledgedBadges: badgeState.unacknowledgedBadges,
            acknowledgeBadge: badgeState.acknowledgeBadge,
            markSectionSeen: badgeState.markSectionSeen,
            hasNewNotifications: badgeState.hasNewNotifications,
            getBadgeFreshness: badgeState.getBadgeFreshness,
        }),
        [
            badgeState.visibleCounts,
            badgeState.unacknowledgedBadges,
            badgeState.hasNewNotifications,
            badgeState.markSectionSeen,
            badgeState.acknowledgeBadge,
            badgeState.getBadgeFreshness,
        ],
    );

    return (
        <NotificationBadgeContext.Provider value={value}>
            {children}
        </NotificationBadgeContext.Provider>
    );
}

export function useNotificationBadgeContext(): NotificationBadgeContextValue {
    const ctx = useContext(NotificationBadgeContext);
    if (!ctx) {
        throw new Error(
            "useNotificationBadgeContext debe usarse dentro de un NotificationBadgeProvider",
        );
    }
    return ctx;
}
