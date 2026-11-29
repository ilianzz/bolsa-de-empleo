"use client";

import { useEffect, useReducer, useCallback, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { empresaAdminApi, EmpresaAdminItem, EmpresaStats, Paginated, campoDinamicoApi, CampoDinamicoItem } from "@/lib/adminApi";
import { Building2, CheckCircle, Clock, PauseCircle, XCircle, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { sileo } from "@/lib/sileo";
import { showEmptyDataNotification } from "@/lib/api";
import { useAuthReady } from "@/lib/useAuthFetch";
import { EmpresaFilters } from "@/components/admin/empresas/EmpresaFilters";

const EmpresaTable = dynamic(() => import("@/components/admin/empresas/EmpresaTable").then(mod => mod.EmpresaTable), { ssr: false });
import { CrearEmpresaModal } from "@/components/admin/empresas/CrearEmpresaModal";
import { EmpresaDetailDrawer } from "@/components/admin/empresas/EmpresaDetailDrawer";
import { ModalShell } from "@/components/ui/modal";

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

type AccionModal = {
    empresa: EmpresaAdminItem;
} | null;

type TabModal = "detalle" | "editar" | "crear" | null;

type State = {
    data: Paginated<EmpresaAdminItem> | null;
    loading: boolean;
    filtroEstado: string;
    page: number;
    modal: AccionModal;
    motivo: string;
    procesando: boolean;
    elimConfirm: string | null;
    camposDinamicos: CampoDinamicoItem[];
    tabModal: TabModal;
    selectedEmpresa: EmpresaAdminItem | null;
};

type Action =
    | { type: "SET_DATA"; payload: Paginated<EmpresaAdminItem> | null }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_FILTRO_ESTADO"; payload: string }
    | { type: "SET_PAGE"; payload: number }
    | { type: "SET_MODAL"; payload: AccionModal }
    | { type: "SET_MOTIVO"; payload: string }
    | { type: "SET_PROCESANDO"; payload: boolean }
    | { type: "SET_ELIM_CONFIRM"; payload: string | null }
    | { type: "SET_CAMPOS_DINAMICOS"; payload: CampoDinamicoItem[] }
    | { type: "SET_TAB_MODAL"; payload: TabModal }
    | { type: "SET_SELECTED_EMPRESA"; payload: EmpresaAdminItem | null };

const initialState: State = {
    data: null,
    loading: true,
    filtroEstado: "",
    page: 1,
    modal: null,
    motivo: "",
    procesando: false,
    elimConfirm: null,
    camposDinamicos: [],
    tabModal: null,
    selectedEmpresa: null,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_DATA": return { ...state, data: action.payload };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_FILTRO_ESTADO": return { ...state, filtroEstado: action.payload, page: 1 };
        case "SET_PAGE": return { ...state, page: action.payload };
        case "SET_MODAL": return { ...state, modal: action.payload, motivo: "" };
        case "SET_MOTIVO": return { ...state, motivo: action.payload };
        case "SET_PROCESANDO": return { ...state, procesando: action.payload };
        case "SET_ELIM_CONFIRM": return { ...state, elimConfirm: action.payload };
        case "SET_CAMPOS_DINAMICOS": return { ...state, camposDinamicos: action.payload };
        case "SET_TAB_MODAL": return { ...state, tabModal: action.payload };
        case "SET_SELECTED_EMPRESA": return { ...state, selectedEmpresa: action.payload };
        default: return state;
    }
}

export default function EmpresasAdminPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { data, loading, filtroEstado, page, modal, motivo, procesando, elimConfirm, tabModal, selectedEmpresa } = state;
    const [stats, setStats] = useState<EmpresaStats | null>(null);
    const isReady = useAuthReady();

    const cargar = useCallback(async () => {
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            if (state.camposDinamicos.length === 0) {
                const resCampos = await campoDinamicoApi.listar("company");
                dispatch({ type: "SET_CAMPOS_DINAMICOS", payload: resCampos.filter(c => c.is_active) });
            }

            const res = await empresaAdminApi.listar({
                estado: filtroEstado || undefined,
                page,
                page_size: 10,
            });
            dispatch({ type: "SET_DATA", payload: res });
        } catch {
            sileo.error({ description: "Error al cargar empresas." });
        } finally {
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, [filtroEstado, page, state.camposDinamicos.length]);

    useEffect(() => { if (!isReady) return; cargar(); }, [isReady, cargar]);

    useEffect(() => {
        if (!loading && data && data.total === 0) {
            showEmptyDataNotification("No se encontraron empresas.");
        }
    }, [loading, data]);

    useEffect(() => {
        if (!isReady) return;
        empresaAdminApi.stats().then(setStats).catch(() => {});
    }, [isReady]);

    const ejecutarSuspension = async () => {
        if (!modal) return;
        dispatch({ type: "SET_PROCESANDO", payload: true });
        try {
            await empresaAdminApi.accion(modal.empresa.id, "suspendida", motivo);
            sileo.success({ description: "Empresa suspendida exitosamente." });
            dispatch({ type: "SET_MODAL", payload: null });
            cargar();
            empresaAdminApi.stats().then(setStats).catch(() => {});
        } catch {
            sileo.error({ description: "Error al suspender la empresa." });
        } finally {
            dispatch({ type: "SET_PROCESANDO", payload: false });
        }
    };

    const eliminar = async (id: string) => {
        try {
            await empresaAdminApi.eliminar(id);
            sileo.success({ description: "Empresa eliminada." });
            dispatch({ type: "SET_ELIM_CONFIRM", payload: null });
            cargar();
            empresaAdminApi.stats().then(setStats).catch(() => {});
        } catch {
            sileo.error({ description: "Error al eliminar." });
        }
    };

    const verDetalle = (emp: EmpresaAdminItem) => {
        dispatch({ type: "SET_SELECTED_EMPRESA", payload: emp });
        dispatch({ type: "SET_TAB_MODAL", payload: "detalle" });
    };

    const cerrarDetalle = () => {
        dispatch({ type: "SET_SELECTED_EMPRESA", payload: null });
        dispatch({ type: "SET_TAB_MODAL", payload: null });
    };

    const abrirEditar = (emp: EmpresaAdminItem) => {
        dispatch({ type: "SET_SELECTED_EMPRESA", payload: emp });
        dispatch({ type: "SET_TAB_MODAL", payload: "editar" });
    };

    const abrirCrear = () => {
        dispatch({ type: "SET_SELECTED_EMPRESA", payload: null });
        dispatch({ type: "SET_TAB_MODAL", payload: "crear" });
    };

    const onEmpresaGuardada = () => {
        dispatch({ type: "SET_TAB_MODAL", payload: null });
        cargar();
        empresaAdminApi.stats().then(setStats).catch(() => {});
    };

    return (
        <AdminLayout title="Empresas" subtitle="Gestión de empresas registradas en la plataforma">

            {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                    <ResumenCard label="Total Empresas" value={stats.total.toLocaleString()} icon={Building2} color="text-brand-dark border-gray-500" />
                    <ResumenCard label="Aprobadas" value={stats.aprobadas.toLocaleString()} icon={CheckCircle} color="text-emerald-600 border-gray-500" />
                    <ResumenCard label="Pendientes" value={stats.pendientes.toLocaleString()} icon={Clock} color="text-amber-600 border-gray-500" />
                    <ResumenCard label="Suspendidas" value={stats.suspendidas.toLocaleString()} icon={PauseCircle} color="text-gray-500 border-gray-500" />
                    <ResumenCard label="Rechazadas" value={stats.rechazadas.toLocaleString()} icon={XCircle} color="text-red-600 border-gray-500" />
                </div>
            )}

            <EmpresaFilters
                filtroEstado={filtroEstado}
                total={data?.total ?? 0}
                onEstadoChange={(value) => dispatch({ type: "SET_FILTRO_ESTADO", payload: value })}
                onRefresh={cargar}
                onCrear={abrirCrear}
            />

            <EmpresaTable
                data={data}
                loading={loading}
                camposDinamicos={state.camposDinamicos}
                page={page}
                onPageChange={(p) => dispatch({ type: "SET_PAGE", payload: p })}
                onSuspender={(emp) => dispatch({ type: "SET_MODAL", payload: { empresa: emp } })}
                onDelete={(id) => dispatch({ type: "SET_ELIM_CONFIRM", payload: id })}
                onVerDetalle={verDetalle}
                onEditar={abrirEditar}
            />

            {/* Detail Drawer */}
            {tabModal === "detalle" && (
                <EmpresaDetailDrawer
                    empresaId={selectedEmpresa?.id ?? null}
                    onClose={cerrarDetalle}
                />
            )}

            {/* Modal Crear / Editar */}
            {(tabModal === "crear" || tabModal === "editar") && (
                <CrearEmpresaModal
                    onClose={() => dispatch({ type: "SET_TAB_MODAL", payload: null })}
                    onCreada={onEmpresaGuardada}
                    empresa={tabModal === "editar" ? selectedEmpresa : null}
                />
            )}

            {/* Modal Suspender */}
            {modal && (
                <ModalShell
                    open
                    onClose={() => dispatch({ type: "SET_MODAL", payload: null })}
                    title="Suspender empresa"
                    footer={
                        <div className="flex gap-3 justify-end w-full">
                            <button type="button" onClick={() => dispatch({ type: "SET_MODAL", payload: null })}
                                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer">Cancelar</button>
                            <button type="button" onClick={ejecutarSuspension} disabled={procesando || !motivo.trim()}
                                className="px-4 py-2 text-sm text-white bg-amber-600 hover:bg-amber-700 rounded-lg font-medium disabled:opacity-50 cursor-pointer">
                                {procesando ? "Procesando..." : "Confirmar Suspensión"}
                            </button>
                        </div>
                    }
                >
                    <p className="text-sm text-gray-500 truncate mb-4">{modal.empresa.razon_social}</p>
                    <div className="mb-4">
                        <label htmlFor="motivo-suspension" className="block text-sm font-medium text-gray-700 mb-1.5">Motivo de suspensión</label>
                        <textarea
                            id="motivo-suspension"
                            value={motivo}
                            onChange={(e) => dispatch({ type: "SET_MOTIVO", payload: e.target.value })}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
                            rows={3}
                            placeholder="Indica el motivo de la suspensión..."
                        />
                    </div>
                    <p className="text-sm text-gray-600">¿Confirmar suspensión de la empresa <strong>{modal.empresa.razon_social}</strong>?</p>
                </ModalShell>
            )}

            {/* Modal Eliminar */}
            {elimConfirm && (
                <ModalShell
                    open
                    onClose={() => dispatch({ type: "SET_ELIM_CONFIRM", payload: null })}
                    title="Eliminar empresa"
                    maxWidth="sm"
                    footer={
                        <div className="flex gap-3 justify-end w-full">
                            <button type="button" onClick={() => dispatch({ type: "SET_ELIM_CONFIRM", payload: null })}
                                className="flex-1 px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer">Cancelar</button>
                            <button type="button" onClick={() => eliminar(elimConfirm)}
                                className="flex-1 px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg font-medium cursor-pointer">Eliminar</button>
                        </div>
                    }
                >
                    <div className="flex flex-col items-center gap-3 py-2">
                        <div className="size-12 bg-red-100 rounded-xl flex items-center justify-center">
                            <Trash2 size={22} className="text-red-600" />
                        </div>
                        <p className="text-sm text-gray-500 text-center">Esta acción es permanente y eliminará todas las convocatorias asociadas.</p>
                    </div>
                </ModalShell>
            )}
        </AdminLayout>
    );
}
