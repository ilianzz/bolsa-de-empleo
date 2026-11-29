// IMPORTACIONES
import React, { useEffect, useState } from "react";
import { Search, MapPin, X, TrendingUp, Tags, Filter } from "lucide-react";
import AdvancedFilters from "@/components/convocatorias/AdvancedFilters";
import MultiCategoryFilter from "./CategoryFilter";
import { UbicacionAutocomplete } from "./UbicacionAutocomplete";
import { SearchAutocomplete } from "./SearchAutocomplete";
import { publicApi } from "@/lib/publicApi";

// INTERFACES
interface BolsaFiltersProps {
    filters: {
        busqueda: string;
        ciudad?: string;
        modalidad: string;
        categorias_ids: string[];
        salario_range: string;
        salario_min?: string;
        salario_max?: string;
        empresa?: string;
    };
    showFilters: boolean;
    onFilterChange: (updates: Partial<BolsaFiltersProps["filters"]>) => void;
    onToggleFilters: () => void;
    onResetFilters: () => void;
    onSearch: (e: React.FormEvent) => void;
    onSearchImmediate: (term: string) => void;
    searchInput?: string;
    onSearchInputChange?: (value: string) => void;
}

// COMPONENTE: BOLSA FILTERS (Barra Superior y Móvil)
export function BolsaFilters({
    filters,
    showFilters,
    onFilterChange,
    onToggleFilters,
    onResetFilters,
    onSearch,
    onSearchImmediate,
    searchInput,
    onSearchInputChange,
}: BolsaFiltersProps) {
    const displaySearch = searchInput !== undefined ? searchInput : filters.busqueda;
    const [popularTerms, setPopularTerms] = useState<string[]>([]);

    useEffect(() => {
        const frontendStop = new Set(["de","la","el","en","y","a","los","las","del","con","para","por","un","una","que","es","se","no","su","como","más","o","al","entre","todo","esta","ser","fue","cada","quien","cual","cuando","donde","sin","sobre","también","hasta","muy","porque","qué","fecha","año","tiene","será","sido","nueva","nuevo","busca","trabajo","empleo","vacante","desde","nosotros","trabaja","admin","probar","puta","puto","aasdsa","asdf","qwerty"]);
        const isGibberish = (w: string) => {
            const low = w.toLowerCase();
            if (low.length < 4) return true;
            if (new Set(low).size <= 2) return true;
            if (/(.)\1{2,}/.test(low)) return true;
            return false;
        };
        publicApi.getPopularTerms().then((terms) => {
            const cleaned = (Array.isArray(terms) ? terms : [])
                .map(t => String(t).trim())
                .filter(t => t.length >= 4 && t.length <= 30)
                .filter(t => !frontendStop.has(t.toLowerCase()))
                .filter(t => !isGibberish(t))
                .slice(0, 8);
            setPopularTerms(cleaned);
        }).catch(() => {});
    }, []);

    return (
        <>
            {/** HEADER DE BUSQUEDA */}
            <div className="bg-panel-bg border-b border-gray-500 py-8 px-4 shrink-0 shadow-sm relative z-10">
                <div className="max-w-[95vw] mx-auto">
                    <h1 className="text-center text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight mb-8">
                        Encuentra <span className="text-primary-blue">Tu próximo empleo</span>
                    </h1>
                    <form onSubmit={onSearch} className="mx-auto max-w-xl md:max-w-2xl flex flex-col md:flex-row bg-panel-bg border border-gray-500 md:rounded-full rounded-[1.5rem] overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-primary-blue focus-within:border-primary-blue transition-all">
                        <div className="flex-1 flex items-center px-5 py-3.5 border-b md:border-b-0 md:border-r border-gray-500">
                            <Search className="text-gray-400 size-5 mr-3 shrink-0" />
                            <SearchAutocomplete
                                value={displaySearch}
                                onChange={(v) => {
                                    if (onSearchInputChange) onSearchInputChange(v);
                                    else onFilterChange({ busqueda: v });
                                }}
                                onSearchImmediate={onSearchImmediate}
                            />
                        </div>
                        <div className="flex-1 flex items-center px-5 py-3.5">
                            <MapPin className="text-gray-400 size-5 mr-3 shrink-0" />
                            <UbicacionAutocomplete
                                value={filters.ciudad ?? ""}
                                onChange={(v) => onFilterChange({ ciudad: v })}
                                placeholder={"Ciudad o ubicación"}
                            />
                        </div>
                    </form>
                    <div className="md:hidden flex justify-center mt-3">
                        <button
                            type="button"
                            onClick={onToggleFilters}
                            className="text-gray-500 text-xs font-medium px-4 py-1.5 flex items-center gap-1.5 rounded-full border border-gray-500 hover:bg-gray-100 transition-colors"
                        >
                            <Filter size={12} />
                            {"Filtros"}
                        </button>
                    </div>
                    {popularTerms.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3 mx-auto max-w-xl md:max-w-2xl">
                        <span className="text-[11px] text-gray-400 font-medium mr-1">
                            <TrendingUp size={12} className="inline mr-0.5" />
                            {"Popular:"}:
                        </span>
                        {popularTerms.map(term => (
                            <button
                                type="button"
                                key={term}
                                onClick={() => {
                                    if (onSearchInputChange) onSearchInputChange(term);
                                    onSearchImmediate(term);
                                }}
                                className="cursor-pointer text-[12px] px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 hover:bg-primary-blue hover:text-white transition-colors font-medium"
                            >
                                {term}
                            </button>
                        ))}
                    </div>
                    )}
                </div>
            </div>

            {/* MODAL DE FILTROS "Mobile" */}
            {showFilters && (
                <div
                    className="fixed inset-0 z-20 md:hidden flex justify-end"
                    aria-label={"Filtros"}
                    role="dialog"
                    aria-modal="true"
                >
                    <button
                        type="button"
                        aria-label={"Filtros"}
                        onClick={onToggleFilters}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape' || e.key === 'Enter') onToggleFilters();
                        }}
                        className="absolute inset-0 bg-black/50 cursor-default"
                    />
                    <div
                        className="relative w-80 max-w-[88vw] bg-panel-bg h-full overflow-y-auto shadow-2xl animate-in slide-in-from-right duration-300"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                    >
                        {/* Header modal */}
                        <div className="bg-gradient-to-r from-[#1a5276] to-[#2471a3] px-5 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-white">
                                <Filter size={14} className="text-white" />
                                <span className="font-bold text-sm">{"Filtros"}</span>
                            </div>
                            <button
                                type="button"
                                onClick={onToggleFilters}
                                aria-label={"Cerrar"}
                                className="text-white/70 hover:text-white p-1 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-5 space-y-5">
                            {/* CATEGORÍA */}
                            <div>
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                    <Tags size={14} />
                                    {"Categoría"}
                                </span>
                                <MultiCategoryFilter
                                    selectedIds={filters.categorias_ids || []}
                                    onChange={(ids) => onFilterChange({ categorias_ids: ids })}
                                />
                            </div>
                            <AdvancedFilters values={filters} onChange={(u) => onFilterChange(u as Partial<BolsaFiltersProps["filters"]>)} />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

// COMPONENTE: SIDEBAR FILTERS (Escritorio)
export function SidebarFilters({
    filters,
    onFilterChange,
}: Omit<BolsaFiltersProps, "showFilters" | "onToggleFilters" | "onSearch" | "onSearchImmediate" | "onResetFilters" | "onApplyFilters" | "searchInput" | "onSearchInputChange">) {
    return (
        <div className="py-2 px-1">
                            <div className="flex items-center gap-2 mb-6">
                                <Filter size={20} className="text-gray-500" />
                                <span className="font-bold text-sm text-gray-900 tracking-wide uppercase">{"Filtros"}</span>
                            </div>
            <div className="space-y-6">
                <div>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        {"Categoría"}
                    </span>
                    <MultiCategoryFilter
                        selectedIds={filters.categorias_ids || []}
                        onChange={(ids) => onFilterChange({ categorias_ids: ids })}
                    />
                </div>
                <AdvancedFilters values={filters} onChange={(u) => onFilterChange(u as Partial<BolsaFiltersProps["filters"]>)} />
            </div>
        </div>
    );
}
