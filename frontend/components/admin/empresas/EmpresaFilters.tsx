"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";

const ESTADOS_EMPRESA = ["aprobada", "suspendida", "pendiente", "rechazada"];

interface EmpresaFiltersProps {
    filtroEstado: string;
    total: number;
    onEstadoChange: (value: string) => void;
    onRefresh: () => void;
    onCrear: () => void;
}

export function EmpresaFilters({
    filtroEstado,
    total,
    onEstadoChange,
    onRefresh,
    onCrear,
}: EmpresaFiltersProps) {
    return (
        <div className="flex flex-col gap-3 mb-5">
            <div className="flex items-center gap-2 bg-panel-bg border border-gray-500 rounded-xl px-4 py-2.5 shadow-sm w-full flex-wrap">
                <FilterSelect
                    options={[
                        { value: "", label: "Todos los estados", color: getFilterColor("todas") },
                        ...ESTADOS_EMPRESA.map((e) => ({
                            value: e,
                            label: e.charAt(0).toUpperCase() + e.slice(1),
                            color: getFilterColor(e),
                        })),
                    ]}
                    value={filtroEstado}
                    onChange={onEstadoChange}
                    placeholder="Filtrar estado"
                    className="min-w-[160px]"
                />

                <div className="h-5 w-px bg-gray-500" />

                <span className="text-[10px] text-gray-600 whitespace-nowrap">
                    {total.toLocaleString()} empresa{total !== 1 ? "s" : ""}
                </span>

                <button
                    type="button"
                    onClick={onRefresh}
                    className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors"
                    title="Actualizar"
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 4v6h6M23 20v-6h-6" />
                        <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" />
                    </svg>
                </button>

                <div className="h-5 w-px bg-gray-500" />

                <Button type="button" onClick={onCrear} className="text-xs px-3 py-1.5">
                    <Plus size={13} /> Nueva Empresa
                </Button>
            </div>
        </div>
    );
}
