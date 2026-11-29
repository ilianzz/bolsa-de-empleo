"use client";

import { useState, useEffect, useRef } from "react";
import { Banknote, X, Lock } from "lucide-react";

interface SalaryInputProps {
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
 * Formatea solo los dígitos con puntos de miles automáticamente.
 * El usuario escribe dígitos y esto se formatea en tiempo real.
 * Ejemplo: 1000000 → "1.000.000"
 */
const formatNumberWithDots = (rawDigits: string): string => {
    if (!rawDigits) return "";
    // Agregar puntos cada 3 dígitos desde la derecha
    return rawDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

/**
 * Parsea un string formateado a número.
 * Ejemplo: "1.000.000" → 1000000
 */
const parseToNumber = (value: string): number => {
    if (!value) return 0;
    const clean = value.replace(/\./g, "");
    const num = parseInt(clean, 10);
    return isNaN(num) ? 0 : num;
};

/**
 * Componente de entrada de salario con formato automático de pesos colombianos.
 * 
 * FLUJO DE USUARIO:
 * - Usuario escribe: 1 → se muestra "1"
 * - Usuario escribe: 1000 → se muestra "1.000" (punto automático)
 * - Usuario escribe: 1000000 → se muestra "1.000.000" (puntos automáticos)
 * 
 * El usuario NUNCA necesita escribir el punto manualmente.
 */
export const SalaryInput = ({
    nombre,
    valor,
    placeholder,
    isReadOnly,
    hasError,
    onChange,
    getInputClasses,
    colors
}: SalaryInputProps) => {
    const [displayValue, setDisplayValue] = useState(() => {
        if (!valor) return "";
        const num = parseToNumber(valor);
        if (num > 0) {
            const raw = valor.replace(/\./g, "");
            return formatNumberWithDots(raw);
        }
        return "";
    });
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const prevValorRef = useRef(valor);

    // Adjust displayValue inline when valor prop changes externally
    if (valor !== prevValorRef.current) {
        prevValorRef.current = valor;
        if (!valor) {
            setDisplayValue("");
        } else {
            const num = parseToNumber(valor);
            if (num > 0) {
                const raw = valor.replace(/\./g, "");
                setDisplayValue(formatNumberWithDots(raw));
            } else {
                setDisplayValue("");
            }
        }
    }

    /**
     * Maneja el cambio con formateo AUTOMÁTICO de puntos.
     * El usuario solo escribe dígitos, los puntos se insertan solos.
     */
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        // Extraer solo dígitos (eliminar puntos existentes y otros caracteres)
        const raw = e.target.value.replace(/\D/g, "");

        if (!raw) {
            setDisplayValue("");
            onChange(nombre, "");
            return;
        }

        // Limitar a 15 dígitos (hasta 999 billones)
        if (raw.length > 15) return;

        // Formatear con puntos automáticamente
        const formatted = formatNumberWithDots(raw);
        setDisplayValue(formatted);
        
        // Guardar valor formateado
        onChange(nombre, formatted);
    };

    /**
     * Limpia el campo
     */
    const handleClear = () => {
        setDisplayValue("");
        onChange(nombre, "");
        inputRef.current?.focus();
    };

    const numericValue = parseToNumber(displayValue);
    const hasValue = numericValue > 0;

    if (isReadOnly) {
        return (
            <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none font-bold text-lg">
                    $
                </div>
                <input
                    type="text"
                    value={valor}
                    readOnly
                    className={`${getInputClasses(hasError)} pl-10 pr-10 cursor-not-allowed`}
                    placeholder={placeholder || "Salario en pesos..."}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Lock size={16} />
                </div>
            </div>
        );
    }

    return (
        <div className="relative">
            {/* Símbolo de peso fijo */}
            <div 
                className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none font-bold text-lg transition-colors"
                style={{ 
                    color: hasValue ? '#059669' : '#9CA3AF'
                }}
            >
                $
            </div>

            {/* Input con formateo automático */}
            <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                value={displayValue}
                onChange={handleChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder={placeholder || "0"}
                className={`${getInputClasses(hasError)} pl-10 pr-10 font-mono text-lg font-semibold`}
                autoComplete="off"
            />

            {/* Botón limpiar o icono */}
            {hasValue ? (
                <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors p-0.5 rounded hover:bg-gray-100"
                    title="Limpiar"
                >
                    <X size={14} />
                </button>
            ) : (
                <div 
                    className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
                    style={{ color: isFocused ? colors.primary : '#9CA3AF' }}
                >
                    <Banknote size={16} />
                </div>
            )}

            {/* Indicador de formato */}
            {hasValue && (
                <div className="absolute -bottom-5 left-0 flex items-center gap-1">
                    <span className="text-[10px] text-gray-400">
                        Pesos colombianos (COP)
                    </span>
                </div>
            )}
        </div>
    );
};
