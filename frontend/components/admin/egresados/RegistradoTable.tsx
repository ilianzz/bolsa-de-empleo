"use client";

import { Mail, GraduationCap, Trash2 } from "lucide-react";
import { Paginated, RegistradoAdminItem } from "@/lib/adminApi";
import React from "react";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";

interface RegistradoTableProps {
    data: Paginated<RegistradoAdminItem> | null;
    loading: boolean;
    page: number;
    onPageChange: (page: number) => void;
    onResetFilters: () => void;
    hayFiltros: boolean;
    onVerDetalle?: (egresadoId: string) => void;
    onDelete: (item: RegistradoAdminItem) => void;
    procesando: string | null;
}

const COLUMNAS = 6;

export function RegistradoTable({ data, loading, page, onPageChange, onResetFilters, hayFiltros, onVerDetalle, onDelete, procesando }: RegistradoTableProps) {
    const items = data?.items ?? [];

    const headerRow = (
        <tr className="border-b border-gray-500">
            <th className={`${HEADER_CLASS_CENTER} w-10`}>No.</th>
            <th className={`${HEADER_CLASS} min-w-56`}>Usuario</th>
            <th className={`${HEADER_CLASS} min-w-28`}>Documento</th>
            <th className={`${HEADER_CLASS} min-w-80`}>Formaciones</th>
            <th className={`${HEADER_CLASS} min-w-24`}>Estado</th>
            <th className={`${HEADER_CLASS_CENTER} w-16`}>Acción</th>
        </tr>
    );

    return (
        <TableContainer>
            {loading ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[860px] md:min-w-[980px]">
                        <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <SkeletonRows rows={10} columns={COLUMNAS} />
                        </tbody>
                    </table>
                </div>
            ) : (!data || !data.items || data.items.length === 0) ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[860px] md:min-w-[980px]">
                        <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <EmptyTableRow
                                colSpan={COLUMNAS}
                                message="No se encontraron registrados."
                                icon={<GraduationCap size={32} />}
                                action={hayFiltros ? (
                                    <button type="button" onClick={onResetFilters} className="mt-2 text-xs text-brand-dark hover:underline">
                                        Limpiar filtros
                                    </button>
                                ) : undefined}
                            />
                        </tbody>
                    </table>
                </div>
            ) : (
                <TableVirtuoso
                    style={{ height: "100%" }}
                    data={items}
                    computeItemKey={(_, item) => item.id}
                    fixedHeaderContent={() => headerRow}
                    itemContent={(idx: number, item: RegistradoAdminItem) => {
                        const clickable = !!item.egresado_id && !!onVerDetalle;
                        const formaciones = item.formaciones ?? [];

                        return (
                            <>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    <span className="font-mono text-gray-400">
                                        {String(((data?.page ?? 1) - 1) * (data?.page_size ?? 15) + (idx + 1))}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                    <button
                                        type="button"
                                        className={`font-semibold text-left ${clickable ? "text-brand-dark hover:underline" : "text-gray-800"}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (clickable) onVerDetalle?.(item.egresado_id!);
                                        }}
                                        disabled={!clickable}
                                    >
                                        {item.nombre || "—"} {item.apellido || ""}
                                    </button>
                                    <div className="flex items-center gap-1 text-gray-500 text-[10px] mt-0.5">
                                        <Mail size={9} className="text-gray-400" />
                                        <span className="truncate max-w-36 md:max-w-52">{item.email}</span>
                                    </div>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-700">{item.numero_documento || "—"}</td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-700">
                                    {formaciones.length > 0 ? (
                                        <div className="flex flex-col gap-0.5">
                                            {formaciones.map((f: any, index: number) => (
                                                <div key={index} className="flex items-center gap-1">
                                                    <GraduationCap size={10} className="text-gray-400" />
                                                    <span className="text-[10px]">{f.titulo_itp || f.programa_academico || String(f)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-gray-400">—</span>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    {item.is_active ? (
                                        <StatusBadge status="activo" />
                                    ) : (
                                        <StatusBadge status="inactivo" />
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    <Button
                                        type="button"
                                        onClick={() => onDelete(item)}
                                        variant="action"
                                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50"
                                        title="Eliminar registro"
                                        disabled={procesando === item.id}
                                    >
                                        <Trash2 size={14} />
                                    </Button>
                                </td>
                            </>
                        );
                    }}
                    components={{
                        Scroller: React.forwardRef<HTMLDivElement, any>(({ style, ...props }, ref) => (
                            <div {...props} ref={ref} className="overflow-auto flex-grow relative" style={style} />
                        )),
                        Table: (props: any) => (
                            <table {...props} className="w-full text-[11px] border-separate border-spacing-0 min-w-[860px] md:min-w-[980px]" style={{ tableLayout: 'fixed' }} />
                        ),
                        TableHead: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <thead ref={ref} {...props} className="sticky top-0 z-10 bg-surface-strong" />
                        )),
                        TableBody: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <tbody {...props} ref={ref} className="divide-y divide-gray-100" />
                        )),
                        TableRow: (props: any) => (
                            <tr {...props} className="hover:bg-blue-50/30 transition-colors border-b border-gray-500" />
                        ),
                    }}
                />
            )}
            <div className="shrink-0">
                {data && <Paginacion data={data} page={page} onPageChange={onPageChange} />}
            </div>
        </TableContainer>
    );
}
