"use client";

import dynamic from "next/dynamic";
import React from "react";
import { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { adminContratosApi } from "@/lib/adminApi";
import type { ContratoDetalleData } from "@/components/shared/ContratoDetalleModal";
const ContratoDetalleModal = dynamic(() => import("@/components/shared/ContratoDetalleModal"), { ssr: false });
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";
import {
    ArrowUp, FileText, Search, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER, virtuosoTableComponents } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface AdminContrato {
    id: string;
    codigo_unico?: string;
    egresado_nombre: string;
    empresa_razon_social: string;
    convocatoria_titulo?: string;
    modalidad_contrato?: string;
    cargo?: string;
    estado: string;
}

const COLUMNAS = 7;

export default function AdminContratosPage() {
    const [contratos, setContratos] = useState<AdminContrato[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [conteoPorEstado, setConteoPorEstado] = useState<Record<string, number>>({});
    const [filtroEstado, setFiltroEstado] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [busquedaDebounced, setBusquedaDebounced] = useState("");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

    useEffect(() => {
        const t = setTimeout(() => setBusquedaDebounced(busqueda), 300);
        return () => clearTimeout(t);
    }, [busqueda]);

    const [detalle, setDetalle] = useState<ContratoDetalleData | null>(null);
    const [detalleLoading, setDetalleLoading] = useState(false);

    const pageSize = 20;

    const fetchContratos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminContratosApi.listarContratos({
                estado: filtroEstado || undefined,
                q: busquedaDebounced || undefined,
                sort_order: sortOrder,
                page,
                page_size: pageSize,
            });
            setContratos(res.items);
            setTotal(res.total);
            setConteoPorEstado(res.conteo_por_estado || {});
        } catch {
            sileo.error({ description: "Error al cargar contratos." });
        } finally {
            setLoading(false);
        }
    }, [page, filtroEstado, busquedaDebounced, sortOrder]);

    useEffect(() => {
        setPage(1);
    }, [filtroEstado, busqueda, sortOrder]);

    const isReady = useAuthReady();
    useEffect(() => {
        if (!isReady) return;
        fetchContratos();
    }, [isReady, fetchContratos]);

    const totalPages = Math.ceil(total / pageSize);

    const handleVerDetalle = async (contratoId: string) => {
        setDetalleLoading(true);
        try {
            const data = await adminContratosApi.getContratoDetalle(contratoId);
            setDetalle(data);
        } catch {
            sileo.error({ description: "Error al cargar detalle del contrato." });
        } finally {
            setDetalleLoading(false);
        }
    };

    const paginatedData = { total, page, page_size: pageSize, total_pages: totalPages };

    const headerRow = (
        <tr className="border-b border-gray-500">
            <th className={`${HEADER_CLASS} min-w-28`}>Código</th>
            <th className={`${HEADER_CLASS} min-w-40`}>Convocatoria</th>
            <th className={`${HEADER_CLASS} min-w-36`}>Egresado</th>
            <th className={`${HEADER_CLASS} min-w-36`}>Empresa</th>
            <th className={`${HEADER_CLASS} min-w-24`}>Modalidad</th>
            <th className={`${HEADER_CLASS_CENTER} min-w-20`}>Estado</th>
            <th className={`${HEADER_CLASS_CENTER} w-16`}>Acción</th>
        </tr>
    );

    return (
        <AdminLayout title="Contratos" subtitle="Gestión global de contratos del sistema">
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
                    className="max-w-xs"
                />
            </div>

            {/* Search + Sort */}
            <div className="bg-panel-bg rounded-xl border border-gray-500 p-5 mb-6 shadow-sm">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                        <Search size={16} className="text-gray-400 shrink-0" />
                        <input
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por código, egresado, empresa o convocatoria..."
                            className="w-full h-11 border border-gray-500 rounded-lg px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-dark focus:border-transparent transition"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setSortOrder(o => o === "asc" ? "desc" : "asc")}
                        className="inline-flex items-center gap-1.5 h-11 px-4 rounded-lg border border-gray-500 text-sm font-medium text-gray-600 hover:bg-surface-muted transition-colors"
                    >
                        Código
                        <ArrowUp size={14}
                            className="transition-transform duration-300"
                            style={{ transform: sortOrder === "desc" ? "rotate(180deg)" : "rotate(0deg)" }}
                        />
                    </button>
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
                                    message="No se encontraron contratos."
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
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-700">{c.convocatoria_titulo || "—"}</td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 font-medium text-gray-800">{c.egresado_nombre}</td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-600">{c.empresa_razon_social}</td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-500">{c.modalidad_contrato || "—"}</td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    <StatusBadge status={c.estado} />
                                </td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    <Button
                                        type="button"
                                        onClick={() => handleVerDetalle(c.id)}
                                        variant="action"
                                        className="p-1.5 text-gray-400 hover:text-brand-dark hover:bg-blue-50"
                                        title="Ver detalle"
                                    >
                                        <Eye size={15} />
                                    </Button>
                                </td>
                            </>
                        )}
                        components={virtuosoTableComponents}
                    />
                )}
                {total > 0 && (
                    <Paginacion data={paginatedData} page={page} onPageChange={setPage} />
                )}
            </TableContainer>

            <ContratoDetalleModal
                isOpen={!!detalle}
                onClose={() => setDetalle(null)}
                contrato={detalle}
                loading={detalleLoading}
                onDownloadPdf={(id, filename) => adminContratosApi.descargarContratoPDF(id, filename)}
            />
        </AdminLayout>
    );
}
