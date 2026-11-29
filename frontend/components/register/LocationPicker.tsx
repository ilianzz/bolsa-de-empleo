"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { MapPin, Search, X } from "lucide-react";
import { getAllColombiaLocations, ColombiaLocation } from "@/lib/colombia-locations";

interface LocationPickerProps {
    nombre: string;
    valor: string;
    placeholder?: string;
    isReadOnly: boolean;
    hasError: boolean;
    onChange: (name: string, value: string) => void;
    getInputClasses: (hasError: boolean) => string;
    colors: Record<string, any>;
}

/**
 * Parsea un valor guardado previamente en formato "Ciudad, Estado, País"
 */
const parseLocationValue = (value: string) => {
    if (!value) return { country: "", state: "", city: "" };
    const parts = value.split(",").map(p => p.trim());
    return {
        country: parts[2] || "",
        state: parts[1] || "",
        city: parts[0] || ""
    };
};

/**
 * Componente profesional de búsqueda de ubicación con autocompletado.
 * El usuario escribe y encuentra ciudades, departamentos o países directamente.
 * Similar a como funciona Google Maps o formularios modernos.
 */
export const LocationPicker = ({
    nombre,
    valor,
    placeholder,
    isReadOnly,
    hasError,
    onChange,
    getInputClasses,
    colors
}: LocationPickerProps) => {
    const locationData = useMemo(() => parseLocationValue(valor), [valor]);
    const [searchQuery, setSearchQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const resultsRef = useRef<HTMLDivElement>(null);

    // Pre-cargar datos estáticos de Colombia
    const allLocations = useMemo(() => getAllColombiaLocations(), []);

    // Filtrar resultados basado en la búsqueda
    const filteredResults = useMemo(() => {
        if (!searchQuery.trim() || searchQuery.length < 2) {
            // Mostrar más populares cuando está vacío
            return allLocations.filter(loc => 
                loc.city !== "" && loc.state === "Putumayo"
            ).slice(0, 8);
        }

        const query = searchQuery.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        
        return allLocations.filter(loc => {
            const searchableText = `${loc.city} ${loc.state} ${loc.country}`
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
            
            return searchableText.includes(query);
        }).slice(0, 10); // Máximo 10 resultados
    }, [searchQuery, allLocations]);

    // Cerrar al hacer clic fuera
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = useCallback((location: ColombiaLocation) => {
        const value = location.city 
            ? `${location.city}, ${location.state}, ${location.country}`
            : location.state 
                ? `${location.state}, ${location.country}`
                : location.country;
        
        onChange(nombre, value);
        setSearchQuery("");
        setIsOpen(false);
        setSelectedIndex(-1);
    }, [nombre, onChange]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => Math.min(prev + 1, filteredResults.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => Math.max(prev - 1, -1));
        } else if (e.key === 'Enter' && selectedIndex >= 0 && filteredResults[selectedIndex]) {
            e.preventDefault();
            handleSelect(filteredResults[selectedIndex]);
        } else if (e.key === 'Escape') {
            setIsOpen(false);
        }
    }, [filteredResults, selectedIndex, handleSelect]);

    const handleClear = () => {
        onChange(nombre, "");
        setSearchQuery("");
        inputRef.current?.focus();
    };

    if (isReadOnly) {
        return (
            <div className="relative">
                <input
                    type="text"
                    value={valor}
                    readOnly
                    className={`${getInputClasses(hasError)} pr-10 cursor-not-allowed`}
                    placeholder={placeholder || "Selecciona ubicación..."}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <MapPin size={16} />
                </div>
            </div>
        );
    }

    const hasValue = !!valor;
    const isFocused = isOpen;

    return (
        <div ref={containerRef} className="relative">
            {/* Input de búsqueda */}
            <div className="relative">
                <div 
                    className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
                    style={{ color: isFocused ? colors.primary : '#9CA3AF' }}
                >
                    <Search size={16} />
                </div>
                
                <input
                    ref={inputRef}
                    type="text"
                    value={hasValue ? valor : searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsOpen(true);
                        setSelectedIndex(-1);
                    }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder || "Busca tu ciudad o departamento..."}
                    className={`${getInputClasses(hasError)} pl-10 pr-10`}
                    autoComplete="off"
                />

                {hasValue && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors p-0.5 rounded hover:bg-gray-100"
                        title="Limpiar selección"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {/* Lista de resultados */}
            {isOpen && (
                <div 
                    ref={resultsRef}
                    className="absolute z-50 w-full mt-2 bg-white rounded-xl shadow-2xl border border-gray-500 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 max-h-72"
                >
                    {filteredResults.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                            <Search size={24} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-sm text-gray-500 font-medium">
                                {searchQuery.length < 2 
                                    ? "Escribe al menos 2 caracteres..." 
                                    : "No se encontraron resultados"}
                            </p>
                        </div>
                    ) : (
                        <div className="py-1">
                            {filteredResults.map((result, index) => (
                                <button
                                    type="button"
                                    key={`${result.displayLabel}-${index}`}
                                    onClick={() => handleSelect(result)}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors ${
                                        index === selectedIndex 
                                            ? 'bg-blue-50' 
                                            : index % 2 === 0 
                                                ? 'bg-white' 
                                                : 'bg-gray-50/50'
                                    } hover:bg-blue-50`}
                                >
                                    <div className="mt-0.5 shrink-0">
                                        <MapPin 
                                            size={16} 
                                            className={result.city ? 'text-blue-600' : 'text-gray-500'} 
                                        />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">
                                            {result.displayLabel}
                                        </p>
                                        <p className="text-xs text-gray-500 truncate">
                                            {result.displaySublabel}
                                        </p>
                                    </div>
                                    {index === selectedIndex && (
                                        <kbd className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                                            ↵
                                        </kbd>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
