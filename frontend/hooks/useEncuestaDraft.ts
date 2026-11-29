"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { EncuestaPasoConfig, EncuestaCampoConfig, SeccionConfigItem } from "@/lib/adminApi";

const DRAFT_PREFIX = "encuesta_draft_";
const DEBOUNCE_MS = 2000;

export interface EncuestaDraftData {
    encuestaId: string | null;
    rolDestino: string;
    nombre: string;
    descripcion: string;
    activa: boolean;
    version: number;
    pasos: EncuestaPasoConfig[];
    campos: EncuestaCampoConfig[];
    secciones: SeccionConfigItem[];
    savedAt: number;
}

export type DraftStatus = "idle" | "saving" | "saved" | "unsaved";

interface UseEncuestaDraftOptions {
    encuestaId: string | null;
    rolDestino: string;
    nombre: string;
    descripcion: string;
    activa: boolean;
    version: number;
    pasos: EncuestaPasoConfig[];
    campos: EncuestaCampoConfig[];
    secciones: SeccionConfigItem[];
    enabled?: boolean;
}

export function useEncuestaDraft({
    encuestaId, rolDestino, nombre, descripcion, activa, version,
    pasos, campos, secciones, enabled = true,
}: UseEncuestaDraftOptions) {
    const [status, setStatus] = useState<DraftStatus>("idle");
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const storageKey = DRAFT_PREFIX + (encuestaId || `new-${rolDestino}`);
    const mountedRef = useRef(false);

    const clearDraft = useCallback(() => {
        localStorage.removeItem(storageKey);
        setStatus("idle");
    }, [storageKey]);

    const saveDraft = useCallback(() => {
        if (!enabled) return;
        const data: EncuestaDraftData = {
            encuestaId, rolDestino, nombre, descripcion, activa, version,
            pasos, campos, secciones, savedAt: Date.now(),
        };
        try {
            localStorage.setItem(storageKey, JSON.stringify(data));
            setStatus("saved");
        } catch {
            // localStorage full or unavailable
        }
    }, [enabled, encuestaId, rolDestino, nombre, descripcion, activa, version, pasos, campos, secciones, storageKey]);

    useEffect(() => {
        if (!enabled) return;
        if (!mountedRef.current) {
            mountedRef.current = true;
            return;
        }
        setStatus("unsaved");
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            setStatus("saving");
            saveDraft();
        }, DEBOUNCE_MS);
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [enabled, nombre, descripcion, activa, version, pasos, campos, secciones, saveDraft]);

    const getSavedDraft = useCallback((): EncuestaDraftData | null => {
        try {
            const raw = localStorage.getItem(storageKey);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }, [storageKey]);

    const hasDraft = useCallback((): boolean => {
        return localStorage.getItem(storageKey) !== null;
    }, [storageKey]);

    return { status, clearDraft, saveDraft, getSavedDraft, hasDraft, setStatus };
}
