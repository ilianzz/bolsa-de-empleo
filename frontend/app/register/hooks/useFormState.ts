"use client";

import { useReducer, useMemo } from "react";
import { CampoDinamicoItem, campoDinamicoPublicApi, PasoConfigItem } from "@/lib/adminApi";

// ========== TIPOS ==========
export interface PageState {
    currentStep: number;
    selectedRole: "egresado" | "empresa" | null;
    isSubmitting: boolean;
    submitSuccess: boolean;
    errors: Record<string, string>;
    camposVerificados: Record<string, boolean>;
}

export type PageAction =
    | { type: "SET_STEP"; step: number }
    | { type: "SET_ROLE"; role: "egresado" | "empresa" | null }
    | { type: "SET_SUBMITTING"; value: boolean }
    | { type: "SET_SUCCESS" }
    | { type: "SET_ERRORS"; errors: Record<string, string> }
    | { type: "SET_CAMPO_VERIFICADO"; campo: string; verificado: boolean }
    | { type: "CLEAR_ERROR"; field: string };

// ========== REDUCER ==========
export function pageReducer(state: PageState, action: PageAction): PageState {
    switch (action.type) {
        case "SET_STEP":
            return { ...state, currentStep: action.step };
        case "SET_ROLE":
            return { ...state, selectedRole: action.role, currentStep: 1, errors: {} };
        case "SET_SUBMITTING":
            return { ...state, isSubmitting: action.value };
        case "SET_SUCCESS":
            return { ...state, submitSuccess: true };
        case "SET_ERRORS":
            return { ...state, errors: action.errors };
        case "SET_CAMPO_VERIFICADO":
            return {
                ...state,
                camposVerificados: { ...state.camposVerificados, [action.campo]: action.verificado },
            };
        case "CLEAR_ERROR":
            return { ...state, errors: { ...state.errors, [action.field]: "" } };
        default:
            return state;
    }
}

// ========== HOOK ==========
export function useFormState() {
    const [page, dispatchPage] = useReducer(pageReducer, {
        currentStep: 1,
        selectedRole: null,
        isSubmitting: false,
        submitSuccess: false,
        errors: {},
        camposVerificados: {},
    });

    return { page, dispatchPage };
}

// ========== HOOK: Dynamic Fields ==========
export function useDynamicFields(selectedRole: "egresado" | "empresa" | null) {
    const [dynamicFields, setDynamicFields] = React.useState<CampoDinamicoItem[]>([]);
    const [pasosConfig, setPasosConfig] = React.useState<PasoConfigItem[]>([]);

    React.useEffect(() => {
        const loadDynamicData = async () => {
            try {
                const tipo = selectedRole === "egresado" ? "graduate" : "company";
                if (selectedRole) {
                    const [fields, steps] = await Promise.all([
                        campoDinamicoPublicApi.listar(tipo),
                        campoDinamicoPublicApi.listarPasos(tipo),
                    ]);
                    setDynamicFields(fields);
                    setPasosConfig(steps);
                }
            } catch (error) {
                console.error("Error loading dynamic data:", error);
            }
        };
        loadDynamicData();
    }, [selectedRole]);

    const steps = useMemo(() => {
        if (selectedRole === "egresado") return [1];
        if (pasosConfig.length > 0) {
            return pasosConfig.map((p) => p.paso).sort((a, b) => a - b);
        }
        const uniqueSteps = Array.from(new Set(dynamicFields.map((f) => f.paso))).sort((a, b) => a - b);
        return uniqueSteps.length > 0 ? uniqueSteps : [1];
    }, [dynamicFields, pasosConfig, selectedRole]);

    const totalSteps = useMemo(() => (steps.length > 0 ? Math.max(...steps) : 1), [steps]);

    return { dynamicFields, pasosConfig, steps, totalSteps };
}

import React from "react";
