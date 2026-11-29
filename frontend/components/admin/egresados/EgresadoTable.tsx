"use client";

import {
    Mail, Phone, GraduationCap, Award, Trash2,
    BookOpen,
} from "lucide-react";
import { EgresadoAdminItem, Paginated } from "@/lib/adminApi";
import React from "react";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, EmptyTableRow, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";

interface EgresadoTableProps {
    data: Paginated<EgresadoAdminItem> | null;
    loading: boolean;
    procesando: string | null;
    page: number;
    onPageChange: (p: number) => void;
    onResetFilters: () => void;
    onVerDetalle: (id: string) => void;
    onDelete: (egresado: EgresadoAdminItem) => void;
    hayFiltros: boolean;
}

const NIVEL_STYLES: Record<string, { color: string; bgHover: string }> = {
    "tecnico_profesional": { color: "text-orange-600", bgHover: "hover:bg-orange-50" },
    "tecnologico": { color: "text-blue-600", bgHover: "hover:bg-blue-50" },
    "profesional": { color: "text-emerald-600", bgHover: "hover:bg-emerald-50" },
    "especialista": { color: "text-purple-600", bgHover: "hover:bg-purple-50" },
};

const COLUMNAS = 7;

export function EgresadoTable({
    data, loading, procesando, page,
    onPageChange, onResetFilters, onVerDetalle, onDelete, hayFiltros,
}: EgresadoTableProps) {
    const items = data?.items ?? [];

    const numeroPorEgresado = React.useMemo(() => {
        const map = new Map<string, number>();
        let counter = 0;
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!map.has(it.id)) {
                counter += 1;
                map.set(it.id, ((data?.page ?? 1) - 1) * (data?.page_size ?? 15) + counter);
            }
        }
        return map;
    }, [items, data?.page, data?.page_size]);

    const headerRow = (
        <tr className="border-b border-gray-500">
            <th className={`${HEADER_CLASS_CENTER} w-10`}>No.</th>
            <th className={`${HEADER_CLASS} min-w-44`}>Egresado</th>
            <th className={`${HEADER_CLASS} min-w-28`}>Documento</th>
            <th className={`${HEADER_CLASS} min-w-48`}>Titulaciones</th>
            <th className={`${HEADER_CLASS} min-w-40`}>Contacto</th>
            <th className={`${HEADER_CLASS_CENTER} min-w-24`}>Cuenta</th>
            <th className={`${HEADER_CLASS_CENTER} w-16`}>Acción</th>
        </tr>
    );

    return (
        <TableContainer>
            {loading ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                        <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <SkeletonRows rows={10} columns={COLUMNAS} />
                        </tbody>
                    </table>
                </div>
            ) : items.length === 0 ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]">
                        <thead className="sticky top-0 z-[1]">{headerRow}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <EmptyTableRow
                                colSpan={COLUMNAS}
                                message="No se encontraron egresados."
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
                    computeItemKey={(idx, eg) => `${eg.id}-${eg.carrera_id || idx}`}
                    fixedHeaderContent={() => headerRow}
                    itemContent={(_, eg) => {
                        const style = eg.carrera_nivel ? NIVEL_STYLES[eg.carrera_nivel] : null;
                        const numero = numeroPorEgresado.get(eg.id);

                        return (
                            <>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500 align-top">
                                    <span className="font-mono text-gray-400 text-xs">
                                        {numero != null ? String(numero) : "—"}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 align-top">
                                    <button
                                        type="button"
                                        onClick={() => onVerDetalle(eg.id)}
                                        className="text-left font-semibold text-gray-800 hover:text-brand-dark hover:underline transition-colors uppercase tracking-wide"
                                    >
                                        {eg.nombre} {eg.apellido}
                                    </button>
                                    {eg.es_titulado_multiple && (
                                        <span className="inline-flex items-center gap-1 ml-2 px-1.5 py-0.5 rounded bg-purple-50 border border-purple-200 text-purple-700 font-bold text-[9px] whitespace-nowrap">
                                            <Award size={10} /> {eg.total_titulaciones} TITULADO
                                        </span>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-600 align-top">
                                    <span className="font-medium">{eg.tipo_documento}</span> {eg.numero_documento}
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                                    {eg.carreras && eg.carreras.length > 0 ? (
                                        <div className="flex flex-wrap gap-1">
                                            {eg.carreras.slice(0, 2).map((c, i) => {
                                                const s = c.carrera_nivel ? NIVEL_STYLES[c.carrera_nivel] : null;
                                                return (
                                                    <span key={i} className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wide border ${s?.color || "text-gray-600"} ${s?.bgHover.replace("hover:", "") || "bg-gray-50"} border-current/20`}>
                                                        <BookOpen size={9} />
                                                        {c.carrera_nombre}
                                                    </span>
                                                );
                                            })}
                                            {eg.carreras.length > 2 && (
                                                <span className="text-[9px] text-gray-400 font-medium px-1 py-0.5" title={eg.carreras.slice(2).map(c => c.carrera_nombre).join(", ")}>
                                                    +{eg.carreras.length - 2} más
                                                </span>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-gray-300">—</span>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-xs border-b border-gray-500 text-gray-600 align-top">
                                    <div className="flex flex-col gap-0.5">
                                        <div className="flex items-center gap-1">
                                            <Mail size={9} className="text-gray-400" />
                                            <span className="truncate max-w-[140px]">{eg.email}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Phone size={9} className="text-gray-400" />
                                            {eg.celular || <span className="text-gray-300">—</span>}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500 align-top">
                                    {(() => {
                                        if (!eg.cuenta?.existe) return <StatusBadge status="sin_cuenta" />;
                                        if (eg.cuenta.eliminada) return <StatusBadge status="cuenta_eliminada" />;
                                        if (!eg.cuenta.verificada) return <StatusBadge status="cuenta_sin_verificar" />;
                                        if (!eg.cuenta.activa) return <StatusBadge status="cuenta_inactiva" />;
                                        return <StatusBadge status="cuenta_activa" />;
                                    })()}
                                </td>
                                <td className="px-3 py-2.5 text-center border-b border-gray-500 align-top">
                                    <Button
                                        type="button"
                                        onClick={() => onDelete(eg)}
                                        variant="action"
                                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50"
                                        title="Eliminar egresado"
                                        disabled={procesando === eg.id}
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
                            <table {...props} className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]" style={{ tableLayout: 'fixed' }} />
                        ),
                        TableHead: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <thead ref={ref} {...props} className="sticky top-0 z-10 bg-surface-strong" />
                        )),
                        TableBody: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <tbody {...props} ref={ref} className="divide-y divide-gray-100" />
                        )),
                        TableRow: React.memo(({ item, ...props }: any) => {
                            const style = item.carrera_nivel ? NIVEL_STYLES[item.carrera_nivel] : null;
                            return (
                                <tr
                                    {...props}
                                    className={`border-b border-gray-500 hover:bg-blue-50/30 transition-colors ${style?.bgHover || ""}`}
                                />
                            );
                        }),
                    }}
                />
            )}
            {data && data.total > 0 && (
                <Paginacion data={data as any} page={page} onPageChange={onPageChange} />
            )}
        </TableContainer>
    );
}
