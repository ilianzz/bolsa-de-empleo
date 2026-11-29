import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useAutoSave, clearSavedData, hasSavedData } from "../useAutoSave";

describe("useAutoSave", () => {
    beforeEach(() => {
        window.localStorage.clear();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("debería guardar datos en localStorage después del debounce", () => {
        const data = { name: "test", value: 123 };
        renderHook(() =>
            useAutoSave({
                key: "test-key",
                data,
                enabled: true,
            })
        );

        // Avanzar tiempo para que se ejecute el debounce
        act(() => {
            vi.advanceTimersByTime(600);
        });

        const saved = window.localStorage.getItem("register_draft_test-key");
        expect(saved).toBeTruthy();
        expect(JSON.parse(saved!)).toEqual(data);
    });

    it("debería restaurar datos desde localStorage", () => {
        const savedData = { name: "restored", value: 456 };
        window.localStorage.setItem("register_draft_test-key", JSON.stringify(savedData));

        let restoredData: typeof savedData | null = null;
        renderHook(() =>
            useAutoSave({
                key: "test-key",
                data: { name: "", value: 0 },
                enabled: true,
                onRestore: (data) => {
                    restoredData = data as typeof savedData;
                },
            })
        );

        // Avanzar tiempo para que se ejecute el useEffect
        act(() => {
            vi.advanceTimersByTime(100);
        });

        expect(restoredData).toEqual(savedData);
    });

    it("no debería guardar cuando está deshabilitado", () => {
        const data = { name: "test" };
        renderHook(() =>
            useAutoSave({
                key: "test-key",
                data,
                enabled: false,
            })
        );

        act(() => {
            vi.advanceTimersByTime(600);
        });

        expect(window.localStorage.getItem("register_draft_test-key")).toBeNull();
    });
});

describe("clearSavedData", () => {
    it("debería limpiar los datos guardados", () => {
        window.localStorage.setItem("register_draft_test-key", JSON.stringify({ test: true }));
        clearSavedData("test-key");
        expect(window.localStorage.getItem("register_draft_test-key")).toBeNull();
    });
});

describe("hasSavedData", () => {
    it("debería retornar true si hay datos guardados", () => {
        window.localStorage.setItem("register_draft_test-key", JSON.stringify({ test: true }));
        expect(hasSavedData("test-key")).toBe(true);
    });

    it("debería retornar false si no hay datos guardados", () => {
        window.localStorage.removeItem("register_draft_test-key");
        expect(hasSavedData("test-key")).toBe(false);
    });
});
