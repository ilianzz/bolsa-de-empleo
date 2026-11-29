"use client";

import React from "react";
import { CheckCircle, XCircle, Eye, MessageSquare, ChevronDown, ChevronUp, PauseCircle, Lock, Play, Building2, GraduationCap } from "lucide-react";
import { ConvocatoriaAdminItem, Paginated } from "@/lib/adminApi";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER, HEADER_CLASS_RIGHT } from "@/components/shared/TableComponents";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ConvocatoriaTableProps {
    data: Paginated<ConvocatoriaAdminItem> | null;
    loading: boolean;
    page: number;
    dispatch: React.Dispatch<any>;
    verDetalle: (conv: ConvocatoriaAdminItem) => void;
    cargar: () => void;
    onCrudAction?: (conv: ConvocatoriaAdminItem, type: "editar" | "pausar" | "cancelar" | "cerrar") => void;
}

const COLUMNAS = 6;

function formatFecha(value?: string): string {
    if (!value) return "—";
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("es-CO");
}

export default function ConvocatoriaTable({ data, loading, page, dispatch, verDetalle, onCrudAction }: ConvocatoriaTableProps) {
    const [expandedEdits, setExpandedEdits] = React.useState<Record<string, boolean>>({});

    const items = data?.items ?? [];
    const mainIndexMap = React.useMemo(() => {
        const map = new Map<string, number>();
        items.forEach((conv, i) => {
            map.set(conv.id, ((data?.page ?? 1) - 1) * (data?.page_size ?? 10) + i + 1);
        });
        return map;
    }, [items, data?.page, data?.page_size]);

    const virtuosoRows = React.useMemo(() => {
        const rows: Array<
            | { type: "main"; conv: ConvocatoriaAdminItem }
            | { type: "edits"; conv: ConvocatoriaAdminItem }
        > = [];
        for (const conv of items) {
            rows.push({ type: "main", conv });
            if ((conv.edit_count ?? 0) >= 1 && expandedEdits[conv.id]) {
                rows.push({ type: "edits", conv });
            }
        }
        return rows;
    }, [items, expandedEdits]);

    const headerRow = (
        <tr className="border-b border-gray-500">
            <th className={`${HEADER_CLASS_CENTER} w-10`}>No.</th>
            <th className={`${HEADER_CLASS} min-w-44`}>Título</th>
            <th className={`${HEADER_CLASS} min-w-36`}>Empresa</th>
            <th className={`${HEADER_CLASS} w-24`}>Estado</th>
            <th className={`${HEADER_CLASS} w-24`}>Cierre</th>
            <th className={`${HEADER_CLASS_RIGHT} min-w-[160px]`}>Acciones</th>
        </tr>
    );

    return (
        <TableContainer>
            {loading ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[900px]">
                        <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <SkeletonRows rows={8} columns={COLUMNAS} />
                        </tbody>
                    </table>
                </div>
            ) : (!data || !data.items || data.items.length === 0) ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[900px]">
                        <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <EmptyTableRow
                                colSpan={COLUMNAS}
                                message="No se encontraron convocatorias."
                                icon={<GraduationCap size={32} />}
                            />
                        </tbody>
                    </table>
                </div>
            ) : (
                <TableVirtuoso
                    style={{ height: "100%" }}
                    data={virtuosoRows}
                    computeItemKey={(_, row) => row.type === "main" ? row.conv.id : `${row.conv.id}-edits`}
                    fixedHeaderContent={() => headerRow}
                    itemContent={(idx, row) => {
                        const conv = row.conv;
                        if (row.type === "edits") {
                            return (
                                <td colSpan={COLUMNAS} className="px-5 py-2 text-xs text-gray-600 border-b border-gray-100 bg-gray-50">
                                    Esta convocatoria fue editada ({conv.edit_count ?? 0}) veces
                                    {conv.last_edited_at ? ` · última edición: ${formatFecha(conv.last_edited_at)}` : ""}
                                </td>
                            );
                        }

                        const rowNumber = mainIndexMap.get(conv.id) ?? "";

                        return (
                            <>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                    <span className="font-mono text-gray-400">{rowNumber}</span>
                                </td>
                                <td className="px-3 py-2.5 border-b border-gray-500 overflow-hidden">
                                    <p className="font-semibold text-gray-800 truncate max-w-[180px]" title={conv.titulo}>{conv.titulo}</p>
                                    {(conv.categorias_nombres?.length ?? 0) > 0 && (
                                        <p className="text-[10px] text-gray-400 truncate max-w-[180px] mt-0.5">
                                            {conv.categorias_nombres!.slice(0, 2).join(", ")}
                                            {(conv.categorias_nombres!.length > 2) ? ` +${conv.categorias_nombres!.length - 2}` : ""}
                                        </p>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 border-b border-gray-500">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <Building2 size={11} className="text-gray-400 shrink-0" />
                                        <span className="truncate max-w-[120px] text-gray-700" title={conv.empresa_nombre}>
                                            {conv.empresa_nombre || "—"}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-3 py-2.5 border-b border-gray-500">
                                    <StatusBadge status={conv.estado} />
                                </td>
                                <td className="px-3 py-2.5 border-b border-gray-500 text-gray-500 text-xs">
                                    {formatFecha(conv.fecha_cierre)}
                                </td>
                                <td className="px-3 py-2.5 border-b border-gray-500">
                                    <div className="flex items-center justify-end gap-0.5 flex-wrap">
                                        {((conv.edit_count ?? 0) >= 1) && (
                                            <Button type="button"
                                                onClick={() => setExpandedEdits((prev) => ({ ...prev, [conv.id]: !prev[conv.id] }))}
                                                variant="action"
                                                className="p-1.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100"
                                                title="Ver ediciones">
                                                {expandedEdits[conv.id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                            </Button>
                                        )}
                                        <Button type="button" onClick={() => verDetalle(conv)}
                                            variant="action"
                                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                            title="Ver detalle">
                                            <Eye size={14} />
                                        </Button>
                                        {conv.estado === "pendiente" && (
                                            <>
                                                <Button type="button"
                                                    onClick={() => dispatch({ type: "SET_MODAL", payload: { conv, accion: "aprobada" } })}
                                                    variant="action"
                                                    className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                                                    title="Aprobar">
                                                    <CheckCircle size={14} />
                                                </Button>
                                                <Button type="button"
                                                    onClick={() => dispatch({ type: "SET_MODAL", payload: { conv, accion: "observaciones" } })}
                                                    variant="action"
                                                    className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                                                    title="Observaciones">
                                                    <MessageSquare size={14} />
                                                </Button>
                                                <Button type="button"
                                                    onClick={() => dispatch({ type: "SET_MODAL", payload: { conv, accion: "rechazada" } })}
                                                    variant="action"
                                                    className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50"
                                                    title="Rechazar">
                                                    <XCircle size={14} />
                                                </Button>
                                            </>
                                        )}
                                        {onCrudAction && (
                                            <>
                                                {conv.estado === "aprobada" && (
                                                    <>
                                                        <Button type="button" onClick={() => onCrudAction(conv, "cerrar")}
                                                            variant="action" className="p-1.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100"
                                                            title="Cerrar anticipadamente">
                                                            <Lock size={14} />
                                                        </Button>
                                                        <Button type="button" onClick={() => onCrudAction(conv, "pausar")}
                                                            variant="action" className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                                                            title="Pausar">
                                                            <PauseCircle size={14} />
                                                        </Button>
                                                    </>
                                                )}
                                                {conv.estado === "pausada" && (
                                                    <Button type="button" onClick={() => onCrudAction(conv, "pausar")}
                                                        variant="action" className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                                                        title="Reanudar">
                                                        <Play size={14} />
                                                    </Button>
                                                )}
                                                {(conv.estado !== "cancelada" && conv.estado !== "cerrada") && (
                                                    <Button type="button" onClick={() => onCrudAction(conv, "cancelar")}
                                                        variant="action" className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50"
                                                        title="Cancelar">
                                                        <XCircle size={14} />
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </td>
                            </>
                        );
                    }}
                    components={{
                        Scroller: React.forwardRef<HTMLDivElement, any>(({ style, ...props }, ref) => (
                            <div {...props} ref={ref} className="overflow-auto flex-grow relative" style={style} />
                        )),
                        Table: (props: any) => (
                            <table {...props} className="w-full text-[11px] border-separate border-spacing-0 min-w-[900px]" style={{ tableLayout: "fixed" }} />
                        ),
                        TableHead: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <thead ref={ref} {...props} className="sticky top-0 z-10 bg-surface-strong" />
                        )),
                        TableBody: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <tbody {...props} ref={ref} className="divide-y divide-gray-100" />
                        )),
                        TableRow: React.memo(({ item, ...props }: any) => (
                            <tr {...props}
                                className={`border-b border-gray-500 transition-colors ${item.type === "edits" ? "bg-gray-50" : "hover:bg-blue-50/30"}`}
                            />
                        )),
                    }}
                />
            )}

            <div className="shrink-0">
                {data && <Paginacion data={data} page={page} onPageChange={(p) => dispatch({ type: "SET_PAGE", payload: p })} />}
            </div>
        </TableContainer>
    );
}
