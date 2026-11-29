"use client";

import React, { useEffect, useReducer, useCallback, useRef, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import {
    egresadoAdminApi,
    EgresadoAdminItem,
    CampoDinamicoItem,
    RegistradoAdminItem,
    EgresadoCatalogOption,
    EgresadoResumenConteo,
} from "@/lib/adminApi";
import { campoDinamicoPublicApi } from "@/lib/admin/campos-dinamicos";
import { Paginated } from "@/lib/admin/types";
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";
import { showEmptyDataNotification, showConnectionError } from "@/lib/api";
import { Users, UserCheck, UserX, Award } from "lucide-react";
import dynamic from "next/dynamic";

// Sub-componentes
import { EgresadoFilters } from "@/components/admin/egresados/EgresadoFilters";
import { DeleteEgresadoModal } from "@/components/admin/egresados/DeleteEgresadoModal";
import { RegistradoFilters } from "@/components/admin/egresados/RegistradoFilters";
import { EgresadoDetailDrawer } from "@/components/admin/egresados/EgresadoDetailDrawer";
import { CrearEgresadoModal } from "@/components/admin/egresados/CrearEgresadoModal";

const EgresadoTable = dynamic(() => import("@/components/admin/egresados/EgresadoTable").then(mod => mod.EgresadoTable), { ssr: false });
const RegistradoTable = dynamic(() => import("@/components/admin/egresados/RegistradoTable").then(mod => mod.RegistradoTable), { ssr: false });

type State = {
    section: "egresados" | "registrados";
    data: Paginated<EgresadoAdminItem> | null;
    registradosData: Paginated<RegistradoAdminItem> | null;
    loading: boolean;
    regLoading: boolean;
    q: string;
    nivel: string;
    titulo: string;
    programa: string;
    sortName: "" | "asc" | "desc";
    empleado: string;
    hasDuplicates: string;
    page: number;
    regQ: string;
    regActive: string;
    regVerified: string;
    regPage: number;
    procesando: string | null;
    camposDinamicos: CampoDinamicoItem[];
    deleteModal: EgresadoAdminItem | null;
    detailId: string | null;
    crearModal: boolean;
};

type Action =
    | { type: "SET_SECTION"; payload: "egresados" | "registrados" }
    | { type: "SET_DATA"; payload: Paginated<EgresadoAdminItem> | null }
    | { type: "SET_REG_DATA"; payload: Paginated<RegistradoAdminItem> | null }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_REG_LOADING"; payload: boolean }
    | { type: "SET_Q"; payload: string }
    | { type: "SET_NIVEL"; payload: string }
    | { type: "SET_TITULO"; payload: string }
    | { type: "SET_PROGRAMA"; payload: string }
    | { type: "SET_SORT_NAME"; payload: "" | "asc" | "desc" }
    | { type: "SET_EMPLEADO"; payload: string }
    | { type: "SET_HAS_DUPLICATES"; payload: string }
    | { type: "SET_PAGE"; payload: number }
    | { type: "SET_REG_Q"; payload: string }
    | { type: "SET_REG_ACTIVE"; payload: string }
    | { type: "SET_REG_VERIFIED"; payload: string }
    | { type: "SET_REG_PAGE"; payload: number }
    | { type: "SET_PROCESANDO"; payload: string | null }
    | { type: "SET_DELETE_MODAL"; payload: EgresadoAdminItem | null }
    | { type: "SET_CAMPOS_DINAMICOS"; payload: CampoDinamicoItem[] }
    | { type: "SET_LOAD_SUCCESS"; payload: { data: Paginated<EgresadoAdminItem>, campos?: CampoDinamicoItem[] } }
    | { type: "SET_DETAIL_ID"; payload: string | null }
    | { type: "SET_CREAR_MODAL"; payload: boolean }
    | { type: "RESET_FILTERS" }
    | { type: "RESET_REG_FILTERS" };

const initialState: State = {
    section: "egresados",
    data: null,
    registradosData: null,
    loading: true,
    regLoading: false,
    q: "",
    nivel: "",
    titulo: "",
    programa: "",
    sortName: "",
    empleado: "",
    hasDuplicates: "",
    page: 1,
    regQ: "",
    regActive: "",
    regVerified: "",
    regPage: 1,
    procesando: null,
    deleteModal: null,
    camposDinamicos: [],
    detailId: null,
    crearModal: false,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_SECTION": return { ...state, section: action.payload };
        case "SET_DATA": return { ...state, data: action.payload };
        case "SET_REG_DATA": return { ...state, registradosData: action.payload };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_REG_LOADING": return { ...state, regLoading: action.payload };
        case "SET_Q": return { ...state, q: action.payload, page: 1 };
        case "SET_NIVEL": return { ...state, nivel: action.payload, programa: "", page: 1 };
        case "SET_TITULO": return { ...state, titulo: action.payload, page: 1 };
        case "SET_PROGRAMA": return { ...state, programa: action.payload, page: 1 };
        case "SET_SORT_NAME": return { ...state, sortName: action.payload, page: 1 };
        case "SET_EMPLEADO": return { ...state, empleado: action.payload, page: 1 };
        case "SET_HAS_DUPLICATES": return { ...state, hasDuplicates: action.payload, page: 1 };
        case "SET_PAGE": return { ...state, page: action.payload };
        case "SET_REG_Q": return { ...state, regQ: action.payload, regPage: 1 };
        case "SET_REG_ACTIVE": return { ...state, regActive: action.payload, regPage: 1 };
        case "SET_REG_VERIFIED": return { ...state, regVerified: action.payload, regPage: 1 };
        case "SET_REG_PAGE": return { ...state, regPage: action.payload };
        case "SET_PROCESANDO": return { ...state, procesando: action.payload };
        case "SET_DELETE_MODAL": return { ...state, deleteModal: action.payload };
        case "SET_CAMPOS_DINAMICOS": return { ...state, camposDinamicos: action.payload };
        case "SET_LOAD_SUCCESS":
            return {
                ...state,
                loading: false,
                data: action.payload.data,
                camposDinamicos: action.payload.campos || state.camposDinamicos
            };
        case "SET_DETAIL_ID": return { ...state, detailId: action.payload };
        case "SET_CREAR_MODAL": return { ...state, crearModal: action.payload };
        case "RESET_FILTERS": return { ...state, q: "", nivel: "", titulo: "", programa: "", sortName: "", empleado: "", hasDuplicates: "", page: 1 };
        case "RESET_REG_FILTERS": return { ...state, regQ: "", regActive: "", regVerified: "", regPage: 1 };
        default: return state;
    }
}

