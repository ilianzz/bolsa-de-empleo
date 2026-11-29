"use client";

import dynamic from "next/dynamic";
import React from "react";
import { useEffect, useState, useCallback } from "react";
import { egresadoApi, ContratoEgresado, ContratoEgresadoDetalle } from "@/lib/egresadoApi";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";
import type { ContratoDetalleData } from "@/components/shared/ContratoDetalleModal";
const ContratoDetalleModal = dynamic(() => import("@/components/shared/ContratoDetalleModal"), { ssr: false });
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import {
    Loader2, FileText, Building2, CheckCircle, XCircle,
    X, Eye, Clock,
} from "lucide-react";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER, virtuosoTableComponents } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";
import { Button } from "@/components/ui/button";

const COLUMNAS = 7;

export default function MisContratosPage() {
    const [contratos, setContratos] = useState<ContratoEgresado[]>([]);
    const [loading, setLoading] = useState(true);
    const [filtroEstado, setFiltroEstado] = useState("");
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [conteoPorEstado, setConteoPorEstado] = useState<Record<string, number>>({});
    const pageSize = 15;
    const isReady = useAuthReady();

    const [detalle, setDetalle] = useState<ContratoEgresadoDetalle | null>(null);
    const [detalleLoading, setDetalleLoading] = useState(false);

    const [acceptModal, setAcceptModal] = useState<ContratoEgresado | null>(null);
    const [rejectModal, setRejectModal] = useState<ContratoEgresado | null>(null);
    const [rejectMotivo, setRejectMotivo] = useState("");
    const [procesando, setProcesando] = useState<string | null>(null);

    const cargar = useCallback(async () => {
        setLoading(true);
        try {
            const data = await egresadoApi.getMisContratos({
                estado: filtroEstado || undefined,
                page,
                page_size: pageSize,
            });
            setContratos(data.items);
            setTotal(data.total);
            setConteoPorEstado(data.conteo_por_estado || {});
        } catch {
            sileo.error({ description: "Error al cargar contratos." });
        } finally {
            setLoading(false);
        }
    }, [filtroEstado, page]);

    useEffect(() => {
        if (!isReady) return;
        cargar();
    }, [isReady, cargar]);

    const totalPages = Math.ceil(total / pageSize);

    const handleVerDetalle = async (id: string) => {
        setDetalleLoading(true);
        try {
            const data = await egresadoApi.getContratoDetalle(id);
            setDetalle(data);
        } catch {
            sileo.error({ description: "Error al cargar detalle del contrato." });
        } finally {
            setDetalleLoading(false);
        }
    };

    const handleAceptar = async () => {
        if (!acceptModal) return;
        setProcesando(acceptModal.id);
        try {
            await egresadoApi.aceptarContrato(acceptModal.id);
            sileo.success({ description: "Contrato aceptado exitosamente." });
            setAcceptModal(null);
            cargar();
        } catch {
            sileo.error({ description: "Error al aceptar contrato." });
        } finally {
            setProcesando(null);
        }
    };

    const handleRechazar = async () => {
        if (!rejectModal) return;
        if (rejectMotivo.length < 10) {
            sileo.warning({ description: "El motivo debe tener al menos 10 caracteres." });
            return;
        }
        setProcesando(rejectModal.id);
        try {
            await egresadoApi.rechazarContrato(rejectModal.id, rejectMotivo);
            sileo.success({ description: "Contrato rechazado." });
            setRejectModal(null);
            setRejectMotivo("");
            cargar();
        } catch {
            sileo.error({ description: "Error al rechazar contrato." });
        } finally {
            setProcesando(null);
        }
    };

    const filtradas = contratos;

    const paginatedData = { total, page, page_size: pageSize, total_pages: totalPages };

    const headerRow = (
        <tr className="border-b border-gray-500">
            <th className={`${HEADER_CLASS} min-w-28`}>Código</th>
            <th className={`${HEADER_CLASS} min-w-40`}>Convocatoria</th>
            <th className={`${HEADER_CLASS} min-w-36`}>Empresa</th>
            <th className={`${HEADER_CLASS} min-w-24`}>Modalidad</th>
            <th className={`${HEADER_CLASS_CENTER} min-w-20`}>Estado</th>
            <th className={`${HEADER_CLASS} min-w-28`}>Fecha Límite</th>
            <th className={`${HEADER_CLASS_CENTER} w-16`}>Acción</th>
        </tr>
    );

    return (
        <EgresadoLayout title="Mis Contratos" subtitle="Gestiona tus ofertas y contratos laborales.">
            <div className="max-w-6xl mx-auto">
                <div className="mb-6">
                    <FilterSelect
                        options={[
                            { value: "", label: "Total", count: total, color: getFilterColor("todas") },
                            { value: "pendiente", label: "Pendientes", count: conteoPorEstado["pendiente"] || 0, color: getFilterColor("pendiente") },
                            { value: "aceptado", label: "Aceptados", count: conteoPorEstado["aceptado"] || 0, color: getFilterColor("aprobado") },
                            { value: "activo", label: "Activos", count: conteoPorEstado["activo"] || 0, color: getFilterColor("activo") },
                            { value: "finalizado", label: "Finalizados", count: conteoPorEstado["finalizado"] || 0, color: getFilterColor("finalizado") },
                            { value: "expirado", label: "Expirados", count: conteoPorEstado["expirado"] || 0, color: getFilterColor("expirado") },
                        ]}
                        value={filtroEstado}
                        onChange={(key) => { setFiltroEstado(key); setPage(1); }}
                        placeholder="Filtrar estado"
                    />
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
                    ) : filtradas.length === 0 ? (
                        <div className="overflow-auto flex-grow relative">
                            <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                                <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                                <tbody className="divide-y divide-gray-100">
                                    <EmptyTableRow
                                        colSpan={COLUMNAS}
                                        message={`No tienes contratos${filtroEstado ? " en este estado" : ""}.`}
                                        icon={<FileText size={32} />}
                                    />
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <TableVirtuoso
                            style={{ height: "100%" }}
                            data={filtradas}
                            computeItemKey={(_, c) => c.id}
                            fixedHeaderContent={() => headerRow}
                            itemContent={(_, c) => (
                                <>
                                    <td className="px-3 py-2.5 border-b border-gray-500">
                                        <span className="font-mono font-bold text-brand-dark text-xs">{c.codigo_unico || "—"}</span>
                                    </td>
                                    <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                        <button type="button" onClick={() => handleVerDetalle(c.id)}
                                            className="text-left font-medium text-gray-800 hover:text-brand-dark hover:underline">
                                            {c.convocatoria_titulo || "—"}
                                        </button>
                                    </td>
                                    <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-600">
                                        <span className="flex items-center gap-1">
                                            <Building2 size={14} />
                                            {c.empresa_razon_social || "—"}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-500">{c.modalidad_contrato || "—"}</td>
                                    <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                        <StatusBadge status={c.estado} />
                                    </td>
                                        <td className="px-3 py-2.5 text-xs border-b border-gray-500 whitespace-nowrap">
                                            {c.estado === "pendiente" && c.dias_restantes !== null && c.dias_restantes !== undefined ? (
                                                <div className="flex items-center gap-1.5">
                                                    <Clock className={`w-4 h-4 ${c.dias_restantes <= 2 ? "text-red-500" : c.dias_restantes <= 4 ? "text-amber-500" : "text-emerald-500"}`} />
                                                    <span className={`text-xs font-medium ${c.dias_restantes <= 2 ? "text-red-600" : c.dias_restantes <= 4 ? "text-amber-600" : "text-emerald-600"}`}>
                                                        {c.dias_restantes > 0 ? `${c.dias_restantes} día${c.dias_restantes !== 1 ? "s" : ""} restante${c.dias_restantes !== 1 ? "s" : ""}` : "Vence hoy"}
                                                    </span>
                                                </div>
                                            ) : c.estado === "expirado" ? (
                                                <span className="text-xs text-gray-400">Plazo vencido</span>
                                            ) : c.fecha_limite_respuesta ? (
                                                <span className="text-xs text-gray-500">{new Date(c.fecha_limite_respuesta).toLocaleDateString()}</span>
                                            ) : <span className="text-xs text-gray-400">—</span>}
                                        </td>
                                        <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button type="button" onClick={() => handleVerDetalle(c.id)}
                                                    variant="action" className="p-1.5 text-gray-400 hover:text-brand-dark hover:bg-blue-50" title="Ver detalle">
                                                    <Eye size={15} />
                                                </Button>
                                                {c.estado === "pendiente" && (
                                                    <>
                                                        <Button type="button" onClick={() => setAcceptModal(c)}
                                                            variant="action" className="p-1.5 text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50" title="Aceptar">
                                                            <CheckCircle size={15} />
                                                        </Button>
                                                        <Button type="button" onClick={() => { setRejectModal(c); setRejectMotivo(""); }}
                                                            variant="action" className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50" title="Rechazar">
                                                            <XCircle size={15} />
                                                        </Button>
                                                    </>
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
            </div>

            {/* Modal Aceptar */}
            <ConfirmActionModal
                isOpen={!!acceptModal}
                onClose={() => setAcceptModal(null)}
                onConfirm={handleAceptar}
                title="Aceptar contrato"
                description={acceptModal ? `¿Estás seguro de que deseas aceptar el contrato con ${acceptModal.empresa_razon_social || "la empresa"} para la convocatoria "${acceptModal.convocatoria_titulo}"?` : ""}
                confirmText="Sí, aceptar contrato"
                variant="info"
                isLoading={!!procesando}
            />

            {/* Modal Rechazar */}
            <AnimatePresence>
                {rejectModal && (
                    <RejectDialog isOpen={true} onClose={() => setRejectModal(null)} rejectModal={rejectModal} rejectMotivo={rejectMotivo} setRejectMotivo={setRejectMotivo} procesando={procesando} handleRechazar={handleRechazar} />
                )}
            </AnimatePresence>

            <ContratoDetalleModal
                isOpen={!!detalle}
                onClose={() => setDetalle(null)}
                contrato={detalle as unknown as ContratoDetalleData}
                loading={detalleLoading}
                onDownloadPdf={(id, filename) => egresadoApi.descargarContratoPDF(id, filename)}
                acciones={detalle?.puede_aceptar ? (
                    <>
                        <Button
                            type="button"
                            onClick={() => { setDetalle(null); setAcceptModal(contratos.find(c => c.id === detalle.id) || null); }}
                            variant="default"
                            className="gap-2 px-4 py-2.5"
                        >
                            <CheckCircle size={16} /> Aceptar contrato
                        </Button>
                        <Button
                            type="button"
                            onClick={() => { setDetalle(null); setRejectModal(contratos.find(c => c.id === detalle.id) || null); setRejectMotivo(""); }}
                            variant="default"
                            className="gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700"
                        >
                            <XCircle size={16} /> Rechazar contrato
                        </Button>
                    </>
                ) : undefined}
            />
        </EgresadoLayout>
    );
}

function RejectDialog({
    isOpen,
    onClose,
    rejectModal,
    rejectMotivo,
    setRejectMotivo,
    procesando,
    handleRechazar,
}: {
    isOpen: boolean;
    onClose: () => void;
    rejectModal: any;
    rejectMotivo: string;
    setRejectMotivo: (v: string) => void;
    procesando: string | null;
    handleRechazar: () => void;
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
            aria-label="Rechazar contrato"
        >
            <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
            <m.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.2 }}
                className="relative bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
                <div className="p-6">
                    <div className="flex items-start justify-between">
                        <div className="size-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                            <XCircle size={24} />
                        </div>
                        <button type="button" onClick={handleClose} disabled={!!procesando} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-50">
                            <X size={18} />
                        </button>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-4">Rechazar contrato</h3>
                    <p className="text-sm text-slate-500 mt-2">
                        ¿Estás seguro de que deseas rechazar esta oferta laboral de {rejectModal.empresa_razon_social || "la empresa"}?
                    </p>
                    <textarea
                        value={rejectMotivo}
                        onChange={(e) => setRejectMotivo(e.target.value)}
                        placeholder="Motivo del rechazo (mínimo 10 caracteres)"
                        className="w-full mt-4 p-3 border border-[#E2E8F0] rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-400"
                        rows={4}
                        disabled={!!procesando}
                    />
                    {rejectMotivo.length > 0 && rejectMotivo.length < 10 && (
                        <p className="text-xs text-red-500 mt-1">Mínimo 10 caracteres ({rejectMotivo.length}/10)</p>
                    )}
                </div>
                <div className="bg-slate-50 px-6 py-4 flex gap-3 justify-end border-t border-[#E2E8F0]">
                    <button type="button" onClick={handleClose} disabled={!!procesando} className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors">
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={handleRechazar}
                        disabled={!!procesando || rejectMotivo.length < 10}
                        className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50"
                    >
                        {procesando ? (
                            <><Loader2 size={16} className="animate-spin" /> Procesando...</>
                        ) : (
                            "Sí, rechazar oferta"
                        )}
                    </button>
                </div>
            </m.div>
        </div>
    );
}
