"use client";

import React, { useState, useEffect } from "react";
import { categoriaApi, CategoriaItem } from "@/lib/adminApi";
import { Building2, Plus, X, ChevronDown, Search, Loader2 } from "lucide-react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";

const MAX_SECTORES = 3;

interface CategoriasSelectorProps {
    value: Array<{ categoria_id: string; categoria_nombre: string }>;
    onChange: (value: Array<{ categoria_id: string; categoria_nombre: string }>) => void;
    error?: string;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
}

export default function CategoriasSelector({
    value = [],
    onChange,
    error,
    label = "Sectores Económicos",
    placeholder = "Selecciona tus sectores económicos",
    disabled = false,
    required = false,
}: CategoriasSelectorProps) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        categoriaApi.listarPublicas()
            .then((d) => setCategorias(Array.isArray(d) ? d : []))
            .catch(() => setCategorias([]))
            .finally(() => setLoading(false));
    }, []);

    const filteredCategorias = (Array.isArray(categorias) ? categorias : []).filter((cat) => {
        const matchesSearch = cat.nombre.toLowerCase().includes(searchTerm.toLowerCase());
        const notSelected = !Array.isArray(value) || !value.find((v) => v.categoria_id === cat.id);
        return matchesSearch && notSelected;
    });

    const handleAddCategoria = (cat: CategoriaItem) => {
        if (value.length >= MAX_SECTORES) return;
        const currentValues = Array.isArray(value) ? value : [];
        if (currentValues.find(v => v.categoria_id === cat.id)) return;
        onChange([...currentValues, { categoria_id: cat.id, categoria_nombre: cat.nombre }]);
        setSearchTerm("");
        setIsDropdownOpen(false);
    };

    const handleRemoveCategoria = (categoriaId: string) => {
        const currentValues = Array.isArray(value) ? value : [];
        onChange(currentValues.filter((c) => c.categoria_id !== categoriaId));
    };

    return (
        <div className="space-y-3 pt-1">
            {value.length > 0 && (
                <div className="space-y-2 pb-2 border-b-2 border-dashed border-gray-100">
                    <AnimatePresence mode="popLayout">
                        {value.map((item) => (
                            <m.div
                                key={item.categoria_id}
                                initial={{ opacity: 0, x: -20, height: 0 }}
                                animate={{ opacity: 1, x: 0, height: "auto" }}
                                exit={{ opacity: 0, x: 20, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="flex items-center gap-3 p-3 bg-white border-2 border-gray-100 rounded-xl group hover:border-blue-200 transition-all shadow-sm"
                            >
                                <div className="p-1.5 bg-blue-50 rounded-lg">
                                    <Building2 size={14} className="text-blue-600" />
                                </div>
                                <span className="flex-1 font-semibold text-gray-800 text-sm leading-tight">{item.categoria_nombre}</span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveCategoria(item.categoria_id)}
                                    className="size-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all sm:opacity-0 group-hover:opacity-100"
                                    disabled={disabled}
                                    title="Quitar sector"
                                >
                                    <X size={14} />
                                </button>
                            </m.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    disabled={disabled || loading || value.length >= MAX_SECTORES}
                    className={`w-full flex items-center justify-between gap-2 px-5 py-4 border-2 border-dashed rounded-2xl font-semibold text-sm transition-all ${
                        isDropdownOpen
                            ? "border-blue-400 bg-white text-blue-700 shadow-lg ring-4 ring-blue-50"
                            : "border-gray-500 bg-gray-50/50 text-gray-500 hover:border-gray-300 hover:bg-white hover:text-gray-700"
                    } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                    {loading ? (
                        <div className="flex items-center gap-2 mx-auto">
                            <Loader2 size={16} className="animate-spin" />
                            <span>Cargando sectores...</span>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-3">
                                <Plus size={18} className={value.length > 0 ? "text-blue-500" : "text-gray-400"} />
                                <div className="text-left">
                                    <span className={`block text-sm font-bold ${value.length > 0 ? "text-blue-600" : "text-gray-500"}`}>
                                        {value.length === 0 ? placeholder : "Agregar otro sector económico"}
                                    </span>
                                    {value.length > 0 && (
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            {value.length}/{MAX_SECTORES} seleccionados
                                        </span>
                                    )}
                                </div>
                            </div>
                            <ChevronDown
                                size={18}
                                className={`text-gray-400 transition-transform duration-300 ${isDropdownOpen ? "rotate-180" : ""}`}
                            />
                        </>
                    )}
                </button>

                {value.length >= MAX_SECTORES && !loading && (
                    <p className="text-xs text-amber-600 font-medium mt-1">
                        Has alcanzado el límite máximo de {MAX_SECTORES} sectores económicos.
                    </p>
                )}

                <AnimatePresence>
                    {isDropdownOpen && !loading && (
                        <m.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-500 rounded-xl shadow-xl overflow-hidden"
                        >
                            <div className="p-3 border-b border-gray-100">
                                <div className="relative">
                                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Buscar sector..."
                                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm focus:border-blue-400 focus:bg-white outline-none transition-all"
                                        autoFocus
                                    />
                                </div>
                            </div>

                            <div className="max-h-60 overflow-y-auto custom-scrollbar">
                                {filteredCategorias.length === 0 ? (
                                    <div className="p-6 text-center">
                                        <Search size={24} className="mx-auto mb-2 opacity-20 text-gray-300" />
                                        <p className="text-xs font-medium text-gray-400">
                                            {searchTerm ? "No se encontraron sectores con ese término." : "Busca un sector económico..."}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-2 space-y-1">
                                        {filteredCategorias.map((cat) => (
                                            <button
                                                type="button"
                                                key={cat.id}
                                                onClick={() => handleAddCategoria(cat)}
                                                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-blue-50 transition-all text-left group"
                                                disabled={value.length >= MAX_SECTORES}
                                            >
                                                <div className="p-1.5 bg-gray-100 rounded-lg">
                                                    <Building2 size={14} className="text-gray-500" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="font-semibold text-gray-800 text-sm group-hover:text-blue-700 transition-colors">
                                                        {cat.nombre}
                                                    </div>
                                                    {cat.descripcion && (
                                                        <div className="text-[10px] text-gray-400 line-clamp-1 mt-0.5">
                                                            {cat.descripcion}
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="p-2 border-t border-gray-100 bg-gray-50">
                                <button
                                    type="button"
                                    onClick={() => setIsDropdownOpen(false)}
                                    className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100"
                                >
                                    Cerrar
                                </button>
                            </div>
                        </m.div>
                    )}
                </AnimatePresence>
            </div>

            {error && (
                <m.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs font-medium text-red-600 flex items-center gap-1"
                >
                    <X size={12} />
                    {error}
                </m.p>
            )}

            {value.length === 0 && !error && (
                <p className="text-xs text-gray-500 font-medium">
                    Selecciona hasta {MAX_SECTORES} sectores económicos en los que tu empresa participa.
                </p>
            )}
        </div>
    );
}
