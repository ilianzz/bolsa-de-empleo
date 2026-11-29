"use client";

import React, { useState, useEffect } from "react";
import { useCarreras, Carrera } from "@/hooks/useCarreras";
import { GraduationCap, Plus, X, ChevronDown, Search, Loader2 } from "lucide-react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";

interface CarrerasSelectorProps {
    value: Array<{ carrera_id: string; carrera_nombre: string; nivel: string }>;
    onChange: (value: Array<{ carrera_id: string; carrera_nombre: string; nivel: string }>) => void;
    error?: string;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    nivel?: string; // Opcional: filtrar carreras por nivel
}

export default function CarrerasSelector({
    value = [],
    onChange,
    error,
    label = "Programas Académicos",
    placeholder = "Selecciona tus programas académicos",
    disabled = false,
    required = false,
    nivel,
}: CarrerasSelectorProps) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCarreraId, setSelectedCarreraId] = useState("");

    // Cargar carreras (opcionalmente filtradas por nivel)
    const { carreras, loading, error: apiError } = useCarreras(nivel || undefined);

    // Filtrar carreras por búsqueda y excluir las ya seleccionadas
    const filteredCarreras = carreras.filter((carrera) => {
        const carreraId = carrera.id || carrera._id;
        const matchesSearch = carrera.nombre.toLowerCase().includes(searchTerm.toLowerCase());

        // Si hay un nivel seleccionado en el componente, filtrar también por eso (doble validación)
        const matchesNivel = !nivel || carrera.nivel.toLowerCase() === nivel.toLowerCase() || 
                           (nivel === "tecnico_profesional" && carrera.nivel === "tecnico") ||
                           (nivel === "tecnologico" && carrera.nivel === "tecnologo");

        const notSelected = !Array.isArray(value) || !value.find((v) => v.carrera_id === carreraId);
        return matchesSearch && notSelected && matchesNivel;
    });

    const handleAddCarrera = (carrera: Carrera) => {
        const carreraId = carrera.id || carrera._id;
        const currentValues = Array.isArray(value) ? value : [];
        
        // Evitar duplicados por ID
        if (carreraId && currentValues.find(v => v.carrera_id === carreraId)) return;

        const newValue = [
            ...currentValues,
            {
                carrera_id: carreraId || null,
                carrera_nombre: carrera.nombre,
                nivel: carrera.nivel || "Otro",
                es_externo: !carreraId
            },
        ];
        onChange(newValue as any);
        setSelectedCarreraId("");
        setSearchTerm("");
        setIsDropdownOpen(false);
    };

    const handleAddManual = () => {
        if (!searchTerm.trim()) return;
        
        const currentValues = Array.isArray(value) ? value : [];
        const newValue = [
            ...currentValues,
            {
                carrera_id: null,
                carrera_nombre: searchTerm.trim(),
                nivel: "Externo / Otro",
                es_externo: true
            },
        ];
        onChange(newValue as any);
        setSearchTerm("");
        setIsDropdownOpen(false);
    };

    const handleRemoveCarrera = (carreraId: string) => {
        const currentValues = Array.isArray(value) ? value : [];
        const newValue = currentValues.filter((c) => c.carrera_id !== carreraId);
        onChange(newValue);
    };

    // Obtener colores según nivel
    const getNivelColor = (nivel: string) => {
        const colors: Record<string, string> = {
            tecnico_profesional: "bg-orange-100 text-orange-700 border-orange-200",
            tecnologico: "bg-blue-100 text-blue-700 border-blue-200",
            profesional: "bg-emerald-100 text-emerald-700 border-emerald-200",
            especialista: "bg-purple-100 text-purple-700 border-purple-200",
        };
        return colors[nivel] || "bg-gray-100 text-gray-700 border-gray-200";
    };

    const getNivelLabel = (nivel: string) => {
        const labels: Record<string, string> = {
            tecnico_profesional: "Técnico Profesional",
            tecnologico: "Tecnológico",
            profesional: "Profesional",
            especialista: "Especialización",
        };
        return labels[nivel] || nivel;
    };

    return (
        <div className="space-y-3 pt-1">
            {/* Carreras seleccionadas */}
            {value.length > 0 && (
                <div className="space-y-2 pb-2 border-b-2 border-dashed border-gray-100">
                    <AnimatePresence mode="popLayout">
                        {value.map((item) => (
                            <m.div
                                key={item.carrera_id || item.carrera_nombre}
                                initial={{ opacity: 0, x: -20, height: 0 }}
                                animate={{ opacity: 1, x: 0, height: "auto" }}
                                exit={{ opacity: 0, x: 20, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="flex items-center gap-3 p-3 bg-white border-2 border-gray-100 rounded-xl group hover:border-blue-200 transition-all shadow-sm"
                            >
                                <div className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider border ${getNivelColor(item.nivel)}`}>
                                    {getNivelLabel(item.nivel)}
                                </div>
                                <span className="flex-1 font-semibold text-gray-800 text-sm leading-tight">{item.carrera_nombre}</span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveCarrera(item.carrera_id)}
                                    className="size-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all sm:opacity-0 group-hover:opacity-100"
                                    disabled={disabled}
                                    title="Quitar programa"
                                >
                                    <X size={14} />
                                </button>
                            </m.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* Botón + para agregar nueva carrera */}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    disabled={disabled || loading}
                    className={`w-full flex items-center justify-between gap-2 px-5 py-4 border-2 border-dashed rounded-2xl font-semibold text-sm transition-all ${
                        isDropdownOpen
                            ? "border-blue-400 bg-white text-blue-700 shadow-lg ring-4 ring-blue-50"
                            : "border-gray-500 bg-gray-50/50 text-gray-500 hover:border-gray-300 hover:bg-white hover:text-gray-700"
                    } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                    {loading ? (
                        <div className="flex items-center gap-2 mx-auto">
                            <Loader2 size={16} className="animate-spin" />
                            <span>Cargando programas...</span>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-3">
                                <Plus size={18} className={value.length > 0 ? "text-blue-500" : "text-gray-400"} />
                                <div className="text-left">
                                    <span className={`block text-sm font-bold ${value.length > 0 ? "text-blue-600" : "text-gray-500"}`}>
                                        {value.length === 0 ? placeholder : "Agregar otro programa académico"}
                                    </span>
                                    {value.length > 0 && (
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            {value.length} {value.length === 1 ? "seleccionado" : "seleccionados"}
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

                {/* Dropdown */}
                <AnimatePresence>
                    {isDropdownOpen && !loading && (
                        <m.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-500 rounded-xl shadow-xl overflow-hidden"
                        >
                            {/* Search input */}
                            <div className="p-3 border-b border-gray-100">
                                <div className="relative">
                                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Buscar programa..."
                                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm focus:border-blue-400 focus:bg-white outline-none transition-all"
                                        autoFocus
                                    />
                                </div>
                            </div>

                            {/* Lista de carreras */}
                            <div className="max-h-60 overflow-y-auto custom-scrollbar">
                                {filteredCarreras.length === 0 ? (
                                    <div className="p-6 text-center">
                                        {searchTerm ? (
                                            <div className="space-y-3">
                                                <p className="text-xs text-gray-400">No encontramos ese programa en la UniPutumayo.</p>
                                                <button
                                                    type="button"
                                                    onClick={handleAddManual}
                                                    className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all text-sm font-bold border border-blue-100 shadow-sm"
                                                >
                                                    <Plus size={16} />
                                                    Agregar "{searchTerm}" como programa externo
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="py-4 text-gray-400">
                                                <Search size={24} className="mx-auto mb-2 opacity-20" />
                                                <p className="text-xs font-medium">Busca o escribe tu programa...</p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="p-2 space-y-1">
                                        {filteredCarreras.map((carrera) => (
                                            <button
                                                type="button"
                                                key={carrera.id || carrera._id}
                                                onClick={() => handleAddCarrera(carrera)}
                                                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-blue-50 transition-all text-left group"
                                            >
                                                <div className={`size-2 rounded-full ${
                                                    carrera.nivel === "profesional" ? "bg-emerald-500" :
                                                    carrera.nivel === "tecnologico" ? "bg-blue-500" :
                                                    carrera.nivel === "tecnico_profesional" ? "bg-orange-500" :
                                                    "bg-purple-500"
                                                }`} />
                                                <div className="flex-1">
                                                    <div className="font-semibold text-gray-800 text-sm group-hover:text-blue-700 transition-colors">
                                                        {carrera.nombre}
                                                    </div>
                                                    <div className={`inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${getNivelColor(carrera.nivel)}`}>
                                                        {getNivelLabel(carrera.nivel)}
                                                    </div>
                                                </div>
                                            </button>
                                        ))}
                                        
                                        {searchTerm.trim() && (
                                            <div className="border-t border-gray-100 mt-2 pt-2 px-1">
                                                <button
                                                    type="button"
                                                    onClick={handleAddManual}
                                                    className="w-full flex items-center gap-2 p-2 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-blue-600 transition-all text-[10px] font-bold uppercase tracking-wider"
                                                >
                                                    <Plus size={14} />
                                                    ¿Es de otra institución? Agregar manual
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Cerrar dropdown */}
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

            {/* Error message */}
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

            {/* Help text */}
            {value.length === 0 && !error && (
                <p className="text-xs text-gray-500 font-medium">
                    Puedes agregar uno o más programas académicos de la UniPutumayo
                </p>
            )}
        </div>
    );
}
