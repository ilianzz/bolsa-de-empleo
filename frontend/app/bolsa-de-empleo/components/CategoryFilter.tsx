"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check, X } from "lucide-react";
import { useCategorias } from "@/hooks/useCategorias";

interface MultiCategoryFilterProps {
    selectedIds: string[];
    onChange: (ids: string[]) => void;
    className?: string;
}

export default function MultiCategoryFilter({ selectedIds, onChange, className }: MultiCategoryFilterProps) {
    const { categorias, loading } = useCategorias();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const selectedIdsSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const toggle = (id: string) => {
        const next = selectedIds.includes(id)
            ? selectedIds.filter(x => x !== id)
            : [...selectedIds, id];
        onChange(next);
    };

    const aplicar = () => {
        setOpen(false);
    };

    const limpiar = () => {
        onChange([]);
        setOpen(false);
    };

    if (loading) {
        return <div className="h-10 bg-gray-200 rounded-xl animate-pulse" />;
    }

    if (!Array.isArray(categorias) || categorias.length === 0) return null;

    return (
        <div ref={ref} className={`relative ${className || ""}`}>
            <button type="button" onClick={() => setOpen(!open)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-sm text-gray-700 hover:border-gray-400 transition-colors"
            >
                <span className="w-3 h-3 bg-gray-500 shrink-0" />
                <span className="flex-1 text-left">
                    {selectedIds.length === 0 
                        ? "Todas las categorías"
                        : `${selectedIds.length} categoría${selectedIds.length !== 1 ? "s" : ""}`
                    }
                </span>
                <ChevronDown size={16} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div className="absolute z-50 mt-1 w-full rounded-xl border border-gray-200 bg-white shadow-lg py-2 max-h-72 overflow-y-auto">
                    {(Array.isArray(categorias) ? categorias : []).map(cat => {
                        const isSelected = selectedIdsSet.has(cat.id);
                        return (
                            <label key={cat.id}
                                className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors"
                            >
                                <input type="checkbox" checked={isSelected} onChange={() => toggle(cat.id)}
                                    className="cursor-pointer rounded border-gray-300 text-primary-blue focus:ring-primary-blue"
                                />
                                <span className="flex-1">{cat.nombre}</span>
                                {isSelected && <Check size={14} className="text-primary-blue shrink-0" />}
                            </label>
                        );
                    })}
                    <div className="flex gap-2 px-3 pt-2 border-t border-gray-100 mt-1">
                        <button type="button" onClick={aplicar}
                            className="cursor-pointer flex-1 px-3 py-1.5 text-xs font-medium bg-primary-blue text-white rounded-lg hover:bg-primary-blue/90"
                        >Aplicar</button>
                        <button type="button" onClick={limpiar}
                            className="cursor-pointer px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-lg"
                        >Limpiar</button>
                    </div>
                </div>
            )}
        </div>
    );
}