// ─── Tarjeta de resumen ───────────────────────────────────────────────────────
function ResumenCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
    return (
        <div className={`flex items-center gap-3 bg-panel-bg rounded-xl border px-4 py-3 shadow-sm ${color}`}>
            <div className={`p-2 rounded-lg bg-current/10`}>
                <Icon size={16} className="shrink-0" />
            </div>
            <div>
                <p className="text-lg font-black leading-tight">{value}</p>
                <p className="text-[10px] text-gray-500 font-medium">{label}</p>
            </div>
        </div>
    );
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function EgresadosAdminPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const [catalogos, setCatalogos] = useState<{
        niveles: EgresadoCatalogOption[];
        programas: EgresadoCatalogOption[];
        areas: EgresadoCatalogOption[];
    }>({
        niveles: [{ value: "", label: "Todos los niveles" }],
        programas: [{ value: "", label: "Todos los programas" }],
        areas: [{ value: "", label: "Todas las áreas y títulos" }],
    });
    const [resumen, setResumen] = useState<EgresadoResumenConteo | null>(null);
    const {
        section, data, registradosData, loading, regLoading,
        q, nivel, programa, sortName, empleado, hasDuplicates,
        page, regQ, regActive, regVerified, regPage,
        procesando, deleteModal, camposDinamicos, detailId, crearModal,
    } = state;
    const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isReady = useAuthReady();

    // Cargar resumen-conteo al montar
    useEffect(() => {
        if (!isReady) return;
        egresadoAdminApi.obtenerResumenConteo()
            .then(setResumen)
            .catch(() => { /* silencioso */ });
    }, [isReady]);

    // Recargar catálogos según el nivel (programas dependen del nivel)
    useEffect(() => {
        if (!isReady) return;
        egresadoAdminApi.obtenerCatalogos(nivel ? { nivel } : undefined)
            .then(setCatalogos)
            .catch(() => sileo.warning({ description: "No se pudieron cargar catálogos dinámicos de filtros." }));
    }, [isReady, nivel]);

    const cargar = useCallback(async (search: string, niv: string, prog: string, sort: "" | "asc" | "desc", emp: string, hasDup: string, pg: number) => {
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            let campos: CampoDinamicoItem[] | undefined;
            if (camposDinamicos.length === 0) {
                const resCampos = await campoDinamicoPublicApi.listar("graduate") as CampoDinamicoItem[];
                campos = resCampos.filter((c: CampoDinamicoItem) => c.is_active);
            }

            const params: Record<string, unknown> = { page: pg, page_size: 15 };
            if (search) params.q = search;
            if (niv) params.nivel = niv;
            if (prog) params.carrera_id = prog;
            if (sort) params.sort_name = sort;
            if (emp === "true") params.empleado = true;
            if (emp === "false") params.empleado = false;
            if (hasDup === "true") params.has_duplicates = true;

            const resData = await egresadoAdminApi.listar(params) as Paginated<EgresadoAdminItem>;
            dispatch({ type: "SET_LOAD_SUCCESS", payload: { data: resData, campos } });
        } catch {
            sileo.error({ description: "Error al cargar egresados." });
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, [camposDinamicos.length]);

    const cargarRegistrados = useCallback(async (search: string, active: string, verified: string, pg: number) => {
        dispatch({ type: "SET_REG_LOADING", payload: true });
        try {
            // Cargar campos dinámicos si no están
            let campos: CampoDinamicoItem[] | undefined;
            if (camposDinamicos.length === 0) {
                const resCampos = await campoDinamicoPublicApi.listar("graduate") as CampoDinamicoItem[];
                campos = resCampos.filter((c: CampoDinamicoItem) => c.is_active);
                if (campos) dispatch({ type: "SET_CAMPOS_DINAMICOS", payload: campos });
            }

            const params: Record<string, unknown> = { page: pg, page_size: 15 };
            if (search) params.q = search;
            if (active === "true") params.is_active = true;
            if (active === "false") params.is_active = false;
            if (verified === "true") params.is_verified = true;
            if (verified === "false") params.is_verified = false;

            const res = await egresadoAdminApi.listarRegistrados(params) as Paginated<RegistradoAdminItem>;
            dispatch({ type: "SET_REG_DATA", payload: res });
        } catch {
            sileo.error({ description: "Error al cargar registrados." });
        } finally {
            dispatch({ type: "SET_REG_LOADING", payload: false });
        }
    }, [camposDinamicos.length]);

    useEffect(() => {
        if (!isReady) return;
        if (section !== "egresados") return;
        if (searchRef.current) clearTimeout(searchRef.current);
        searchRef.current = setTimeout(() => cargar(q, nivel, programa, sortName, empleado, hasDuplicates, page), (q || programa) ? 400 : 0);
        return () => {
            if (searchRef.current) clearTimeout(searchRef.current);
        };
    }, [isReady, section, q, nivel, programa, sortName, empleado, hasDuplicates, page, cargar]);

    useEffect(() => {
        if (!loading && data && data.total === 0 && section === "egresados") {
            showEmptyDataNotification("No se encontraron egresados con los filtros actuales.");
        }
    }, [loading, data, section]);

    useEffect(() => {
        if (!isReady) return;
        if (section !== "registrados") return;
        if (searchRef.current) clearTimeout(searchRef.current);
        searchRef.current = setTimeout(() => cargarRegistrados(regQ, regActive, regVerified, regPage), regQ ? 400 : 0);
        return () => {
            if (searchRef.current) clearTimeout(searchRef.current);
        };
    }, [isReady, section, regQ, regActive, regVerified, regPage, cargarRegistrados]);

    const handleDelete = async (numeroDocumento: string) => {
        if (!deleteModal) return;
        dispatch({ type: "SET_PROCESANDO", payload: deleteModal.id });
        try {
            await egresadoAdminApi.eliminarPorDocumento(deleteModal.id, numeroDocumento);
            sileo.success({ description: "Egresado eliminado." });
            dispatch({ type: "SET_DELETE_MODAL", payload: null });
            cargar(q, nivel, programa, sortName, empleado, hasDuplicates, page);
        } catch {
            sileo.error({ description: "Error al eliminar." });
        } finally {
            dispatch({ type: "SET_PROCESANDO", payload: null });
        }
    };

    return (
        <AdminLayout title="Egresados" subtitle="Gestión y consulta de egresados registrados">

            {/* Tarjetas de resumen-conteo */}
            {resumen && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    <ResumenCard
                        label={typeof resumen.total_unicos === "number" ? "Total Personas (únicos)" : "Total Egresados"}
                        value={(typeof resumen.total_unicos === "number" ? resumen.total_unicos : resumen.total_egresados).toLocaleString()}
                        icon={Users}
                        color="text-brand-dark border-gray-500"
                    />
                    <ResumenCard
                        label="Con Cuenta"
                        value={resumen.con_cuenta.toLocaleString()}
                        icon={UserCheck}
                        color="text-blue-600 border-gray-500"
                    />
                    <ResumenCard
                        label="Sin Cuenta"
                        value={resumen.sin_cuenta.toLocaleString()}
                        icon={UserX}
                        color="text-gray-500 border-gray-500"
                    />
                    <ResumenCard
                        label="Titulados Múltiples"
                        value={resumen.total_titulados_multiple.toLocaleString()}
                        icon={Award}
                        color={resumen.total_titulados_multiple > 0 ? "text-purple-600 border-gray-500" : "text-gray-400 border-gray-500"}
                    />
                </div>
            )}

            {/* Tabs Egresados / Registrados */}
            <div className="mb-4 inline-flex rounded-xl border border-gray-500 bg-panel-bg p-1 shadow-sm">
                <button
                    type="button"
                    onClick={() => dispatch({ type: "SET_SECTION", payload: "egresados" })}
                    className={`px-4 py-2 text-sm rounded-lg transition ${section === "egresados" ? "bg-brand-dark text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                    Egresados
                </button>
                <button
                    type="button"
                    onClick={() => dispatch({ type: "SET_SECTION", payload: "registrados" })}
                    className={`px-4 py-2 text-sm rounded-lg transition ${section === "registrados" ? "bg-brand-dark text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                    Registrados
                </button>
            </div>

            {section === "egresados" ? (
                <>
                    <EgresadoFilters
                        q={q} nivel={nivel} programa={programa}
                        sortName={sortName} hasDuplicates={hasDuplicates}
                        niveles={catalogos.niveles}
                        programas={nivel ? catalogos.programas.filter(p => !p.nivel || p.nivel.toLowerCase() === nivel.toLowerCase()) : catalogos.programas}
                        total={data?.total ?? 0}
                        totalUnicos={data?.total_unicos}
                        dispatch={dispatch as (action: unknown) => void}
                        onRefresh={() => cargar(q, nivel, programa, sortName, empleado, hasDuplicates, page)}
                        onCrear={() => dispatch({ type: "SET_CREAR_MODAL", payload: true })}
                    />

                    <EgresadoTable
                        data={data} loading={loading}
                        procesando={procesando} page={page}
                        onPageChange={(p: number) => dispatch({ type: "SET_PAGE", payload: p })}
                        onResetFilters={() => dispatch({ type: "RESET_FILTERS" })}
                        onVerDetalle={(id: string) => dispatch({ type: "SET_DETAIL_ID", payload: id })}
                        onDelete={(eg) => dispatch({ type: "SET_DELETE_MODAL", payload: eg })}
                        hayFiltros={!!(q || nivel || programa || sortName || empleado || hasDuplicates)}
                    />

                    {deleteModal && (
                        <DeleteEgresadoModal
                            egresado={deleteModal}
                            onClose={() => dispatch({ type: "SET_DELETE_MODAL", payload: null })}
                            onConfirm={handleDelete}
                            procesando={procesando === deleteModal.id}
                        />
                    )}
                </>
            ) : (
                <>
                    <RegistradoFilters
                        q={regQ}
                        active={regActive}
                        total={registradosData?.total ?? 0}
                        dispatch={(action: unknown) => dispatch(action as Action)}
                        onRefresh={() => cargarRegistrados(regQ, regActive, regVerified, regPage)}
                    />

                    <RegistradoTable
                        data={registradosData}
                        loading={regLoading}
                        page={regPage}
                        procesando={null}
                        onPageChange={(p) => dispatch({ type: "SET_REG_PAGE", payload: p })}
                        onResetFilters={() => dispatch({ type: "RESET_REG_FILTERS" })}
                        hayFiltros={!!(regQ || regActive || regVerified)}
                        onVerDetalle={(id: string) => dispatch({ type: "SET_DETAIL_ID", payload: id })}
                        onDelete={() => {}}
                    />
                </>
            )}

            {/* Drawer de detalle de egresado */}
            <EgresadoDetailDrawer
                egresadoId={detailId}
                onClose={() => dispatch({ type: "SET_DETAIL_ID", payload: null })}
            />

            {/* Modal de creación */}
            {crearModal && (
                <CrearEgresadoModal
                    onClose={() => dispatch({ type: "SET_CREAR_MODAL", payload: false })}
                    onCreado={() => cargar(q, nivel, programa, sortName, empleado, hasDuplicates, page)}
                />
            )}
        </AdminLayout>
    );
}
