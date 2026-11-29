"use client";

import {
    Building2, Pause, Trash2, Eye, Edit,
    Mail, Phone, MapPin, Globe, Search
} from "lucide-react";
import { EmpresaAdminItem, Paginated, CampoDinamicoItem } from "@/lib/adminApi";
import React, { useMemo, useState } from "react";
import { TableVirtuoso } from "react-virtuoso";
import { Paginacion, SkeletonRows, TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER } from "@/components/shared/TableComponents";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";

const CAMPOS_EXCLUIDOS = new Set([
    "razon_social", "nit", "email", "email_contacto",
    "nombre_contacto", "cargo_contacto", "telefono", "sector",
]);

function normalizeKey(value: unknown): string {
    if (value == null) return "";
    return String(value)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[\s\-]+/g, "_")
        .replace(/[^a-z0-9_]/g, "_")
        .replace(/_+/g, "_")
        .replace(/^_+|_+$/g, "");
}

const CAMPOS_EXCLUIDOS_NORM = new Set(Array.from(CAMPOS_EXCLUIDOS).map(normalizeKey));

function shouldHideCampo(campo: CampoDinamicoItem): boolean {
    const nombre = normalizeKey(campo.nombre);
    const etiqueta = normalizeKey(campo.etiqueta);
    return (
        (!!nombre && CAMPOS_EXCLUIDOS_NORM.has(nombre)) ||
        (!!etiqueta && CAMPOS_EXCLUIDOS_NORM.has(etiqueta))
    );
}



interface EmpresaTableProps {
    data: Paginated<EmpresaAdminItem> | null;
    loading: boolean;
    camposDinamicos: CampoDinamicoItem[];
    page: number;
    onPageChange: (p: number) => void;
    onSuspender: (empresa: EmpresaAdminItem) => void;
    onDelete: (id: string) => void;
    onVerDetalle?: (empresa: EmpresaAdminItem) => void;
    onEditar?: (empresa: EmpresaAdminItem) => void;
}

