"use client";

import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { MapPin, X } from "lucide-react";
import { getAllColombiaLocations, ColombiaLocation } from "@/lib/colombia-locations";

interface UbicacionAutocompleteProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

export function UbicacionAutocomplete({ value, onChange, placeholder }: UbicacionAutocompleteProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
    const inputRef = useRef<HTMLInputElement>(null);

    const allLocations = useMemo(() => getAllColombiaLocations(), []);

    const filteredResults = useMemo(() => {
        if (!searchQuery.trim() || searchQuery.length < 2) {
            return allLocations
                .filter(loc => loc.city !== "" && loc.state === "Putumayo")
                .slice(0, 8);
        }
        const query = searchQuery.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return allLocations
            .filter(loc => {
                const searchable = `${loc.city} ${loc.state} ${loc.country}`
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "");
                return searchable.includes(query);
            })
            .slice(0, 10);
    }, [searchQuery, allLocations]);

    const openDropdown = () => {
        if (inputRef.current) {
            const rect = inputRef.current.getBoundingClientRect();
            setDropdownStyle({
                position: 'fixed',
                top: `${rect.bottom + 4}px`,
                left: `${rect.left}px`,
                width: `${rect.width}px`,
            });
        }
        setIsOpen(true);
    };

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
                const dropdown = document.getElementById("ubicacion-dropdown");
                if (dropdown && !dropdown.contains(e.target as Node)) {
                    setIsOpen(false);
                }
                if (!dropdown) setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const handleScroll = () => openDropdown();
        window.addEventListener("scroll", handleScroll, true);
        return () => window.removeEventListener("scroll", handleScroll, true);
    }, [isOpen]);

    const handleSelect = useCallback((loc: ColombiaLocation) => {
        onChange(loc.city);
        setSearchQuery("");
        setIsOpen(false);
        setSelectedIndex(-1);
    }, [onChange]);

    const handleClear = () => {
        onChange("");
        setSearchQuery("");
        inputRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex(prev => Math.min(prev + 1, filteredResults.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex(prev => Math.max(prev - 1, -1));
        } else if (e.key === "Enter" && selectedIndex >= 0 && filteredResults[selectedIndex]) {
            e.preventDefault();
            handleSelect(filteredResults[selectedIndex]);
        } else if (e.key === "Escape") {
            setIsOpen(false);
        }
    };

    return (
        <>
            <input
                ref={inputRef}
                type="text"
                value={value || searchQuery}
                onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value !== value) onChange("");
                    openDropdown();
                    setSelectedIndex(-1);
                }}
                onFocus={openDropdown}
                onKeyDown={handleKeyDown}
                placeholder={placeholder || "Ciudad o ubicación"}
                className="w-full bg-transparent text-gray-900 placeholder-gray-500 focus:outline-none text-[15px]"
                autoComplete="off"
            />
            {value && (
                <button
                    type="button"
                    onClick={handleClear}
                    className="text-gray-400 hover:text-red-500 transition-colors p-0.5 rounded hover:bg-gray-100 ml-1 shrink-0"
                >
                    <X size={14} />
                </button>
            )}
            {isOpen && (
                <div
                    id="ubicacion-dropdown"
                    style={dropdownStyle}
                    className="z-[100] bg-panel-bg rounded-xl shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in duration-150 max-h-72"
                >
                    {filteredResults.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                            <MapPin size={24} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-sm text-gray-500">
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
                                    key={`${result.city}-${result.state}-${index}`}
                                    onClick={() => handleSelect(result)}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    className={`w-full px-4 py-2.5 text-left flex items-start gap-3 transition-colors ${
                                        index === selectedIndex ? "bg-blue-50" : ""
                                    } hover:bg-blue-50`}
                                >
                                    <MapPin size={16} className="mt-0.5 shrink-0 text-gray-400" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-gray-900 truncate">{result.displayLabel}</p>
                                        <p className="text-xs text-gray-500 truncate">{result.displaySublabel}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
