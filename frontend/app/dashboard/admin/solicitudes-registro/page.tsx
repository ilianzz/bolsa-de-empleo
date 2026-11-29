"use client";

import React, { useEffect, useReducer, useCallback, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { SolicitudRegistroItem, solicitudRegistroApi, empresaAdminApi } from "@/lib/adminApi";
import { CheckCircle2, XCircle, Clock, Search, User, Building2, Trash2 } from "lucide-react";
import { useAuthReady } from "@/lib/useAuthFetch";
import { extractErrorMessage } from "@/lib/api";
import { ModalShell } from "@/components/ui/modal";
import { SolicitudesFilters } from "@/components/admin/solicitudes-registro/SolicitudesFilters";
import AprobarModal from "@/components/admin/solicitudes-registro/AprobarModal";
import RechazarModal from "@/components/admin/solicitudes-registro/RechazarModal";
import { TableVirtuoso } from "react-virtuoso";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER, virtuosoTableComponents } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";

// Tipo unificado para solicitudes (egresado + empresa)
interface SolicitudUnificada {
    id: string;
    tipo: "egresado" | "empresa";
    nombre_completo: string;
    email: string;
    documento: string;
    estado: string;
    motivo_rechazo?: string;
    created_at: string;
    rol_solicitado: string;
    datos_extra?: Record<string, unknown>;
}

type State = {
    solicitudes: SolicitudUnificada[];
    loading: boolean;
    filtroEstado: string;
    filtroRol: "todos" | "egresado" | "empresa";
    aprobarModal: { open: boolean; sol?: SolicitudUnificada; emailOverride: string; procesando: boolean };
    rechazarModal: { open: boolean; sol?: SolicitudUnificada; motivo: string; procesando: boolean };
    eliminando: string | null;
};

type Action =
    | { type: "FETCH_START" }
    | { type: "FETCH_SUCCESS"; payload: SolicitudUnificada[] }
    | { type: "SET_FILTRO_ESTADO"; payload: string }
    | { type: "SET_FILTRO_ROL"; payload: "todos" | "egresado" | "empresa" }
    | { type: "CLEAR_ALL_FILTERS" }
    | { type: "OPEN_APROBAR"; sol: SolicitudUnificada }
    | { type: "CLOSE_APROBAR" }
    | { type: "UPDATE_APROBAR_EMAIL"; payload: string }
    | { type: "SET_APROBAR_PROCESANDO"; payload: boolean }
    | { type: "OPEN_RECHAZAR"; sol: SolicitudUnificada }
    | { type: "CLOSE_RECHAZAR" }
    | { type: "UPDATE_RECHAZAR_MOTIVO"; payload: string }
    | { type: "SET_RECHAZAR_PROCESANDO"; payload: boolean }
    | { type: "SET_ELIMINANDO"; payload: string | null }
    | { type: "REMOVE_SOLICITUD"; payload: string };

const initialState: State = {
    solicitudes: [],
    loading: true,
    filtroEstado: "pendiente",
    filtroRol: "todos",
    aprobarModal: { open: false, emailOverride: "", procesando: false },
    rechazarModal: { open: false, motivo: "", procesando: false },
    eliminando: null,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "FETCH_START": return { ...state, loading: true };
        case "FETCH_SUCCESS": return { ...state, solicitudes: action.payload, loading: false };
        case "SET_FILTRO_ESTADO": return { ...state, filtroEstado: action.payload };
        case "SET_FILTRO_ROL": return { ...state, filtroRol: action.payload };
        case "CLEAR_ALL_FILTERS": return { ...state, filtroEstado: "pendiente", filtroRol: "todos" };
        case "OPEN_APROBAR": return { ...state, aprobarModal: { open: true, sol: action.sol, emailOverride: action.sol.email, procesando: false } };
        case "CLOSE_APROBAR": return { ...state, aprobarModal: { ...state.aprobarModal, open: false } };
        case "UPDATE_APROBAR_EMAIL": return { ...state, aprobarModal: { ...state.aprobarModal, emailOverride: action.payload } };
        case "SET_APROBAR_PROCESANDO": return { ...state, aprobarModal: { ...state.aprobarModal, procesando: action.payload } };
        case "OPEN_RECHAZAR": return { ...state, rechazarModal: { open: true, sol: action.sol, motivo: "", procesando: false } };
        case "CLOSE_RECHAZAR": return { ...state, rechazarModal: { ...state.rechazarModal, open: false } };
        case "UPDATE_RECHAZAR_MOTIVO": return { ...state, rechazarModal: { ...state.rechazarModal, motivo: action.payload } };
        case "SET_RECHAZAR_PROCESANDO": return { ...state, rechazarModal: { ...state.rechazarModal, procesando: action.payload } };
        case "SET_ELIMINANDO": return { ...state, eliminando: action.payload };
        case "REMOVE_SOLICITUD": return { ...state, solicitudes: state.solicitudes.filter(s => s.id !== action.payload) };
        default: return state;
    }
}

