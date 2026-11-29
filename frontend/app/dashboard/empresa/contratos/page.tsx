"use client";

import dynamic from "next/dynamic";
import React from "react";
import { useCallback, useEffect, useState } from "react";
import EmpresaLayout from "@/components/empresa/EmpresaLayout";
import { empresaApi, Contrato } from "@/lib/empresaApi";
import type { ContratoDetalleData } from "@/components/shared/ContratoDetalleModal";
const ContratoDetalleModal = dynamic(() => import("@/components/shared/ContratoDetalleModal"), { ssr: false });
import { FileText, CalendarDays, Clock, X, Loader2, Search, Filter, Eye, Building2, Hourglass, CheckCircle, Ban, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalShell } from "@/components/ui/modal";
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";
import { showEmptyDataNotification, showConnectionError } from "@/lib/api";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";
import { Convocatoria } from "@/lib/types";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER, virtuosoTableComponents } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";

const COLUMNAS = 8;

function ResumenCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
    return (
        <div className={`flex items-center gap-3 bg-panel-bg rounded-xl border px-4 py-3 shadow-sm ${color}`}>
            <div className="p-2 rounded-lg bg-current/10">
                <Icon size={16} className="shrink-0" />
            </div>
            <div>
                <p className="text-lg font-black leading-tight">{value}</p>
                <p className="text-[10px] text-gray-500 font-medium">{label}</p>
            </div>
        </div>
    );
}

