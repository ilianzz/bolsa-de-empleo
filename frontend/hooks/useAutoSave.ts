"use client";

import { useEffect, useRef } from "react";

// ========== 常量 ==========
const STORAGE_PREFIX = "register_draft_";
const DEBOUNCE_DELAY = 500; // 500ms debounce

// ========== 类型 ==========
interface AutoSaveOptions<T> {
    key: string;
    data: T;
    enabled?: boolean;
    onRestore?: (data: T) => void;
}

// ========== Hook ==========
export function useAutoSave<T>({ key, data, enabled = true, onRestore }: AutoSaveOptions<T>) {
    const storageKey = STORAGE_PREFIX + key;
    const initialLoadDone = useRef(false);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // 加载保存的数据
    useEffect(() => {
        if (!enabled || initialLoadDone.current) return;
        
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved && onRestore) {
                const parsed = JSON.parse(saved) as T;
                onRestore(parsed);
            }
        } catch (error) {
            console.error("Failed to load saved data:", error);
        }
        
        initialLoadDone.current = true;
    }, [enabled, storageKey, onRestore]);

    // 保存数据（debounce）
    useEffect(() => {
        if (!enabled || !initialLoadDone.current) return;
        
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }
        
        saveTimeoutRef.current = setTimeout(() => {
            try {
                localStorage.setItem(storageKey, JSON.stringify(data));
            } catch (error) {
                console.error("Failed to save data:", error);
            }
        }, DEBOUNCE_DELAY);

        return () => {
            if (saveTimeoutRef.current) {
                clearTimeout(saveTimeoutRef.current);
            }
        };
    }, [data, enabled, storageKey]);
}

// ========== 工具函数 ==========

// clearSavedData 清除保存的数据
export function clearSavedData(key: string): void {
    localStorage.removeItem(STORAGE_PREFIX + key);
}

// hasSavedData 检查是否有保存的数据
export function hasSavedData(key: string): boolean {
    return localStorage.getItem(STORAGE_PREFIX + key) !== null;
}