export default function SolicitudesRegistroPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { solicitudes, loading, filtroEstado, filtroRol, aprobarModal, rechazarModal, eliminando } = state;
    const [searchTerm, setSearchTerm] = useState("");
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
    const [actionFeedback, setActionFeedback] = useState<{ type: "success" | "error"; title: string; message: string } | null>(null);
    const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

    const fetchSolicitudes = useCallback(async () => {
        setHiddenIds(new Set());
        dispatch({ type: "FETCH_START" });
        try {
            const todas: SolicitudUnificada[] = [];

            // Cargar solicitudes de egresados si el filtro lo permite
            if (filtroRol === "todos" || filtroRol === "egresado") {
                try {
                    const res = await solicitudRegistroApi.listar({
                        estado: filtroEstado !== "todos" ? filtroEstado : undefined
                    });
                    const egresados: SolicitudUnificada[] = res.solicitudes.map((s) => ({
                        id: s.id,
                        tipo: "egresado" as const,
                        nombre_completo: `${s.nombre} ${s.apellido}`,
                        email: s.email,
                        documento: `${s.tipo_documento} ${s.numero_documento}`,
                        estado: s.estado,
                        motivo_rechazo: s.motivo_rechazo,
                        created_at: s.created_at,
                        rol_solicitado: "Egresado",
                    }));
                    todas.push(...egresados);
                } catch (err) {
                    console.error("Error cargando solicitudes de egresados:", err);
                }
            }

            // Cargar empresas seg�n el filtro de estado seleccionado
            if (filtroRol === "todos" || filtroRol === "empresa") {
                try {
                    const empresasRes = await empresaAdminApi.listar({
                        estado: filtroEstado !== "todos" ? filtroEstado : undefined,
                        page: 1,
                        page_size: 100,
                    });
                    const empresasMapeadas: SolicitudUnificada[] = empresasRes.items.map((e) => ({
                        id: e.id || "",
                        tipo: "empresa" as const,
                        nombre_completo: e.razon_social || e.nombre_contacto || "Sin nombre",
                        email: e.email_contacto || "",
                        documento: `NIT: ${e.nit || "N/A"}`,
                        estado: e.estado || "pendiente",
                        created_at: e.created_at || new Date().toISOString(),
                        rol_solicitado: "Empresa",
                        datos_extra: {
                            nombre_contacto: e.nombre_contacto,
                            cargo_contacto: e.cargo_contacto,
                            telefono: e.telefono,
                            sector: e.sector,
                        },
                    }));
                    todas.push(...empresasMapeadas);
                } catch (err) {
                    console.error("Error cargando solicitudes de empresas:", err);
                }
            }

            // Ordenar por fecha de creaci�n (m�s recientes primero)
            todas.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

            dispatch({ type: "FETCH_SUCCESS", payload: todas });
        } catch (error) {
            console.error("Error cargando solicitudes", error);
            dispatch({ type: "FETCH_SUCCESS", payload: [] });
        }
    }, [filtroEstado, filtroRol]);

    const isReady = useAuthReady();
    useEffect(() => {
        if (!isReady) return;
        fetchSolicitudes();
    }, [isReady, fetchSolicitudes]);

    // Las solicitudes se recargan manualmente o tras aprobar/rechazar/eliminar

    const handleAprobar = async () => {
        const sol = aprobarModal.sol;
        if (!sol) return;
        dispatch({ type: "SET_APROBAR_PROCESANDO", payload: true });
        try {
            if (sol.tipo === "egresado") {
                await solicitudRegistroApi.aprobar(sol.id, aprobarModal.emailOverride.trim() || undefined);
            } else {
                await empresaAdminApi.accion(sol.id, "aprobada");
            }
            dispatch({ type: "REMOVE_SOLICITUD", payload: sol.id });
            setHiddenIds(prev => new Set(prev).add(sol.id));
            dispatch({ type: "CLOSE_APROBAR" });
            setActionFeedback({ type: "success", title: "Solicitud aprobada", message: `La solicitud de ${sol.nombre_completo} ha sido aprobada exitosamente.` });
        } catch (error: unknown) {
            setActionFeedback({ type: "error", title: "Error al aprobar", message: extractErrorMessage(error) || "Ocurrió un error al aprobar la solicitud." });
            dispatch({ type: "SET_APROBAR_PROCESANDO", payload: false });
        }
    };

    const handleRechazar = async () => {
        const sol = rechazarModal.sol;
        if (!sol || !rechazarModal.motivo.trim()) return;
        dispatch({ type: "SET_RECHAZAR_PROCESANDO", payload: true });
        try {
            if (sol.tipo === "egresado") {
                await solicitudRegistroApi.rechazar(sol.id, rechazarModal.motivo.trim());
            } else {
                await empresaAdminApi.accion(sol.id, "rechazada", rechazarModal.motivo.trim());
            }
            dispatch({ type: "REMOVE_SOLICITUD", payload: sol.id });
            setHiddenIds(prev => new Set(prev).add(sol.id));
            dispatch({ type: "CLOSE_RECHAZAR" });
            setActionFeedback({ type: "success", title: "Solicitud rechazada", message: `La solicitud de ${sol.nombre_completo} ha sido rechazada.` });
        } catch (error: unknown) {
            setActionFeedback({ type: "error", title: "Error al rechazar", message: extractErrorMessage(error) || "Ocurrió un error al rechazar la solicitud." });
            dispatch({ type: "SET_RECHAZAR_PROCESANDO", payload: false });
        }
    };

    const handleEliminar = (id: string) => {
        setDeleteModal({ isOpen: true, id });
    };

    const confirmEliminar = async () => {
        const id = deleteModal.id;
        if (!id) return;
        dispatch({ type: "SET_ELIMINANDO", payload: id });
        try {
            await solicitudRegistroApi.eliminar(id);
            dispatch({ type: "REMOVE_SOLICITUD", payload: id });
            setHiddenIds(prev => new Set(prev).add(id));
            setDeleteModal({ isOpen: false, id: null });
            setActionFeedback({ type: "success", title: "Solicitud eliminada", message: "La solicitud ha sido eliminada correctamente." });
        } catch (error: unknown) {
            setActionFeedback({ type: "error", title: "Error al eliminar", message: extractErrorMessage(error) || "Ocurrió un error al eliminar la solicitud." });
        } finally {
            dispatch({ type: "SET_ELIMINANDO", payload: null });
        }
    };

    // Filtrar solicitudes por t�rmino de b�squeda
    const solicitudesFiltradas = solicitudes.filter((sol) => {
        if (hiddenIds.has(sol.id)) return false;
        if (!searchTerm.trim()) return true;
        const term = searchTerm.toLowerCase();
        return (
            sol.nombre_completo.toLowerCase().includes(term) ||
            sol.email.toLowerCase().includes(term) ||
            sol.documento.toLowerCase().includes(term) ||
            sol.rol_solicitado.toLowerCase().includes(term)
        );
    });

    return (
        <AdminLayout
            title="Solicitudes de Registro"
            subtitle="Gestiona las solicitudes de egresados y empresas que solicitan acceso al sistema"
        >
            <SolicitudesFilters
                filtroRol={filtroRol}
                filtroEstado={filtroEstado}
                searchTerm={searchTerm}
                totalFiltrados={solicitudesFiltradas.length}
                totalGeneral={solicitudes.length}
                onFilterRolChange={(rol) => dispatch({ type: "SET_FILTRO_ROL", payload: rol })}
                onFilterEstadoChange={(estado) => dispatch({ type: "SET_FILTRO_ESTADO", payload: estado })}
                onSearchChange={setSearchTerm}
                onRefresh={fetchSolicitudes}
                onClearAll={() => {
                    dispatch({ type: "CLEAR_ALL_FILTERS" });
                    setSearchTerm("");
                }}
            />

            <TableContainer>
                {loading ? (
                    <div className="overflow-auto flex-grow relative">
                        <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                            <thead className="sticky top-0 z-[1]">
                                <tr className="border-b border-gray-500">
                                    <th className={`${HEADER_CLASS_CENTER} min-w-16`}>TIPO</th>
                                    <th className={`${HEADER_CLASS} min-w-32`}>DOCUMENTO / NIT</th>
                                    <th className={`${HEADER_CLASS} min-w-44`}>NOMBRE COMPLETO</th>
                                    <th className={`${HEADER_CLASS} min-w-36`}>CONTACTO</th>
                                    <th className={`${HEADER_CLASS} min-w-24`}>ESTADO</th>
                                    <th className={`${HEADER_CLASS_CENTER} min-w-36`}>ACCIONES</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                <SkeletonRows rows={8} columns={6} />
                            </tbody>
                        </table>
                    </div>
                ) : solicitudesFiltradas.length === 0 ? (
                    <div className="overflow-auto flex-grow relative">
                        <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                            <thead className="sticky top-0 z-[1]">
                                <tr className="border-b border-gray-500">
                                    <th className={`${HEADER_CLASS_CENTER} min-w-16`}>TIPO</th>
                                    <th className={`${HEADER_CLASS} min-w-32`}>DOCUMENTO / NIT</th>
                                    <th className={`${HEADER_CLASS} min-w-44`}>NOMBRE COMPLETO</th>
                                    <th className={`${HEADER_CLASS} min-w-36`}>CONTACTO</th>
                                    <th className={`${HEADER_CLASS} min-w-24`}>ESTADO</th>
                                    <th className={`${HEADER_CLASS_CENTER} min-w-36`}>ACCIONES</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                <EmptyTableRow
                                    colSpan={6}
                                    message="No se encontraron registros con los filtros actuales."
                                    icon={<Search size={32} />}
                                />
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <TableVirtuoso
                        style={{ height: "100%" }}
                        data={solicitudesFiltradas}
                        computeItemKey={(_, sol) => `${sol.tipo}-${sol.id}`}
                        fixedHeaderContent={() => (
                            <tr className="border-b border-gray-500">
                                <th className={`${HEADER_CLASS_CENTER} min-w-16`}>TIPO</th>
                                <th className={`${HEADER_CLASS} min-w-32`}>DOCUMENTO / NIT</th>
                                <th className={`${HEADER_CLASS} min-w-44`}>NOMBRE COMPLETO</th>
                                <th className={`${HEADER_CLASS} min-w-36`}>CONTACTO</th>
                                <th className={`${HEADER_CLASS} min-w-24`}>ESTADO</th>
                                <th className={`${HEADER_CLASS_CENTER} min-w-36`}>ACCIONES</th>
                            </tr>
                        )}
                        itemContent={(_, sol) => (
                            <>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                    {sol.tipo === "empresa" ? (
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-700 border border-gray-500">
                                            <Building2 size={12} /> Empresa
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold bg-blue-50 text-blue-700 border border-gray-500">
                                            <User size={12} /> Egresado
                                        </span>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                    <div className="font-medium text-gray-900 text-[10px] border border-gray-500 bg-panel-bg inline-block px-2 py-1 rounded">
                                        {sol.documento}
                                    </div>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                    <p className="font-semibold text-gray-900">{sol.nombre_completo}</p>
                                    <p className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1">
                                        <Clock size={10} />
                                        {new Date(sol.created_at).toLocaleDateString()}
                                    </p>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                    <a href={`mailto:${sol.email}`} className="text-blue-600 hover:underline">{sol.email}</a>
                                </td>
                                    <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                        {sol.estado === "pendiente" && <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-800 border border-gray-500"><Clock size={10} /> Pendiente</span>}
                                        {sol.estado === "aprobado" && <StatusBadge status="aprobado" />}
                                        {sol.estado === "rechazado" && (
                                            <div className="flex flex-col gap-1 items-start">
                                                <StatusBadge status="rechazado" />
                                                {sol.motivo_rechazo && (
                                                    <span className="text-[9px] text-red-600" title={sol.motivo_rechazo}>Ver motivo</span>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                <td className="px-3 py-2.5 text-xs text-center border-b border-gray-500">
                                    <div className="flex items-center justify-center gap-1">
                                        {sol.estado === "pendiente" && (
                                            <>
                                                <Button type="button" onClick={() => dispatch({ type: "OPEN_APROBAR", sol })}
                                                    variant="action"
                                                    className="bg-emerald-600 text-white hover:bg-emerald-700 font-bold">
                                                    <CheckCircle2 size={10} /> Aprobar
                                                </Button>
                                                <Button type="button" onClick={() => dispatch({ type: "OPEN_RECHAZAR", sol })}
                                                    variant="action"
                                                    className="bg-white border border-red-300 text-red-600 hover:bg-red-50 font-bold">
                                                    <XCircle size={10} /> Rechazar
                                                </Button>
                                            </>
                                        )}
                                        <Button type="button" onClick={() => handleEliminar(sol.id)}
                                            disabled={eliminando === sol.id}
                                            variant="action"
                                            className={`font-bold border ${
                                                sol.estado === "pendiente"
                                                    ? "border-gray-500 text-gray-400 hover:border-red-300 hover:text-red-500 hover:bg-red-50"
                                                    : "border-red-300 text-red-600 hover:bg-red-50"
                                            }`}
                                            title="Eliminar solicitud">
                                            {eliminando === sol.id ? "..." : <Trash2 size={10} />}
                                        </Button>
                                    </div>
                                </td>
                            </>
                        )}
                        components={virtuosoTableComponents}
                    />
                )}
            </TableContainer>

            {aprobarModal.open && aprobarModal.sol && (
                <AprobarModal
                    sol={aprobarModal.sol}
                    procesando={aprobarModal.procesando}
                    emailOverride={aprobarModal.emailOverride}
                    onEmailChange={email => dispatch({ type: "UPDATE_APROBAR_EMAIL", payload: email })}
                    onConfirm={handleAprobar}
                    onClose={() => dispatch({ type: "CLOSE_APROBAR" })}
                />
            )}

            {rechazarModal.open && rechazarModal.sol && (
                <RechazarModal
                    sol={rechazarModal.sol}
                    procesando={rechazarModal.procesando}
                    motivo={rechazarModal.motivo}
                    onMotivoChange={motivo => dispatch({ type: "UPDATE_RECHAZAR_MOTIVO", payload: motivo })}
                    onConfirm={handleRechazar}
                    onClose={() => dispatch({ type: "CLOSE_RECHAZAR" })}
                />
            )}
            <ConfirmActionModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, id: null })}
                onConfirm={confirmEliminar}
                title="¿Estás seguro de eliminar esta solicitud?"
                description="Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
                isLoading={!!eliminando}
            />

            <ModalShell open={actionFeedback !== null} onClose={() => setActionFeedback(null)} maxWidth="sm">
                <div className="text-center py-4">
                    <div className={`size-16 rounded-full flex items-center justify-center mx-auto mb-4 ${actionFeedback?.type === "success" ? "bg-green-100" : "bg-red-100"}`}>
                        {actionFeedback?.type === "success"
                            ? <CheckCircle2 size={32} className="text-green-600" />
                            : <XCircle size={32} className="text-red-600" />
                        }
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{actionFeedback?.title}</h3>
                    <p className="text-sm text-gray-600">{actionFeedback?.message}</p>
                </div>
            </ModalShell>
        </AdminLayout>
    );
}
