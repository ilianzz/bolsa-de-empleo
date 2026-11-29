"use client";

// IMPORTACIONES
import { Search, X, RefreshCw, User, Building2, CheckCircle, XCircle } from "lucide-react";
import { FilterSelect, FilterOption, getFilterColor } from "@/components/shared/FilterSelect";

// INTERFAZ
interface SolicitudesFiltersProps {
    filtroRol: "todos" | "egresado" | "empresa";
    filtroEstado: string;
    searchTerm: string;
    totalFiltrados: number;
    totalGeneral: number;
    onFilterRolChange: (rol: "todos" | "egresado" | "empresa") => void;
    onFilterEstadoChange: (estado: string) => void;
    onSearchChange: (term: string) => void;
    onRefresh: () => void;
    onClearAll: () => void;
}

// ESTADOS CON CONFIGURACIÓN
const ROLES: FilterOption[] = [
    { value: "todos",     label: "Todos",         color: getFilterColor("todos") },
    { value: "egresado",  label: "Egresados",     color: getFilterColor("egresado") },
    { value: "empresa",   label: "Empresas",      color: getFilterColor("empresa") },
];

const ESTADOS: FilterOption[] = [
    { value: "todos",     label: "Todos",         color: getFilterColor("todos") },
    { value: "pendiente", label: "Pendientes",    color: getFilterColor("pendiente") },
    { value: "aprobado",  label: "Aprobados",     color: getFilterColor("aprobado") },
    { value: "rechazado", label: "Rechazados",    color: getFilterColor("rechazado") },
];

// COMPONENTE PRINCIPAL
export function SolicitudesFilters({
    filtroRol, filtroEstado, searchTerm,
    totalFiltrados, totalGeneral,
    onFilterRolChange, onFilterEstadoChange, onSearchChange,
    onRefresh, onClearAll,
}: SolicitudesFiltersProps) {
    const hayFiltros = filtroRol !== "todos" || filtroEstado !== "pendiente" || searchTerm;

    return (
        <div className="flex flex-col gap-3 mb-5">
            {/* Búsqueda */}
            <div className="flex items-center gap-2 bg-panel-bg border border-gray-500 rounded-xl px-4 py-2.5 shadow-sm w-full">
                <Search size={16} className="text-gray-400 shrink-0" />
                <input
                    type="text"
                    placeholder="Buscar por nombre, email, documento o rol..."
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="flex-1 text-sm text-gray-700 bg-transparent outline-none placeholder-gray-400"
                    aria-label="Buscar solicitudes"
                />
                {searchTerm && (
                    <button
                        type="button"
                        onClick={() => onSearchChange("")}
                        className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
                        aria-label="Limpiar búsqueda"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {/* Filtros en fila */}
            <div className="flex flex-wrap items-center gap-2">

                <FilterSelect
                    options={ROLES}
                    value={filtroRol}
                    onChange={(val) => onFilterRolChange(val as "todos" | "egresado" | "empresa")}
                    placeholder="Rol"
                    className="min-w-[130px]"
                />

                <FilterSelect
                    options={ESTADOS}
                    value={filtroEstado}
                    onChange={onFilterEstadoChange}
                    placeholder="Estado"
                    className="min-w-[140px]"
                />

                {/* ── Limpiar filtros ── */}
                {hayFiltros && (
                    <button
                        type="button"
                        onClick={onClearAll}
                        className="flex items-center gap-1.5 text-xs text-red-500 border border-red-100 bg-red-50 hover:bg-red-100 rounded-lg px-3 py-2 transition"
                        aria-label="Limpiar todos los filtros"
                    >
                        <X size={12} /> Limpiar
                    </button>
                )}

                {/* ── Actualizar ── */}
                <button
                    type="button"
                    onClick={onRefresh}
                    className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-brand-dark bg-panel-bg border border-gray-200 rounded-lg px-3 py-2 shadow-sm transition ml-auto"
                    aria-label="Actualizar lista"
                >
                    <RefreshCw size={13} /> Actualizar
                </button>

                {/* ── Contador ── */}
                {totalFiltrados !== totalGeneral ? (
                    <span className="text-xs text-gray-500">
                        {totalFiltrados.toLocaleString()} de {totalGeneral.toLocaleString()} registros
                    </span>
                ) : totalGeneral > 0 ? (
                    <span className="text-xs text-gray-400">
                        {totalGeneral.toLocaleString()} solicitud{totalGeneral !== 1 ? "es" : ""}
                    </span>
                ) : null}
            </div>

            {/* ── Badges de filtros activos ── */}
            {(filtroRol !== "todos" || filtroEstado !== "pendiente") && (
                <div className="flex items-center gap-2 flex-wrap">
                    {filtroRol !== "todos" && (
                        <span className="text-[11px] font-medium px-3 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200 flex items-center gap-1.5">
                            {filtroRol === "egresado" ? <User size={10} /> : <Building2 size={10} />}
                            {filtroRol === "egresado" ? "Egresados" : "Empresas"}
                        </span>
                    )}
                    {filtroEstado !== "pendiente" && (
                        <span className="text-[11px] font-medium px-3 py-1 rounded-full border bg-gray-50 text-gray-700 border-gray-200 flex items-center gap-1.5">
                            {filtroEstado === "aprobado" && <CheckCircle size={10} />}
                            {filtroEstado === "rechazado" && <XCircle size={10} />}
                            {ESTADOS.find(e => e.value === filtroEstado)?.label || filtroEstado}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}
