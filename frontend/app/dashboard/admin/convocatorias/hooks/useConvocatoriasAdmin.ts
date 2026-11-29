"use client";

import { useReducer, useCallback, useEffect, useState } from "react";
import { convocatoriaAdminApi, ConvocatoriaAdminItem, Paginated, EmpresaAdminItem } from "@/lib/adminApi";
import { sileo } from "@/lib/sileo";
import { useAuthReady } from "@/lib/useAuthFetch";

export type AccionModal = {
    conv: ConvocatoriaAdminItem;
    accion: "aprobada" | "rechazada" | "observaciones";
} | null;

export type CrudModal = {
    conv?: ConvocatoriaAdminItem;
    type: "editar" | "pausar" | "cancelar" | "cerrar";
} | null;

type State = {
    data: Paginated<ConvocatoriaAdminItem> | null;
    loading: boolean;
    filtroEstado: string;
    filtroSalarioMin: string;
    filtroSalarioMax: string;
    page: number;
    modal: AccionModal;
    motivo: string;
    observaciones: string;
    categoriasSeleccionadas: string[];
    procesando: boolean;
    crudModal: CrudModal;
    crudMotivo: string;
};

export type Action =
    | { type: "SET_DATA"; payload: Paginated<ConvocatoriaAdminItem> | null }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_FILTRO_ESTADO"; payload: string }
    | { type: "SET_FILTRO_SALARIO_MIN"; payload: string }
    | { type: "SET_FILTRO_SALARIO_MAX"; payload: string }
    | { type: "SET_PAGE"; payload: number }
    | { type: "SET_MODAL"; payload: AccionModal }
    | { type: "SET_MOTIVO"; payload: string }
    | { type: "SET_OBSERVACIONES"; payload: string }
    | { type: "SET_CATEGORIAS_SELECCIONADAS"; payload: string[] }
    | { type: "SET_PROCESANDO"; payload: boolean }
    | { type: "SET_CRUD_MODAL"; payload: CrudModal }
    | { type: "SET_CRUD_MOTIVO"; payload: string };

const initialState: State = {
    data: null,
    loading: true,
    filtroEstado: "",
    filtroSalarioMin: "",
    filtroSalarioMax: "",
    page: 1,
    modal: null,
    motivo: "",
    observaciones: "",
    categoriasSeleccionadas: [],
    procesando: false,
    crudModal: null,
    crudMotivo: "",
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_DATA": return { ...state, data: action.payload };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_FILTRO_ESTADO": return { ...state, filtroEstado: action.payload, page: 1 };
        case "SET_FILTRO_SALARIO_MIN": return { ...state, filtroSalarioMin: action.payload, page: 1 };
        case "SET_FILTRO_SALARIO_MAX": return { ...state, filtroSalarioMax: action.payload, page: 1 };
        case "SET_PAGE": return { ...state, page: action.payload };
        case "SET_MODAL": {
            const preCats = action.payload?.conv?.categorias_ids || [];
            return { ...state, modal: action.payload, motivo: "", observaciones: "", categoriasSeleccionadas: preCats };
        }
        case "SET_MOTIVO": return { ...state, motivo: action.payload };
        case "SET_OBSERVACIONES": return { ...state, observaciones: action.payload };
        case "SET_CATEGORIAS_SELECCIONADAS": return { ...state, categoriasSeleccionadas: action.payload };
        case "SET_PROCESANDO": return { ...state, procesando: action.payload };
        case "SET_CRUD_MODAL": return { ...state, crudModal: action.payload, crudMotivo: "" };
        case "SET_CRUD_MOTIVO": return { ...state, crudMotivo: action.payload };
        default: return state;
    }
}