export function EmpresaTable({
    data, loading, camposDinamicos, page,
    onPageChange, onSuspender, onDelete,
    onVerDetalle, onEditar,
}: EmpresaTableProps) {
    const [searchTerm, setSearchTerm] = useState("");

    const filteredItems = useMemo(() => {
        if (!data?.items || !searchTerm.trim()) return data?.items || [];
        const term = searchTerm.toLowerCase();
        return data.items.filter((emp) =>
            emp.razon_social?.toLowerCase().includes(term) ||
            emp.nit?.toLowerCase().includes(term) ||
            emp.estado?.toLowerCase().includes(term) ||
            emp.sector?.toLowerCase().includes(term) ||
            emp.nombre_contacto?.toLowerCase().includes(term) ||
            emp.email_contacto?.toLowerCase().includes(term)
        );
    }, [data?.items, searchTerm]);

    const camposVisibles = camposDinamicos.filter((c) => !shouldHideCampo(c));
    const totalColumnas = 6 + camposVisibles.length;

    const filterRow = (sticky = false) => {
        const s = sticky ? "sticky left-0 z-10 bg-surface-strong" : "";
        const s2 = sticky ? "sticky left-10 z-10 bg-surface-strong" : "";
        return (
            <tr className="border-b border-gray-500">
                <th className={`${HEADER_CLASS_CENTER} w-10 ${s}`}>No.</th>
                <th className={`${HEADER_CLASS} min-w-52 ${s2}`}>Empresa</th>
                <th className={`${HEADER_CLASS} min-w-32`}>NIT</th>
                <th className={`${HEADER_CLASS} min-w-48`}>Contacto</th>
                {camposVisibles.map((campo) => (
                    <th key={campo.id} className={`${HEADER_CLASS} min-w-36`}>{campo.etiqueta}</th>
                ))}
                <th className={`${HEADER_CLASS_CENTER} min-w-24`}>Estado</th>
                <th className={`${HEADER_CLASS_CENTER} min-w-20`}>Acciones</th>
            </tr>
        );
    };

    return (
        <TableContainer>
            <div className="px-4 py-2.5 border-b border-gray-500 bg-surface-strong flex items-center gap-3">
                <div className="relative max-w-sm flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Buscar por nombre, NIT o estado..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-dark bg-panel-bg"
                    />
                </div>
                {searchTerm && (
                    <span className="text-xs text-gray-500 shrink-0">
                        {filteredItems.length} de {data?.total ?? 0}
                    </span>
                )}
            </div>

            {loading ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[900px]">
                        <thead className="sticky top-0 z-[1]">{filterRow()}</thead>
                        <tbody className="divide-y divide-gray-100">
                            <SkeletonRows rows={10} columns={totalColumnas} />
                        </tbody>
                    </table>
                </div>
            ) : filteredItems.length === 0 ? (
                <div className="overflow-auto flex-grow relative flex items-center justify-center">
                    <div className="text-center py-14 px-5">
                        <div className="flex justify-center mb-2 text-gray-200"><Building2 size={32} /></div>
                        <p className="text-gray-400 text-sm">{searchTerm ? "No se encontraron resultados para la búsqueda" : "No se encontraron empresas"}</p>
                        {searchTerm && (
                            <div className="mt-2">
                                <button type="button" onClick={() => setSearchTerm("")} className="text-xs text-brand-dark hover:underline">
                                    Limpiar búsqueda
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <TableVirtuoso
                    style={{ height: "100%" }}
                    data={filteredItems}
                    computeItemKey={(_, emp) => emp.id}
                    fixedHeaderContent={() => filterRow()}
                    itemContent={(idx: number, emp: EmpresaAdminItem) => (
                        <>
                            <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                <span className="font-mono text-gray-400">
                                    {String(((data?.page ?? 1) - 1) * (data?.page_size ?? 10) + (idx + 1))}
                                </span>
                            </td>
                            <td className="px-3 py-2.5 border-b border-gray-500">
                                <div className="flex items-center gap-2.5">
                                    <div className="size-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                                        <Building2 size={14} className="text-indigo-600" />
                                    </div>
                                    <div className="min-w-0">
                                        {onVerDetalle ? (
                                            <button type="button" onClick={() => onVerDetalle(emp)}
                                                className="font-semibold text-gray-800 truncate max-w-[200px] text-left hover:text-brand-dark hover:underline transition-colors">
                                                {emp.razon_social}
                                            </button>
                                        ) : (
                                            <p className="font-semibold text-gray-800 truncate max-w-[200px]">{emp.razon_social}</p>
                                        )}
                                        <p className="text-[10px] text-gray-400">
                                            {[emp.ciudad, emp.departamento].filter(Boolean).join(", ") || "Sin ubicación"}
                                        </p>
                                    </div>
                                </div>
                            </td>
                            <td className="px-3 py-2.5 border-b border-gray-500">
                                <span className="font-mono text-xs text-gray-600 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">{emp.nit}</span>
                            </td>
                            <td className="px-3 py-2.5 border-b border-gray-500">
                                <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-1">
                                        <Mail size={9} className="text-gray-400 shrink-0" />
                                        <span className="truncate max-w-[140px] text-gray-600">{emp.email_contacto || "—"}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Phone size={9} className="text-gray-400 shrink-0" />
                                        <span className="text-gray-500">{emp.telefono || "—"}</span>
                                    </div>
                                    <div className="text-[10px] text-gray-400 truncate max-w-[140px]">
                                        {emp.nombre_contacto}{emp.cargo_contacto ? ` · ${emp.cargo_contacto}` : ""}
                                    </div>
                                </div>
                            </td>
                            {camposVisibles.map((campo) => (
                                <td key={campo.id} className="px-3 py-2.5 border-b border-gray-500 text-gray-600">
                                    <div className="truncate max-w-[160px]" title={emp.campos_dinamicos?.[campo.nombre] != null ? String(emp.campos_dinamicos?.[campo.nombre]) : undefined}>
                                        <RenderField campo={campo} value={emp.campos_dinamicos?.[campo.nombre]} />
                                    </div>
                                </td>
                            ))}
                            <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                <StatusBadge status={emp.estado} />
                            </td>
                            <td className="px-3 py-2.5 border-b border-gray-500">
                                <div className="flex items-center justify-center gap-0.5">
                                    {onVerDetalle && (
                                        <Button type="button" onClick={() => onVerDetalle(emp)} title="Ver detalle"
                                            variant="action" className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50">
                                            <Eye size={14} />
                                        </Button>
                                    )}
                                    {onEditar && (
                                        <Button type="button" onClick={() => onEditar(emp)} title="Editar"
                                            variant="action" className="p-1.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100">
                                            <Edit size={14} />
                                        </Button>
                                    )}
                                    {emp.estado === "aprobada" && (
                                        <Button type="button" onClick={() => onSuspender(emp)}
                                            title="Suspende la empresa (no puede publicar convocatorias). Requiere motivo."
                                            variant="action" className="p-1.5 text-amber-500 hover:text-amber-700 hover:bg-amber-50">
                                            <Pause size={14} />
                                        </Button>
                                    )}
                                    {onDelete && (
                                        <Button type="button" onClick={() => onDelete(emp.id)} title="Eliminar empresa"
                                            variant="action" className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50">
                                            <Trash2 size={14} />
                                        </Button>
                                    )}
                                </div>
                            </td>
                        </>
                    )}
                    components={{
                        Scroller: React.forwardRef<HTMLDivElement, any>(({ style, ...props }, ref) => (
                            <div {...props} ref={ref} className="overflow-auto flex-grow relative" style={style} />
                        )),
                        Table: (props: any) => (
                            <table {...props} className="w-full text-[11px] border-separate border-spacing-0 min-w-[900px]" style={{ tableLayout: 'fixed' }} />
                        ),
                        TableHead: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <thead ref={ref} {...props} className="sticky top-0 z-10 bg-surface-strong" />
                        )),
                        TableBody: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                            <tbody {...props} ref={ref} className="divide-y divide-gray-100" />
                        )),
                        TableRow: (props: any) => <tr {...props} className="transition-colors hover:bg-blue-50/30 border-b border-gray-500" />,
                    }}
                />
            )}

            <div className="shrink-0">
                {data && <Paginacion data={data} page={page} onPageChange={onPageChange} />}
            </div>
        </TableContainer>
    );
}

