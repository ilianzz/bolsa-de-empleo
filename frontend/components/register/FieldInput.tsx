import { useState } from "react";
import { Eye, EyeOff, Hash, List, Type, Lock, Circle, CheckSquare, Search, ToggleLeft, ToggleRight, Star, TrendingUp, Calendar, Clock, Link, Grid3X3, X } from "lucide-react";

interface FieldInputProps {
    tipo: string;
    nombre: string;
    etiqueta: string;
    valor: any;
    placeholder?: string;
    isReadOnly: boolean;
    hasError: boolean;
    opciones?: string[];
    onChange: (name: string, value: unknown) => void;
    onToggleShowPassword?: (name: string) => void;
    showPassword?: boolean;
    getInputClasses: (hasError: boolean) => string;
    colors: Record<string, any>;
}

export const FieldInput = ({
    tipo,
    nombre,
    etiqueta,
    valor,
    placeholder,
    isReadOnly,
    hasError,
    opciones,
    onChange,
    onToggleShowPassword,
    showPassword,
    getInputClasses,
    colors
}: FieldInputProps) => {
    const handleChange = (value: unknown) => {
        if (!isReadOnly) onChange(nombre, value);
    };

    const [search, setSearch] = useState("");
    const [urlError, setUrlError] = useState("");

    // =======================
    // RADIO (Opción única)
    // =======================
    if (tipo === "radio" && opciones && opciones.length > 0) {
        return (
            <div className="space-y-2">
                {opciones.map((opt, idx) => {
                    const isSelected = valor === opt;
                    return (
                        <label
                            key={idx}
                            className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-all ${isSelected
                                    ? 'border-brand-dark bg-brand-dark/5 shadow-sm'
                                    : 'border-gray-500 hover:border-gray-300 bg-white'
                                } ${isReadOnly ? 'cursor-not-allowed opacity-70' : ''}`}
                        >
                            <div className={`size-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'border-brand-dark' : 'border-gray-300'
                                }`}>
                                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-brand-dark" />}
                            </div>
                            <input
                                type="radio"
                                name={nombre}
                                value={opt}
                                checked={isSelected}
                                onChange={() => handleChange(opt)}
                                disabled={isReadOnly}
                                className="sr-only"
                            />
                            <span className={`text-sm font-medium ${isSelected ? 'text-brand-dark' : 'text-gray-700'}`}>
                                {opt}
                            </span>
                        </label>
                    );
                })}
            </div>
        );
    }

    // =======================
    // CHECKBOX GROUP (Selección múltiple)
    // =======================
    if (tipo === "checkbox_group" && opciones && opciones.length > 0) {
        const currentValues = Array.isArray(valor) ? valor : valor ? valor.split(',') : [];

        const handleCheckboxChange = (opt: string, checked: boolean) => {
            let newValues: string[];
            if (checked) {
                newValues = [...currentValues, opt];
            } else {
                newValues = currentValues.filter((v: string) => v !== opt);
            }
            handleChange(newValues);
        };

        const currentValuesSet = new Set(currentValues);
        return (
            <div className="space-y-2">
                {opciones.map((opt, idx) => {
                    const isChecked = currentValuesSet.has(opt);
                    return (
                        <label
                            key={idx}
                            className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-all ${isChecked
                                    ? 'border-brand-dark bg-brand-dark/5 shadow-sm'
                                    : 'border-gray-500 hover:border-gray-300 bg-white'
                                } ${isReadOnly ? 'cursor-not-allowed opacity-70' : ''}`}
                        >
                            <div className={`size-5 rounded border-2 flex items-center justify-center transition-all ${isChecked ? 'border-brand-dark bg-brand-dark' : 'border-gray-300 bg-white'
                                }`}>
                                {isChecked && <CheckSquare size={14} className="text-white" />}
                            </div>
                            <input
                                type="checkbox"
                                value={opt}
                                checked={isChecked}
                                onChange={(e) => handleCheckboxChange(opt, e.target.checked)}
                                disabled={isReadOnly}
                                className="sr-only"
                            />
                            <span className={`text-sm font-medium ${isChecked ? 'text-brand-dark' : 'text-gray-700'}`}>
                                {opt}
                            </span>
                        </label>
                    );
                })}
            </div>
        );
    }

    // =======================
    // DROPDOWN (Desplegable con búsqueda)
    // =======================
    if (tipo === "dropdown" && opciones && opciones.length > 0) {
        const filteredOptions = opciones.filter(opt =>
            opt.toLowerCase().includes(search.toLowerCase())
        );

        return (
            <div className="relative">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={valor || placeholder || `Selecciona ${etiqueta.toLowerCase()}...`}
                    disabled={isReadOnly}
                    className={getInputClasses(hasError)}
                />
                {valor && !isReadOnly && (
                    <button
                        type="button"
                        onClick={() => handleChange("")}
                        className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                        <X size={16} />
                    </button>
                )}
                {filteredOptions.length > 0 && search && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-500 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                        {filteredOptions.map((opt, idx) => (
                            <button
                                type="button"
                                key={idx}
                                onClick={() => { handleChange(opt); setSearch(opt); }}
                                className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm"
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    // =======================
    // TOGGLE (Sí/No Switch)
    // =======================
    if (tipo === "toggle") {
        const isOn = valor === "true" || valor === "Sí" || valor === "si";

        return (
            <button
                type="button"
                onClick={() => handleChange(!isOn)}
                disabled={isReadOnly}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${isOn ? 'bg-brand-dark' : 'bg-gray-200'
                    } ${isReadOnly ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
            >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform ${isOn ? 'translate-x-7' : 'translate-x-1'
                    }`} />
            </button>
        );
    }

    // =======================
    // RATING (Calificación 1-5 estrellas)
    // =======================
    if (tipo === "rating") {
        const ratingValue = parseInt(valor) || 0;

        return (
            <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        type="button"
                        key={star}
                        onClick={() => handleChange(star)}
                        disabled={isReadOnly}
                        className={`p-1 transition-transform hover:scale-110 ${isReadOnly ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                        <Star
                            size={28}
                            className={`${star <= ratingValue ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                        />
                    </button>
                ))}
            </div>
        );
    }

    // =======================
    // SCALE (Escala lineal 1-10)
    // =======================
    if (tipo === "scale") {
        const scaleValue = parseInt(valor) || 0;

        return (
            <div className="space-y-2">
                <input
                    type="range"
                    min="1"
                    max="10"
                    value={scaleValue}
                    onChange={(e) => handleChange(parseInt(e.target.value))}
                    disabled={isReadOnly}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-dark"
                />
                <div className="flex justify-between text-xs text-gray-500 font-medium">
                    <span>1</span>
                    <span className="text-brand-dark font-bold">{scaleValue}</span>
                    <span>10</span>
                </div>
            </div>
        );
    }

    // =======================
    // DATE RANGE (Rango de fechas)
    // =======================
    if (tipo === "date_range") {
        const rangeValue = typeof valor === 'object' ? valor : { start: '', end: '' };
        const startDate = rangeValue.start || '';
        const endDate = rangeValue.end || '';

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Desde</label>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => handleChange({ start: e.target.value, end: endDate })}
                        disabled={isReadOnly}
                        className={getInputClasses(hasError)}
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Hasta</label>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => handleChange({ start: startDate, end: e.target.value })}
                        disabled={isReadOnly}
                        className={getInputClasses(hasError)}
                    />
                </div>
            </div>
        );
    }

    // =======================
    // TIME (Hora)
    // =======================
    if (tipo === "time") {
        return (
            <input
                type="time"
                value={valor}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={placeholder || `Selecciona hora...`}
                readOnly={isReadOnly}
                disabled={isReadOnly}
                className={getInputClasses(hasError)}
            />
        );
    }

    // =======================
    // URL (URL con validación)
    // =======================
    if (tipo === "url") {

        const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const newValue = e.target.value;
            if (newValue && !/^https?:\/\/.+/i.test(newValue)) {
                setUrlError("URL debe comenzar con http:// o https://");
            } else {
                setUrlError("");
            }
            handleChange(newValue);
        };

        return (
            <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Link size={16} />
                </div>
                <input
                    type="url"
                    value={valor}
                    onChange={handleUrlChange}
                    placeholder={placeholder || "https://ejemplo.com"}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    className={`${getInputClasses(hasError)} pl-10`}
                />
                {urlError && (
                    <p className="mt-1 text-xs text-red-500">{urlError}</p>
                )}
            </div>
        );
    }

    // =======================
    // GRID (Cuadrícula de opciones)
    // =======================
    if (tipo === "grid" && opciones && opciones.length > 0) {
        const gridValue = typeof valor === 'object' ? valor : {};

        return (
            <div className="space-y-2">
                {opciones.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 border border-gray-100 rounded-lg bg-gray-50">
                        <span className="text-sm font-medium text-gray-700 w-1/3">{opt}</span>
                        <input
                            type="text"
                            value={gridValue[opt] || ""}
                            onChange={(e) => handleChange({ ...gridValue, [opt]: e.target.value })}
                            placeholder="Respuesta..."
                            disabled={isReadOnly}
                            className="flex-1 border border-gray-500 rounded px-3 py-1.5 text-sm"
                        />
                    </div>
                ))}
            </div>
        );
    }
    if (tipo === "textarea") {
        return (
            <div className="relative">
                <textarea
                    id={`field-${nombre}`}
                    value={valor}
                    onChange={(e) => {
                        if (nombre === "descripcion") {
                            // Debug logging removed for production
                        }
                        !isReadOnly && onChange(nombre, e.target.value);
                    }}
                    placeholder={placeholder || `Ingresa ${etiqueta.toLowerCase()}...`}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    className={`${getInputClasses(hasError)} resize-none h-32 scrollbar-thin scrollbar-thumb-gray-300`}
                    rows={4}
                />
                {isReadOnly && (
                    <div className="absolute top-3 right-3 text-gray-400">
                        <Lock size={16} />
                    </div>
                )}
                {!isReadOnly && (
                    <div className="absolute bottom-2 right-3 text-xs text-gray-400">
                        {valor.length} caracteres
                    </div>
                )}
            </div>
        );
    }

    if (tipo === "select") {
        const normalizeForMatch = (s: string): string => {
            const stopwords = new Set(["o", "y", "de", "del", "la", "el", "los", "las", "un", "una", "en", "por", "para"]);
            return s.toLowerCase()
                .replace(/[áéíóúüñ]/g, (c) => ({á:"a",é:"e",í:"i",ó:"o",ú:"u",ü:"u",ñ:"n"})[c] || c)
                .split(/[_\s-]+/)
                .filter(Boolean)
                .filter(p => !stopwords.has(p))
                .sort()
                .join("");
        };

        const simpleNormalize = (s: string): string =>
            s.toLowerCase().replace(/[áéíóúüñ]/g, (c) => ({á:"a",é:"e",í:"i",ó:"o",ú:"u",ü:"u",ñ:"n"})[c] || c).replace(/[\s_]+/g, "_");

        const strVal = String(valor || "");
        const lowerVal = strVal.toLowerCase();

        let matchedOption = opciones?.find(opt => opt.toLowerCase() === lowerVal);
        if (!matchedOption && strVal) {
            const normalizedVal = normalizeForMatch(strVal);
            matchedOption = opciones?.find(opt => normalizeForMatch(opt) === normalizedVal);
        }
        if (!matchedOption && strVal) {
            const simpleVal = simpleNormalize(strVal);
            matchedOption = opciones?.find(opt => simpleNormalize(opt) === simpleVal);
        }

        const displayValue = matchedOption || strVal;
        const valueExistsInOptions = !displayValue || (opciones || []).some(opt => opt === displayValue);
        const allOptions = valueExistsInOptions ? (opciones || []) : [displayValue, ...(opciones || [])];

        return (
            <div className="relative">
                <select
                    id={`field-${nombre}`}
                    value={displayValue}
                    onChange={(e) => !isReadOnly && onChange(nombre, e.target.value)}
                    disabled={isReadOnly}
                    className={`${getInputClasses(hasError)} pr-10 appearance-none cursor-pointer`}
                >
                    <option value="">
                        {placeholder || `Selecciona ${etiqueta.toLowerCase()}...`}
                    </option>
                    {allOptions.map((opt, idx) => (
                        <option key={`${opt}-${idx}`} value={opt}>
                            {opt}
                        </option>
                    ))}
                </select>
                <div
                    className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
                    style={{ color: isReadOnly ? colors.gray[500] : colors.primary }}
                >
                    {isReadOnly ? <Lock size={16} /> : <List size={16} />}
                </div>
            </div>
        );
    }

    if (tipo === "password") {
        return (
            <div className="relative">
                <input
                    id={`field-${nombre}`}
                    type={showPassword ? "text" : "password"}
                    value={valor}
                    onChange={(e) => !isReadOnly && onChange(nombre, e.target.value)}
                    placeholder={placeholder || "Contraseña segura..."}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    className={`${getInputClasses(hasError)} pr-12`}
                    autoComplete="new-password"
                />
                {isReadOnly && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                        <Lock size={16} />
                    </div>
                )}
                {!isReadOnly && onToggleShowPassword && (
                    <button
                        type="button"
                        onClick={() => onToggleShowPassword(nombre)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded transition-colors"
                    >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                )}
            </div>
        );
    }
    return (
        <div className="relative">
            <input
                id={`field-${nombre}`}
                type={tipo}
                value={valor}
                onChange={(e) => {
                    if (nombre === "titulo") {
                        // Debug logging removed for production
                    }
                    !isReadOnly && onChange(nombre, e.target.value);
                }}
                placeholder={placeholder || `Ingresa ${etiqueta.toLowerCase()}...`}
                readOnly={isReadOnly}
                disabled={isReadOnly}
                className={`${getInputClasses(hasError)} ${isReadOnly ? 'pr-10' : ''}`}
                autoComplete={tipo === 'email' ? 'email' : undefined}
            />
            {isReadOnly && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Lock size={16} />
                </div>
            )}
        </div>
    );
};