export function useConvocatoriasAdmin() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { filtroEstado, filtroSalarioMin, filtroSalarioMax, page, modal, motivo, observaciones } = state;
    const [detalleConv, setDetalleConv] = useState<Record<string, any> | null>(null);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);
    const [categoriasCache, setCategoriasCache] = useState<unknown[] | undefined>(undefined);

    const cargar = useCallback(async () => {
        if (filtroSalarioMin && filtroSalarioMax && Number(filtroSalarioMax) < Number(filtroSalarioMin)) {
            dispatch({ type: "SET_DATA", payload: null });
            return;
        }
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            const apiFilters: Record<string, unknown> = {
                estado: filtroEstado || undefined,
                page,
                page_size: 10,
            };
            if (filtroSalarioMin !== "" && Number(filtroSalarioMin) > 0) apiFilters.salario_min = Number(filtroSalarioMin);
            if (filtroSalarioMax !== "" && Number(filtroSalarioMax) > 0) apiFilters.salario_max = Number(filtroSalarioMax);
            const res = await convocatoriaAdminApi.listar(apiFilters);
            dispatch({ type: "SET_DATA", payload: res });
        } catch {
            sileo.error({ description: "Error al cargar convocatorias." });
        } finally {
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, [filtroEstado, filtroSalarioMin, filtroSalarioMax, page]);

    const isReady = useAuthReady();
    useEffect(() => { if (isReady) cargar(); }, [isReady, cargar]);

    const verDetalle = async (conv: ConvocatoriaAdminItem) => {
        setCargandoDetalle(true);
        try {
            const detalle = await convocatoriaAdminApi.detalle(conv.id);
            setDetalleConv(detalle);
        } catch {
            sileo.error({ description: "Error al cargar detalle." });
        } finally {
            setCargandoDetalle(false);
        }
    };

    const ejecutarAccion = async () => {
        if (!modal) return;
        dispatch({ type: "SET_PROCESANDO", payload: true });
        try {
            if (modal.accion === "observaciones") {
                await convocatoriaAdminApi.accion(
                    modal.conv.id,
                    modal.conv.estado,
                    undefined,
                    observaciones
                );
                sileo.success({ description: "Observaciones agregadas exitosamente." });
            } else {
                await convocatoriaAdminApi.accion(
                    modal.conv.id,
                    modal.accion,
                    modal.accion === "rechazada" ? motivo : undefined,
                    observaciones || undefined,
                    modal.accion === "aprobada" ? state.categoriasSeleccionadas : undefined
                );
                sileo.success({ description: `Convocatoria ${modal.accion} exitosamente.` });
            }
            window.dispatchEvent(new CustomEvent('badges-update'));
            dispatch({ type: "SET_MODAL", payload: null });
            setDetalleConv(null);
            cargar();
        } catch {
            sileo.error({ description: "Error al procesar la acción." });
        } finally {
            dispatch({ type: "SET_PROCESANDO", payload: false });
        }
    };

    const ejecutarCrud = async () => {
        if (!state.crudModal) return;
        dispatch({ type: "SET_PROCESANDO", payload: true });
        try {
            const cm = state.crudModal;
            switch (cm.type) {
                case "pausar": {
                    const pausada = cm.conv?.estado !== "pausada";
                    await convocatoriaAdminApi.pausar(cm.conv!.id, pausada);
                    sileo.success({ description: `Convocatoria ${pausada ? "pausada" : "reanudada"}.` });
                    break;
                }
                case "cancelar":
                    await convocatoriaAdminApi.cancelar(cm.conv!.id, state.crudMotivo);
                    sileo.success({ description: "Convocatoria cancelada." });
                    break;
                case "cerrar":
                    await convocatoriaAdminApi.cerrar(cm.conv!.id);
                    sileo.success({ description: "Convocatoria cerrada." });
                    break;
                case "editar":
                    sileo.warning({ description: "La edición masiva no está implementada." });
                    break;
            }
            window.dispatchEvent(new CustomEvent('badges-update'));
            dispatch({ type: "SET_CRUD_MODAL", payload: null });
            setDetalleConv(null);
            cargar();
        } catch {
            sileo.error({ description: "Error al procesar la acción." });
        } finally {
            dispatch({ type: "SET_PROCESANDO", payload: false });
        }
    };

    return {
        state,
        dispatch,
        cargar,
        detalleConv,
        setDetalleConv,
        cargandoDetalle,
        verDetalle,
        ejecutarAccion,
        ejecutarCrud,
        categoriasCache,
        setCategoriasCache,
    };
}
