"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Search, Clock, TrendingUp, X, Loader2 } from "lucide-react";
import { publicApi } from "@/lib/publicApi";

// Constantes para manejo de búsquedas recientes en localStorage
const RECENT_KEY = "bolsa_recent_searches:v1";
const MAX_RECENT = 6;

// PROPS DEL COMPONENTE
interface SearchAutocompleteProps {
    value: string;
    onChange: (value: string) => void;
    onSearchImmediate: (term: string) => void;
    placeholder?: string;
}

// FUNCIONES AUXILIARES
function highlightMatch(text: string, query: string) {
    if (!query.trim()) return text;
    const words = query.split(/\s+/).filter(w => w.length > 1);
    if (words.length === 0) return text;
    let result = text;
    for (const word of words) {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const parts = result.split(new RegExp(`(${escaped})`, 'gi'));
        if (parts.length > 1) {
            result = parts.map(p =>
                p.toLowerCase() === word.toLowerCase()
                    ? `<mark class="bg-yellow-200 text-gray-900 rounded px-0.5">${p}</mark>`
                    : p
            ).join('');
        }
    }
    return result;
}

// COMPONENTE PRINCIPAL
export function SearchAutocomplete({ value, onChange, onSearchImmediate, placeholder = "Cargo, palabra clave..." }: SearchAutocompleteProps) {
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
    const [searching, setSearching] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    // Convertir a Set para búsqueda O(1)
    const recentSet = useMemo(() => new Set(recentSearches), [recentSearches]);

    // Cargar búsquedas recientes desde localStorage al montar el componente
    useEffect(() => {
        try {
            const stored = localStorage.getItem(RECENT_KEY);
            if (stored) setRecentSearches(JSON.parse(stored));
        } catch { /* ignore */ }
    }, []);

    // Función para guardar una búsqueda reciente en localStorage
    const saveRecent = useCallback((term: string) => {
        if (!term.trim()) return;
        setRecentSearches(prev => {
            const updated = [term, ...prev.filter(s => s !== term)].slice(0, MAX_RECENT);
            return updated;
        });
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(RECENT_KEY, JSON.stringify(recentSearches));
        } catch { /* ignore */ }
    }, [recentSearches]);

    // Función para obtener sugerencias de búsqueda desde la API
    const fetchSuggestions = useCallback(async (query: string) => {
        if (query.length < 2) { setSuggestions([]); return; }
        setSearching(true);
        try {
            const data = await publicApi.getConvocatorias(1, 5, { busqueda: query });
            const titles = data.items
                .map((i: any) => i.titulo)
                .filter((t: string | undefined): t is string => !!t);
            setSuggestions(titles);
        } catch { setSuggestions([]); }
        finally { setSearching(false); }
    }, []);

    // Función para abrir el dropdown de sugerencias y posicionarlo correctamente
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

    // Manejo de clics fuera del componente para cerrar el dropdown
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        onChange(val);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => { fetchSuggestions(val); }, 200);
        setSelectedIndex(-1);
    };
    
    // Manejo de selección de una sugerencia o búsqueda reciente
    const handleSelect = (term: string) => {
        onChange(term);
        saveRecent(term);
        setIsOpen(false);
        onSearchImmediate(term);
    };

    // Efecto para cerrar el dropdown al hacer clic fuera del componente
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
                const dd = document.getElementById("search-autocomplete-dd");
                if (dd && !dd.contains(e.target as Node)) setIsOpen(false);
                if (!dd) setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Efecto para cerrar el dropdown al hacer scroll
    useEffect(() => {
        if (!isOpen) return;
        const handleScroll = () => openDropdown();
        window.addEventListener("scroll", handleScroll, true);
        return () => window.removeEventListener("scroll", handleScroll, true);
    }, [isOpen]);

    // Manejo de navegación por teclado en el dropdown
    const handleKeyDown = (e: React.KeyboardEvent) => {
        const items = getItems();
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex(prev => Math.min(prev + 1, items.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex(prev => Math.max(prev - 1, -1));
        } else if (e.key === "Enter" && selectedIndex >= 0 && items[selectedIndex]) {
            e.preventDefault();
            handleSelect(items[selectedIndex]);
        } else if (e.key === "Escape") {
            setIsOpen(false);
        }
    };

    // Función para determinar qué items mostrar en el dropdown (sugerencias o recientes)
    const getItems = (): string[] => {
        if (value.length >= 2 && suggestions.length > 0) return suggestions;
        if (value.length < 2 && recentSearches.length > 0 && !value) return recentSearches;
        return [];
    };
    
    // Memoización de los items para evitar cálculos innecesarios
    const items = getItems();
    const showDropdown = isOpen && items.length > 0;

    // Función para limpiar la búsqueda actual y cerrar el dropdown
    const handleClear = () => {
        onChange("");
        setSuggestions([]);
        setIsOpen(false);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        inputRef.current?.focus();
    };

    // Renderizado del componente
    return (
        <>
            <div className="flex items-center flex-1 min-w-0">
                <input
                    ref={inputRef}
                    id="buscar-cargo"
                    type="text"
                    placeholder={placeholder}
                    className="flex-1 min-w-0 bg-panel-bg text-gray-900 placeholder-gray-500 focus:outline-none text-[15px]"
                    value={value}
                    onChange={handleChange}
                    onFocus={() => { openDropdown(); }}
                    onKeyDown={handleKeyDown}
                    autoComplete="off"
                    aria-label="Cargo o palabra clave"
                />
                {value && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="text-gray-400 hover:text-red-500 transition-colors p-0.5 rounded hover:bg-gray-100 ml-1 shrink-0"
                        aria-label="Limpiar búsqueda"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>
            {showDropdown && (
                <div
                    id="search-autocomplete-dd"
                    style={dropdownStyle}
                    className="z-[100] bg-panel-bg rounded-xl shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in duration-150"
                >
                    <div className="py-1">
                        {!value && recentSearches.length > 0 && (
                            <div className="px-4 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100">
                                <Clock size={12} /> Recientes
                            </div>
                        )}
                        {value.length >= 2 && suggestions.length > 0 && (
                            <div className="px-4 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                                Sugerencias {searching && <Loader2 size={10} className="inline animate-spin ml-1" />}
                            </div>
                        )}
                        {items.map((item, index) => (
                            <button
                                type="button"
                                key={item}
                                onClick={() => handleSelect(item)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`w-full px-4 py-2.5 text-left flex items-center gap-3 transition-colors ${
                                    index === selectedIndex ? 'bg-blue-50' : ''
                                } hover:bg-blue-50`}
                            >
                                {!value && recentSet.has(item) ? (
                                    <Clock size={14} className="shrink-0 text-gray-400" />
                                ) : (
                                    <Search size={14} className="shrink-0 text-gray-400" />
                                )}
                                <span className="text-sm text-gray-700" dangerouslySetInnerHTML={{ __html: highlightMatch(item, value) }} />
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
