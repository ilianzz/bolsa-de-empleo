"use client";

import { Search, X, RefreshCw, UserCheck } from "lucide-react";

interface RegistradoFiltersProps {
    q: string;
    active: string;
    total: number;
    dispatch: (action: unknown) => void;
    onRefresh: () => void;
}

export function RegistradoFilters({ q, active, total, dispatch, onRefresh }: RegistradoFiltersProps) {
    const hayFiltros = !!(q || active);

    return (
        <div className="flex flex-col gap-3 mb-5">
            <div className="flex items-center gap-2 bg-panel-bg border border-gray-500 rounded-xl px-4 py-2.5 shadow-sm w-full">
                <Search size={16} className="text-gray-400 shrink-0" />
                <input
                    type="text"
                    placeholder="Buscar por nombre, apellido, documento o correo…"
                    value={q}
                    onChange={(e) => dispatch({ type: "SET_REG_Q", payload: e.target.value })}
                    className="flex-1 text-sm text-gray-700 bg-transparent outline-none placeholder-gray-400"
                />
                {q && (
                    <button type="button" onClick={() => dispatch({ type: "SET_REG_Q", payload: "" })} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors" aria-label="Limpiar búsqueda">
                        <X size={14} />
                    </button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 bg-panel-bg border border-gray-500 rounded-lg px-3 py-2 shadow-sm">
                    <UserCheck size={13} className="text-gray-400" />
                    <select
                        value={active}
                        onChange={(e) => dispatch({ type: "SET_REG_ACTIVE", payload: e.target.value })}
                        className="text-sm text-gray-700 bg-transparent outline-none"
                    >
                        <option value="">Estado de cuenta</option>
                        <option value="true">Activos</option>
                        <option value="false">Inactivos</option>
                    </select>
                </div>

                {hayFiltros && (
                    <button onClick={() => dispatch({ type: "RESET_REG_FILTERS" })}
                        type="button"
                        className="flex items-center gap-1.5 text-xs text-red-500 border border-red-100 bg-red-50 hover:bg-red-100 rounded-lg px-3 py-2 transition">
                        <X size={12} /> Limpiar
                    </button>
                )}

                <button type="button" onClick={onRefresh} className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-brand-dark bg-panel-bg border border-gray-500 rounded-lg px-3 py-2 shadow-sm transition ml-auto">
                    <RefreshCw size={13} /> Actualizar
                </button>
                
                {total > 0 && (
                    <span className="text-sm text-gray-400">{total.toLocaleString()} registrado{total !== 1 ? "s" : ""}</span>
                )}
            </div>
        </div>
    );
}
