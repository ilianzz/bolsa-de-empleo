"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Filter, ChevronDown, Check } from "lucide-react";

const COLOR_MAP: Record<string, string> = {
    todos: "bg-gray-500",
    todas: "bg-gray-500",
    activo: "bg-green-500",
    activos: "bg-green-500",
    inactivo: "bg-red-500",
    inactivos: "bg-red-500",
    pendiente: "bg-amber-500",
    pendientes: "bg-amber-500",
    aprobado: "bg-emerald-500",
    aprobados: "bg-emerald-500",
    aprobada: "bg-emerald-500",
    aprobadas: "bg-emerald-500",
    rechazado: "bg-red-600",
    rechazados: "bg-red-600",
    rechazada: "bg-red-600",
    rechazadas: "bg-red-600",
    completado: "bg-blue-500",
    completados: "bg-blue-500",
    cancelado: "bg-gray-400",
    cancelados: "bg-gray-400",
    cancelada: "bg-gray-400",
    canceladas: "bg-gray-400",
    finalizado: "bg-purple-500",
    finalizados: "bg-purple-500",
    presencial: "bg-blue-600",
    remoto: "bg-green-500",
    hibrido: "bg-orange-400",
    híbrido: "bg-orange-400",
    "tiempo completo": "bg-indigo-500",
    "medio tiempo": "bg-cyan-500",
    "por obra": "bg-amber-500",
    practicas: "bg-pink-500",
    prácticas: "bg-pink-500",
    freelance: "bg-violet-500",
    "sin experiencia": "bg-teal-400",
    junior: "bg-blue-400",
    semi_senior: "bg-orange-500",
    "semi-senior": "bg-orange-500",
    senior: "bg-red-500",
    cerrada: "bg-blue-500",
    cerradas: "bg-blue-500",
    pausada: "bg-amber-500",
    pausadas: "bg-amber-500",
    suspendida: "bg-amber-500",
    suspendidas: "bg-amber-500",
    expirado: "bg-gray-400",
    expirados: "bg-gray-400",
    aceptado: "bg-emerald-500",
    aceptados: "bg-emerald-500",
    postulado: "bg-amber-500",
    postulados: "bg-amber-500",
    considerados: "bg-green-500",
    considerado: "bg-green-500",
    ofertado: "bg-amber-500",
    ofertados: "bg-amber-500",
    contrato_aceptado: "bg-emerald-500",
    contrato_pendiente: "bg-amber-500",
    contrato_rechazado: "bg-red-500",
    contratado: "bg-green-500",
    no_contratado: "bg-orange-500",
};

export function getFilterColor(key: string): string {
    const normalized = key.toLowerCase().trim();
    return COLOR_MAP[normalized] ?? "bg-gray-500";
}

export interface FilterOption {
    value: string;
    label: string;
    count?: number;
    color: string;
}

interface FilterSelectProps {
    options: FilterOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    label?: string;
    showIcon?: boolean;
}

export function FilterSelect({
    options,
    value,
    onChange,
    placeholder = "Seleccionar",
    className = "",
    label,
    showIcon = true,
}: FilterSelectProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const portalRef = useRef<HTMLDivElement>(null);
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            const target = e.target as Node;
            const isOutsideContainer = ref.current && !ref.current.contains(target);
            const isOutsidePortal = portalRef.current && !portalRef.current.contains(target);
            if (isOutsideContainer && isOutsidePortal) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (open && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom - 8;
            const spaceAbove = rect.top - 8;
            const prefersBelow = spaceBelow >= spaceAbove;
            const available = prefersBelow ? Math.min(spaceBelow, 320) : Math.min(spaceAbove, 320);
            const style: React.CSSProperties = {
                position: "fixed",
                left: rect.left,
                width: rect.width,
                zIndex: 9999,
                maxHeight: available,
            };
            if (prefersBelow) {
                style.top = rect.bottom + 4;
            } else {
                style.bottom = window.innerHeight - rect.top + 4;
            }
            setDropdownStyle(style);
        }
    }, [open]);

    const selected = options.find((o) => o.value === value);

    return (
        <div ref={ref} className={className}>
            {label && (
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
            )}
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-sm text-gray-700 hover:border-gray-400 transition-colors"
            >
                {showIcon && <Filter className="size-4 text-gray-400 shrink-0" />}
                {selected ? (
                    <span className="flex items-center gap-2 flex-1 text-left">
                        <span className={`size-3 rounded-full shrink-0 ${selected.color}`} />
                        <span>{selected.label}</span>
                    </span>
                ) : (
                    <span className="flex-1 text-left text-gray-400">{placeholder}</span>
                )}
                <ChevronDown className={`size-4 text-gray-400 transition-transform shrink-0 ${open ? "rotate-180" : ""}`} />
            </button>

            {open && typeof document !== "undefined" && createPortal(
                <div ref={portalRef} style={dropdownStyle} className="rounded-xl border border-gray-200 bg-white shadow-lg py-1 overflow-y-auto">
                    {options.map((option) => {
                        const isSelected = option.value === value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                    onChange(option.value);
                                    setOpen(false);
                                }}
                                className={`flex items-center gap-2 w-full px-3 py-2 text-sm transition-colors ${
                                    isSelected
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-gray-700 hover:bg-gray-50"
                                }`}
                            >
                                <span className={`size-3 rounded-full shrink-0 ${option.color}`} />
                                <span className="flex-1 text-left">{option.label}</span>
                                {option.count !== undefined && (
                                    <span className="text-xs text-gray-400 font-medium">{option.count}</span>
                                )}
                                {isSelected && <Check className="size-4 text-blue-600 shrink-0" />}
                            </button>
                        );
                    })}
                </div>,
                document.body
            )}
        </div>
    );
}
