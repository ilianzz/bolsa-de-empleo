"use client";

import { useCallback } from "react";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { TIPOS_DOCUMENTO } from "../constants";
import type { BusquedaEstado, Step1Action } from "./state";

interface Props {
    busquedaTipo: string;
    busquedaNumero: string;
    busquedaEstado: BusquedaEstado;
    dispatch: React.Dispatch<Step1Action>;
    onBuscar: () => void;
}

export default function BusquedaSection({ busquedaTipo, busquedaNumero, busquedaEstado, dispatch, onBuscar }: Props) {

    const handleNumeroChange = useCallback((value: string) => {
        dispatch({ type: "SET_BUSQUEDA_NUMERO", payload: value });
    }, [dispatch]);

    const handleSearch = useCallback(() => {
        onBuscar();
    }, [onBuscar]);

    return (
        <div className="bg-white rounded-2xl border border-gray-500 p-6 space-y-4">
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">{"Verificar tu información"}</h3>
            <p className="text-xs text-gray-500">{"Ingresa tu tipo y número de documento para buscar tus datos."}</p>

            <div className="flex gap-3">
                <select
                    value={busquedaTipo}
                    onChange={(e) => dispatch({ type: "SET_BUSQUEDA_TIPO", payload: e.target.value })}
                    className="w-40 px-3 py-2.5 bg-gray-50 border border-gray-500 rounded-xl text-sm font-medium outline-none"
                >
                    {Object.entries(TIPOS_DOCUMENTO).map(([key, val]) => (
                        <option key={key} value={key}>{val.label}</option>
                    ))}
                </select>

                <input
                    type="text"
                    value={busquedaNumero}
                    onChange={(e) => handleNumeroChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            onBuscar();
                        }
                    }}
                    placeholder={"Número de documento"}
                    className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-500 rounded-xl text-sm outline-none focus:border-blue-300 transition-colors"
                />

                <button
                    type="button"
                    onClick={() => onBuscar()}
                    disabled={busquedaEstado === "buscando" || !busquedaNumero.trim()}
                    className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                    {busquedaEstado === "buscando" ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                    {"Buscar"}
                </button>
            </div>

            {busquedaEstado === "error" && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                    <AlertCircle size={16} />
                    <span>{"Error al buscar. Intenta nuevamente."}</span>
                </div>
            )}
        </div>
    );
}
