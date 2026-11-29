"use client";

import { Search, X, ArrowUpDown, Plus, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EgresadoCatalogOption } from "@/lib/admin/types";
import { FilterSelect, FilterOption, getFilterColor } from "@/components/shared/FilterSelect";
import { CARRERA_COLORS, NIVEL_STYLES } from "@/lib/constants/carreras";

interface EgresadoFiltersProps {
    q: string;
    nivel: string;
    programa: string;
    sortName: "" | "asc" | "desc";
    hasDuplicates: string;
    niveles: EgresadoCatalogOption[];
    programas: EgresadoCatalogOption[];
    total: number;
    totalUnicos?: number;
    dispatch: (action: unknown) => void;
    onRefresh: () => void;
    onCrear: () => void;
}

function getProgramaColor(value: string): { bg: string } {
    return CARRERA_COLORS[value] ?? { bg: "bg-gray-100" };
}

function getNivelColor(value: string): { bg: string } {
    return NIVEL_STYLES[value as keyof typeof NIVEL_STYLES] ?? { bg: "bg-gray-100" };
}

export function EgresadoFilters({
    q, nivel, programa, sortName, hasDuplicates, niveles, programas,
    total, totalUnicos, dispatch, onRefresh, onCrear,
}: EgresadoFiltersProps) {

    const hayFiltros = q || nivel || programa || sortName || hasDuplicates;

    const nivelOptions: FilterOption[] = [
        { value: "", label: "Todos los niveles", color: "bg-gray-500" },
        ...niveles.filter(n => n.value).map(n => ({
            value: n.value,
            label: n.label,
            color: getNivelColor(n.value).bg,
        })),
    ];

    const programaOptions: FilterOption[] = [
        { value: "", label: "Todos los programas", color: "bg-gray-500" },
        ...programas.filter(p => p.value).map(p => ({
            value: p.value,
            label: p.label,
            color: getProgramaColor(p.value).bg,
        })),
    ];

    return (
        <div className="flex flex-col gap-3 mb-5">
            <div className="flex items-center gap-2 bg-panel-bg border border-gray-500 rounded-xl px-4 py-2.5 shadow-sm w-full flex-wrap">
                <Search size={16} className="text-gray-400 shrink-0" />
                <input
                    type="text"
                    value={q}
                    onChange={(e) => dispatch({ type: "SET_Q", payload: e.target.value })}
                    placeholder="Buscar por nombre, apellido o documento..."
                    className="flex-1 min-w-[140px] bg-panel-bg border-gray-500 outline-none text-sm text-gray-700 placeholder:text-gray-400"
                />
                {q && (
                    <button type="button" onClick={() => dispatch({ type: "SET_Q", payload: "" })} className="p-0.5 hover:bg-gray-100 rounded">
                        <X size={14} className="text-gray-400" />
                    </button>
                )}

                <div className="h-5 w-px bg-gray-500" />

                <FilterSelect
                    options={nivelOptions}
                    value={nivel}
                    onChange={(val) => dispatch({ type: "SET_NIVEL", payload: val })}
                    placeholder="Nivel"
                    className="min-w-[140px]"
                />

                <FilterSelect
                    options={programaOptions}
                    value={programa}
                    onChange={(val) => dispatch({ type: "SET_PROGRAMA", payload: val })}
                    placeholder="Programa"
                    className="min-w-[160px]"
                />

                <div className="h-5 w-px bg-gray-500" />

                <button
                    type="button"
                    onClick={() => dispatch({ type: "SET_SORT_NAME", payload: sortName === "asc" ? "desc" : sortName === "desc" ? "" : "asc" })}
                    className={`flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg border transition-colors ${
                        sortName ? "bg-brand-dark text-white border-brand-dark" : "border-gray-500 text-gray-500 hover:bg-gray-50"
                    }`}
                    title="Ordenar por nombre A-Z / Z-A"
                >
                    <ArrowUpDown size={12} />
                    {sortName === "asc" ? "A-Z" : sortName === "desc" ? "Z-A" : "Nombre"}
                </button>

                <button
                    type="button"
                    onClick={() => dispatch({ type: "SET_HAS_DUPLICATES", payload: hasDuplicates === "true" ? "" : "true" })}
                    className={`flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg border transition-colors ${
                        hasDuplicates === "true" ? "bg-purple-700 text-white border-purple-700" : "border-gray-500 text-gray-500 hover:bg-gray-50"
                    }`}
                    title="Mostrar solo egresados con documentos duplicados"
                >
                    <Copy size={12} />
                    {hasDuplicates === "true" ? "Duplicados" : "Duplicados"}
                </button>

                <span className="text-[10px] text-gray-600 whitespace-nowrap">
                    {total.toLocaleString()} egresados únicos
                </span>

                <button type="button" onClick={onRefresh} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors" title="Actualizar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>
                </button>

                <div className="h-5 w-px bg-gray-500" />

                <Button type="button" onClick={onCrear} className="text-xs px-3 py-1.5">
                    <Plus size={13} /> Nuevo
                </Button>
            </div>
            {hayFiltros && (
                <button type="button" onClick={() => dispatch({ type: "RESET_FILTERS" })} className="text-xs text-gray-500 hover:text-gray-700 underline self-start">
                    Limpiar filtros
                </button>
            )}
        </div>
    );
}