function RenderField({ campo, value }: { campo: CampoDinamicoItem; value: unknown }) {
    if (value == null || value === "") return <span className="text-gray-300">—</span>;
    if (Array.isArray(value)) {
        return (
            <div className="flex flex-wrap gap-1 max-w-[200px]">
                {value.slice(0, 2).map((item: any, i: number) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-medium truncate max-w-[80px]">
                        {item.categoria_nombre ?? item.carrera_nombre ?? String(item)}
                    </span>
                ))}
                {value.length > 2 && (
                    <span className="text-[9px] text-gray-400 font-medium px-1 py-0.5" title={value.slice(2).map((v: any) => v.categoria_nombre ?? v.carrera_nombre ?? String(v)).join(", ")}>
                        +{value.length - 2} más
                    </span>
                )}
            </div>
        );
    }
    if (campo.tipo === "email" || campo.nombre.toLowerCase().includes("email")) {
        return <div className="flex items-center gap-1"><Mail size={9} className="text-gray-400" /><span className="truncate">{String(value)}</span></div>;
    }
    if (campo.tipo === "tel" || campo.nombre.toLowerCase().includes("telefono") || campo.nombre.toLowerCase().includes("celular")) {
        return <div className="flex items-center gap-1"><Phone size={9} className="text-gray-400" />{String(value)}</div>;
    }
    if (campo.nombre.toLowerCase().includes("direccion") || campo.nombre.toLowerCase().includes("ciudad")) {
        return <div className="flex items-center gap-1"><MapPin size={9} className="text-gray-400" />{String(value)}</div>;
    }
    if (campo.tipo === "url") {
        return <div className="flex items-center gap-1 text-blue-500 hover:underline"><Globe size={9} />{String(value)}</div>;
    }
    if (campo.tipo === "checkbox") {
        return value ? <span className="text-emerald-600 font-medium">Sí</span> : <span className="text-gray-400">No</span>;
    }
    if (campo.tipo === "date") {
        return String(value).split("T")[0];
    }
    return String(value);
}
