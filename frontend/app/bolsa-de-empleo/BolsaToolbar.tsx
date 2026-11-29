"use client";

import { Grid3X3, ListFilter, X, Tag } from "lucide-react";
import { Categoria } from "@/hooks/useCategorias";

interface BolsaToolbarProps {
    loading: boolean;
    totalCount: number;
    activeCategorias: Categoria[];
    busqueda: string;
    viewMode: "list" | "grid";
    sortBy: "recent" | "deadline";
    onToggleViewMode: () => void;
    onSortChange: (sortBy: "recent" | "deadline") => void;
    onClearCategorias: () => void;
}

export function BolsaToolbar({
    loading,
    totalCount,
    activeCategorias,
    busqueda,
    viewMode,
    sortBy,
    onToggleViewMode,
    onSortChange,
    onClearCategorias,
}: BolsaToolbarProps) {

    return (
        <div className="bg-transparent border-b border-gray-500 py-3 px-4 shrink-0 relative z-0">
            <div className="max-w-[95vw] mx-auto flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                    <p className="text-sm text-gray-600">
                        {loading ? (
                            <span className="inline-block w-8 h-4 bg-gray-200 rounded animate-pulse"></span>
                        ) : (
                            <>
                                {`${totalCount} vacante(s)`}
                                {activeCategorias.length > 0 && (
                                    <span className="inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                                        style={{ backgroundColor: activeCategorias[0].color || "var(--brand-dark)" }}>
                                        <Tag size={10} />
                                        {activeCategorias.length === 1 ? activeCategorias[0].nombre : `${activeCategorias.length} categorías`}
                                    </span>
                                )}
                                {busqueda && activeCategorias.length === 0 && (
                                    <span>{busqueda}</span>
                                )}
                            </>
                        )}
                    </p>

                    {activeCategorias.length > 0 && (
                        <button
                            type="button"
                            onClick={onClearCategorias}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            aria-label={"Quitar filtro"}
                        >
                            <X size={12} /> {"Quitar filtro"}
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onToggleViewMode}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        title={viewMode === "list" ? "Cambiar a vista de grilla" : "Cambiar a vista de lista"}
                        aria-label={viewMode === "list" ? "Cambiar a vista de grilla" : "Cambiar a vista de lista"}
                    >
                        {viewMode === "list" ? <Grid3X3 size={18} /> : <ListFilter size={18} />}
                    </button>

                    <select
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value as BolsaToolbarProps["sortBy"])}
                        className="text-sm border border-gray-500 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-blue bg-panel-bg"
                        aria-label={"Mas recientes"}
                    >
                        <option value="recent">{"Mas recientes"}</option>
                        <option value="deadline">{"Próximo a cerrar"}</option>
                    </select>
                </div>
            </div>
        </div>
    );
}
