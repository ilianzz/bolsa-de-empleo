"use client";

import { Building2, Search, Loader2, ArrowLeft } from "lucide-react";
import { EmpresaAdminItem } from "@/lib/adminApi";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { TableContainer, HEADER_CLASS, HEADER_CLASS_CENTER } from "@/components/shared/TableComponents";

interface SelectEmpresaTableProps {
    empresas: EmpresaAdminItem[];
    loading: boolean;
    onSelect: (empresa: EmpresaAdminItem) => void;
    onBack: () => void;
}

export function SelectEmpresaTable({ empresas, loading, onSelect, onBack }: SelectEmpresaTableProps) {
    const [busqueda, setBusqueda] = useState("");

    const filtradas = useMemo(() => {
        const aprobadas = empresas.filter((e) => e.estado === "aprobada");
        if (!busqueda.trim()) return aprobadas;
        const q = busqueda.toLowerCase();
        return aprobadas.filter((e) =>
            e.razon_social.toLowerCase().includes(q) ||
            e.nit.toLowerCase().includes(q) ||
            (e.sector || "").toLowerCase().includes(q) ||
            (e.nombre_contacto || "").toLowerCase().includes(q) ||
            (e.email_contacto || "").toLowerCase().includes(q)
        );
    }, [empresas, busqueda]);

    return (
        <div>
            <div className="flex items-center gap-3 mb-4">
                <button type="button" onClick={onBack}
                    className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors">
                    <ArrowLeft size={14} /> Volver
                </button>
                <div className="relative flex-1 max-w-xs">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por nombre, NIT o sector..."
                        className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-dark bg-panel-bg"
                    />
                </div>
                {busqueda && (
                    <span className="text-xs text-gray-500 shrink-0">
                        {filtradas.length} de {empresas.length}
                    </span>
                )}
            </div>

            <TableContainer>
                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 size={24} className="animate-spin text-gray-400" />
                    </div>
                ) : filtradas.length === 0 ? (
                    <div className="flex items-center justify-center py-16">
                        <div className="text-center">
                            <Building2 size={32} className="mx-auto mb-2 text-gray-200" />
                            <p className="text-sm text-gray-400">
                                {empresas.length === 0
                                    ? "No hay empresas aprobadas disponibles."
                                    : "No se encontraron empresas con ese criterio."}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-auto flex-grow relative">
                        <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[800px]" style={{ tableLayout: "fixed" }}>
                            <thead className="sticky top-0 z-10 bg-surface-strong">
                                <tr className="border-b border-gray-500">
                                    <th className={`${HEADER_CLASS} min-w-48`}>Empresa</th>
                                    <th className={`${HEADER_CLASS} min-w-28`}>NIT</th>
                                    <th className={`${HEADER_CLASS} min-w-24`}>Contacto</th>
                                    <th className={`${HEADER_CLASS_CENTER} w-20`}>Estado</th>
                                    <th className={`${HEADER_CLASS_CENTER} w-20`}>Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filtradas.map((emp) => (
                                    <tr key={emp.id} className="transition-colors hover:bg-blue-50/30 border-b border-gray-500">
                                        <td className="px-3 py-2.5 border-b border-gray-500">
                                            <div className="flex items-center gap-2">
                                                <div className="size-7 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                                                    <Building2 size={12} className="text-indigo-600" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-gray-800 truncate max-w-[160px]">{emp.razon_social}</p>
                                                    <p className="text-[10px] text-gray-400 truncate max-w-[160px]">
                                                        {[emp.ciudad, emp.departamento].filter(Boolean).join(", ") || "Sin ubicación"}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-2.5 border-b border-gray-500">
                                            <span className="font-mono text-xs text-gray-600 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">{emp.nit}</span>
                                        </td>
                                        <td className="px-3 py-2.5 border-b border-gray-500 text-gray-600 text-xs">
                                            <p className="truncate max-w-[140px]">{emp.nombre_contacto}</p>
                                            <p className="text-[10px] text-gray-400 truncate max-w-[140px]">{emp.email_contacto}</p>
                                        </td>
                                        <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                            <StatusBadge status={emp.estado} />
                                        </td>
                                        <td className="px-3 py-2.5 text-center border-b border-gray-500">
                                            <Button type="button" onClick={() => onSelect(emp)}
                                                className="text-xs px-3 py-1.5 bg-brand-dark text-white hover:bg-[#004536] rounded-lg font-medium whitespace-nowrap">
                                                Usar
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </TableContainer>
        </div>
    );
}