export default function ContratosPage() {
    const [contratos, setContratos] = useState<Contrato[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [conteoPorEstado, setConteoPorEstado] = useState<Record<string, number>>({});
    const [convocatorias, setConvocatorias] = useState<Convocatoria[]>([]);

    const [filtroEstado, setFiltroEstado] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [busquedaDebounced, setBusquedaDebounced] = useState("");
    const [convocatoriaFiltro, setConvocatoriaFiltro] = useState("");

    useEffect(() => {
        const t = setTimeout(() => setBusquedaDebounced(busqueda), 300);
        return () => clearTimeout(t);
    }, [busqueda]);

    const [detalle, setDetalle] = useState<ContratoDetalleData | null>(null);
    const [detalleLoading, setDetalleLoading] = useState(false);
    const [pendienteInfo, setPendienteInfo] = useState<{ isOpen: boolean; nombre: string }>({ isOpen: false, nombre: "" });
    const [finalizarModal, setFinalizarModal] = useState<{ isOpen: boolean; id: string; nombre: string }>({ isOpen: false, id: "", nombre: "" });
    const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);
    const [finalizando, setFinalizando] = useState(false);

    const pageSize = 20;

    const fetchContratos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await empresaApi.getContratos({
                estado: filtroEstado || undefined,
                q: busquedaDebounced || undefined,
                convocatoria_id: convocatoriaFiltro || undefined,
                page,
                page_size: pageSize,
            });
            setContratos(res.items);
            setTotal(res.total);
            setConteoPorEstado(res.conteo_por_estado || {});
            if (res.total === 0) {
                showEmptyDataNotification("No hay registros de vinculación laboral actualmente.");
            }
        } catch (error) {
            showConnectionError(error);
        } finally {
            setLoading(false);
        }
    }, [page, filtroEstado, busquedaDebounced, convocatoriaFiltro]);

    useEffect(() => {
        setPage(1);
    }, [filtroEstado, busqueda, convocatoriaFiltro]);

    const isReady = useAuthReady();
    useEffect(() => {
        if (!isReady) return;
        fetchContratos();
        empresaApi.getConvocatorias(1).catch(() => ({ items: [] }))
            .then(convsRes => setConvocatorias(convsRes.items))
            .catch(() => console.warn("Error al cargar convocatorias para filtro"));
    }, [isReady, fetchContratos]);

    const finalizarContrato = (id: string, nombre: string) => {
        setFechaFin(new Date().toISOString().split('T')[0]);
        setFinalizarModal({ isOpen: true, id, nombre });
    };

    const confirmFinalizar = async () => {
        if (!finalizarModal.id || !fechaFin) return;
        setFinalizando(true);
        try {
            await empresaApi.finalizarContrato(finalizarModal.id, fechaFin);
            sileo.success({ description: "Contrato finalizado correctamente." });
            fetchContratos();
            setFinalizarModal({ isOpen: false, id: "", nombre: "" });
        } catch (error) {
            sileo.error({ description: "Error al finalizar contrato" });
        } finally {
            setFinalizando(false);
        }
    };

    const totalPages = Math.ceil(total / pageSize);

    const handleVerDetalle = async (contratoId: string) => {
        setDetalleLoading(true);
        try {
            const data = await empresaApi.getContratoDetalle(contratoId);
            setDetalle(data);
        } catch {
            sileo.error({ description: "Error al cargar detalle del contrato." });
        } finally {
            setDetalleLoading(false);
        }
    };

    const limpiarFiltros = () => {
        setFiltroEstado("");
        setBusqueda("");
        setConvocatoriaFiltro("");
    };

    const hasFilters = filtroEstado || busqueda || convocatoriaFiltro;

    const paginatedData = { total, page, page_size: pageSize, total_pages: totalPages };

    const headerRow = (
        <tr className="border-b border-gray-500">
            <th className={`${HEADER_CLASS} min-w-28`}>Código</th>
            <th className={`${HEADER_CLASS} min-w-32`}>Egresado</th>
            <th className={`${HEADER_CLASS} min-w-36`}>Convocatoria</th>
            <th className={`${HEADER_CLASS} min-w-24`}>Cargo</th>
            <th className={`${HEADER_CLASS} min-w-24`}>Modalidad</th>
            <th className={`${HEADER_CLASS_CENTER} min-w-20`}>Estado</th>
            <th className={`${HEADER_CLASS} min-w-28`}>Plazo</th>
            <th className={`${HEADER_CLASS_CENTER} w-20`}>Acción</th>
        </tr>
    );

    return (
        <EmpresaLayout
            title="Gestión de Contratos"
            subtitle="Administra la relación laboral con tus egresados."
        >
            {/* Stats */}
            {total > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
                    <ResumenCard label="Total" value={total} icon={FileText} color="text-brand-dark border-gray-500" />
                    <ResumenCard label="Pendientes" value={conteoPorEstado["pendiente"] || 0} icon={Clock} color="text-amber-600 border-gray-500" />
                    <ResumenCard label="Aceptados" value={conteoPorEstado["aceptado"] || 0} icon={CheckCircle} color="text-emerald-600 border-gray-500" />
                    <ResumenCard label="Activos" value={conteoPorEstado["activo"] || 0} icon={Building2} color="text-blue-600 border-gray-500" />
                    <ResumenCard label="Finalizados" value={conteoPorEstado["finalizado"] || 0} icon={Hourglass} color="text-gray-600 border-gray-500" />
                    <ResumenCard label="Expirados" value={conteoPorEstado["expirado"] || 0} icon={AlertCircle} color="text-orange-600 border-gray-500" />
                    <ResumenCard label="Cancelados" value={conteoPorEstado["cancelado"] || 0} icon={Ban} color="text-red-600 border-gray-500" />
                </div>
            )}

            {/* Filters toolbar */}
            <div className="bg-panel-bg rounded-xl border border-gray-500 p-5 mb-6 shadow-sm">
                <div className="flex flex-wrap items-center gap-3">
                    <FilterSelect
                        options={[
                            { value: "", label: "Todos", count: total, color: getFilterColor("todas") },
                            { value: "pendiente", label: "Pendientes", count: conteoPorEstado["pendiente"] || 0, color: getFilterColor("pendiente") },
                            { value: "aceptado", label: "Aceptados", count: conteoPorEstado["aceptado"] || 0, color: getFilterColor("aprobado") },
                            { value: "activo", label: "Activos", count: conteoPorEstado["activo"] || 0, color: getFilterColor("activo") },
                            { value: "finalizado", label: "Finalizados", count: conteoPorEstado["finalizado"] || 0, color: getFilterColor("finalizado") },
                            { value: "expirado", label: "Expirados", count: conteoPorEstado["expirado"] || 0, color: getFilterColor("expirado") },
                            { value: "cancelado", label: "Cancelados", count: conteoPorEstado["cancelado"] || 0, color: getFilterColor("cancelado") },
                        ]}
                        value={filtroEstado}
                        onChange={setFiltroEstado}
                        placeholder="Filtrar estado"
                    />
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                        <Search size={16} className="text-gray-400 shrink-0" />
                        <input
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por nombre de egresado..."
                            className="w-full h-11 border border-gray-500 rounded-lg px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-dark focus:border-transparent transition"
                        />
                    </div>
                    <select
                        value={convocatoriaFiltro}
                        onChange={(e) => setConvocatoriaFiltro(e.target.value)}
                        className="h-11 border border-gray-500 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-dark focus:border-transparent transition"
                    >
                        <option value="">Todas las convocatorias</option>
                        {convocatorias.map((c) => (
                            <option key={c.id} value={c.id}>{(c as any).titulo || c.id}</option>
                        ))}
                    </select>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={limpiarFiltros}
                            className="h-11 px-4 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-surface-muted rounded-lg transition-colors"
                        >
                            <Filter size={16} className="inline mr-1" />
                            Limpiar
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            <TableContainer>
                {loading ? (
                    <div className="overflow-auto flex-grow relative">
                        <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                            <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                            <tbody className="divide-y divide-gray-100">
                                <SkeletonRows rows={8} columns={COLUMNAS} />
                            </tbody>
                        </table>
                    </div>
                ) : contratos.length === 0 ? (
                    <div className="overflow-auto flex-grow relative">
                        <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                            <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                            <tbody className="divide-y divide-gray-100">
                                <EmptyTableRow
                                    colSpan={COLUMNAS}
                                    message="No hay registros de vinculación laboral actualmente."
                                    icon={<FileText size={32} />}
                                />
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <TableVirtuoso
                        style={{ height: "100%" }}
                        data={contratos}
                        computeItemKey={(_, c) => c.id}
                        fixedHeaderContent={() => headerRow}
                        itemContent={(_, c) => (
                            <>
                                <td className="px-3 py-2.5 border-b border-gray-500">
                                    <span className="font-mono font-bold text-brand-dark text-xs">{c.codigo_unico || "—"}</span>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 font-medium text-gray-800">{c.egresado_nombre}</td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-600">
                                    <span className="flex items-center gap-1">
                                        <Building2 size={14} />
                                        {c.convocatoria_titulo || "—"}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-700">{c.cargo || "—"}</td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-500">{c.modalidad_contrato || "—"}</td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    <StatusBadge status={c.estado} />
                                </td>
                                    <td className="px-3 py-2.5 text-xs border-b border-gray-500 whitespace-nowrap">
                                        {c.estado === "pendiente" && c.dias_restantes !== null && c.dias_restantes !== undefined ? (
                                            <div className="flex items-center gap-1.5">
                                                <Clock className={`w-4 h-4 ${c.dias_restantes <= 2 ? "text-red-500" : c.dias_restantes <= 4 ? "text-amber-500" : "text-emerald-500"}`} />
                                                <span className={`text-xs font-medium ${
                                                    c.dias_restantes <= 2 ? "text-red-600" :
                                                    c.dias_restantes <= 4 ? "text-amber-600" :
                                                    "text-emerald-600"
                                                }`}>
                                                    {c.dias_restantes > 0
                                                        ? `${c.dias_restantes} día${c.dias_restantes !== 1 ? "s" : ""} restante${c.dias_restantes !== 1 ? "s" : ""}`
                                                        : "Vence hoy"}
                                                </span>
                                            </div>
                                        ) : c.estado === "expirado" ? (
                                            <span className="text-xs text-gray-400">Plazo vencido</span>
                                        ) : c.fecha_limite_respuesta ? (
                                            <span className="text-xs text-gray-500">{new Date(c.fecha_limite_respuesta).toLocaleDateString()}</span>
                                        ) : (
                                            <span className="text-xs text-gray-400">—</span>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                        <div className="flex items-center justify-center gap-1">
                                            <Button type="button" onClick={() => c.estado === "pendiente" ? setPendienteInfo({ isOpen: true, nombre: c.egresado_nombre }) : handleVerDetalle(c.id)}
                                                variant="action" className="p-1.5 text-gray-400 hover:text-brand-dark hover:bg-blue-50" title="Ver detalle">
                                                <Eye size={15} />
                                            </Button>
                                            {(c.estado === "activo" || c.estado === "aceptado") && (
                                                <Button type="button" onClick={() => finalizarContrato(c.id, c.egresado_nombre)}
                                                    variant="action" className="text-red-500 hover:text-red-700 hover:bg-red-50 text-xs">
                                                    Finalizar
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </>
                                )
                            }
                            components={virtuosoTableComponents}
                    />
                )}
                {total > 0 && (
                    <Paginacion data={paginatedData} page={page} onPageChange={setPage} />
                )}
            </TableContainer>

            <ContratoDetalleModal
                isOpen={!!detalle || detalleLoading}
                onClose={() => setDetalle(null)}
                contrato={detalle}
                loading={detalleLoading}
                onDownloadPdf={(id, filename) => empresaApi.descargarContratoPDF(id, filename)}
            />

            {/* Pendiente Info Modal */}
            <ModalShell
                open={pendienteInfo.isOpen}
                onClose={() => setPendienteInfo({ isOpen: false, nombre: "" })}
                title="Contrato pendiente de aceptación"
                footer={
                    <Button
                        type="button"
                        onClick={() => setPendienteInfo({ isOpen: false, nombre: "" })}
                    >
                        Entendido
                    </Button>
                }
            >
                <div className="flex items-start gap-4">
                    <div className="size-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shrink-0">
                        <Hourglass size={24} />
                    </div>
                    <p className="text-sm text-slate-600">
                        El contrato de <strong>{pendienteInfo.nombre}</strong> aún no ha sido aceptado por el egresado.
                        Podrás ver el detalle completo una vez que el egresado responda a la oferta.
                    </p>
                </div>
            </ModalShell>

            {/* Finalizar Modal */}
            <FinalizarDialog
                isOpen={finalizarModal.isOpen}
                onClose={() => setFinalizarModal({ isOpen: false, id: "", nombre: "" })}
                nombre={finalizarModal.nombre}
                fechaFin={fechaFin}
                setFechaFin={setFechaFin}
                finalizando={finalizando}
                confirmFinalizar={confirmFinalizar}
            />
        </EmpresaLayout>
    );
}

function FinalizarDialog({
    isOpen,
    onClose,
    nombre,
    fechaFin,
    setFechaFin,
    finalizando,
    confirmFinalizar,
}: {
    isOpen: boolean;
    onClose: () => void;
    nombre: string;
    fechaFin: string;
    setFechaFin: (v: string) => void;
    finalizando: boolean;
    confirmFinalizar: () => void;
}) {
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isOpen]);

    const handleClose = () => {
        onClose();
    };

    const handleBackdropClick = () => {
        handleClose();
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            aria-label="Finalizar contrato"
        >
            <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                <div className="p-6">
                    <div className="flex items-start justify-between">
                        <div className="size-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
                            <CalendarDays size={24} />
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={finalizando}
                            className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-50"
                        >
                            <X size={18} />
                        </button>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-4">
                        ¿Finalizar contrato de {nombre}?
                    </h3>
                    <p className="text-sm text-slate-500 mt-2">
                        Esta acción marcará el contrato como finalizado.
                    </p>
                    <div className="mt-4">
                        <label htmlFor="fecha-fin" className="block text-xs font-bold text-slate-700 mb-1.5">
                            Fecha de finalización
                        </label>
                        <input
                            id="fecha-fin"
                            type="date"
                            value={fechaFin}
                            onChange={(e) => setFechaFin(e.target.value)}
                            className="w-full h-11 border border-[#E2E8F0] rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent transition"
                        />
                    </div>
                </div>
                <div className="bg-slate-50 px-6 py-4 flex gap-3 justify-end border-t border-[#E2E8F0]">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={finalizando}
                        className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={confirmFinalizar}
                        disabled={finalizando || !fechaFin}
                        className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                        {finalizando ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Procesando...
                            </>
                        ) : (
                            "Finalizar"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
