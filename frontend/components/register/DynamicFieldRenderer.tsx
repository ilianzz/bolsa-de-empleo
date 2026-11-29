"use client";

// ==========================================
// IMPORTACIONES
// ==========================================
import { CampoDinamicoItem } from "@/lib/adminApi";
import { memo, useState, useCallback } from "react";
import { FieldLabel } from "./FieldLabel";
import { FieldInput } from "./FieldInput";
import { FileUploader } from "./FileUploader";
import { RepeaterField } from "./RepeaterField";
import { LocationPicker } from "./LocationPicker";
import { SalaryInput } from "./SalaryInput";
import CarrerasSelector from "./CarrerasSelector";
import CategoriasSelector from "./CategoriasSelector";
import {
    Mail, User, CreditCard, Phone, GraduationCap, Briefcase, Building, Globe,
    Target, Lock, FileText, X, Shield, CheckCircle2, AlertTriangle, Upload,
    Calendar, Hash, Type, List, Eye, EyeOff, Banknote
} from "lucide-react";
import Image from "next/image";
import { sileo } from "@/lib/sileo";
import VerificacionCampo from "./VerificacionCampo";

// ==========================================
// INTERFACES Y CONSTANTES
// ==========================================
interface DynamicFieldRendererProps {
    fields: CampoDinamicoItem[];
    values: Record<string, any>;
    onChange: (name: string, value: unknown) => void;
    errors?: Record<string, string>;
    showLabels?: boolean;
    /** Mapa de campos ya verificados: campo_nombre → true */
    verificados?: Record<string, boolean>;
    /** Callback cuando un campo es verificado exitosamente */
    onVerificado?: (campoNombre: string, valor: string) => void;
    /** Nombre del usuario para personalizar el email OTP */
    nombreUsuario?: string;
    /** Validación en tiempo real activada */
    realTimeValidation?: boolean;
    /** Modo compacto para formularios pequeños */
    compact?: boolean;
    /** Modo administrador para el constructor de campos (WYSIWYG) */
    adminMode?: boolean;
    /** Callback para editar un campo en modo admin */
    onEditField?: (field: CampoDinamicoItem) => void;
    /** Forzar modo solo lectura en todos los campos */
    readOnly?: boolean;
}

/**
 * Paleta de colores institucionales de la Universidad del Putumayo.
 */
const COLORS = {
    primary: '#18668F',      // Azul institucional
    secondary: '#F5A51D',    // Naranja
    accent: '#80BF1F',       // Verde
    dark: 'var(--brand-dark)',         // Verde oscuro
    light: '#E8F4F8',        // Azul claro
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    gray: {
        50: '#F9FAFB',
        100: '#F3F4F6',
        200: '#E5E7EB',
        500: '#6B7280',
        700: '#374151',
        900: '#111827'
    }
};

export { COLORS };

const DEFAULT_ERRORS: Record<string, string> = {};
const DEFAULT_VERIFICADOS: Record<string, boolean> = {};
const WARNED_FALLBACK_TYPES = new Set<string>();
const KNOWN_TYPES = new Set([
    "text",
    "textarea",
    "email",
    "tel",
    "phone",
    "date",
    "number",
    "password",
    "select",
    "radio",
    "checkbox_group",
    "dropdown",
    "toggle",
    "rating",
    "scale",
    "file",
    "repeater",
    "checkbox",
    "ubicacion",
    "salario",
    "carreras",
    "categorias",
]);

// ==========================================
// FUNCIONES AUXILIARES DE APOYO
// ==========================================

/**
 * Determina el icono de Lucide apropiado basado en el nombre o tipo de campo.
 */
const getIcon = (nombre: string, tipo?: string) => {
    const n = nombre.toLowerCase();
    const t = tipo?.toLowerCase();
    
    // Iconos específicos por tipo de campo
    if (t === "email" || n.includes("email") || n.includes("correo")) return <Mail className="animate-pulse" size={18} />;
    if (t === "password" || n.includes("password") || n.includes("contraseña")) return <Lock size={18} />;
    if (t === "tel" || t === "phone" || n.includes("celular") || n.includes("telefono")) return <Phone size={18} />;
    if (t === "date" || n.includes("fecha") || n.includes("nacimiento")) return <Calendar size={18} />;
    if (t === "number" || n.includes("numero") || n.includes("edad")) return <Hash size={18} />;
    if (t === "select" || n.includes("select")) return <List size={18} />;
    if (t === "textarea") return <Type size={18} />;
    if (t === "file") return <Upload size={18} />;
    
    // Iconos por categoría de campo (basado en semántica del nombre)
    if (n.includes("nombre") || n.includes("apellido")) return <User size={18} />;
    if (n.includes("documento") || n.includes("cedula") || n.includes("nit")) return <CreditCard size={18} />;
    if (n.includes("titulo") || n.includes("institucion") || n.includes("graduacion") || n.includes("carrera")) return <GraduationCap size={18} />;
    if (n.includes("empresa") || n.includes("razon") || n.includes("organizacion")) return <Building size={18} />;
    if (n.includes("sector") || n.includes("cargo") || n.includes("experien")) return <Briefcase size={18} />;
    if (n.includes("direccion") || n.includes("ubicacion") || n.includes("ciudad")) return <Globe size={18} />;
    
    // Icono para tipo ubicación
    if (t === "ubicacion") return <Globe size={18} />;
    
    // Icono para tipo salario
    if (t === "salario") return <Banknote size={18} />;
    
    return <Target size={18} />;
};

/**
 * Valida un campo individual y retorna un mensaje de error si no es válido.
 */
const validateField = (field: CampoDinamicoItem, value: unknown): string | null => {
    if (!value && field.obligatorio) {
        return `${field.etiqueta} es obligatorio`;
    }
    
    if (!value) return null;
    
    const stringValue = String(value);
    
    switch (field.tipo) {
        case "email":
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(stringValue)) return "Formato de email inválido";
            break;
        case "tel":
        case "phone":
            const phoneClean = stringValue.replace(/[\s\-\(\)\+]/g, '');
            if (!/^\d{7,15}$/.test(phoneClean)) return "El teléfono debe contener solo números (7-15 dígitos)";
            break;
        case "text":
            if (field.nombre.toLowerCase().includes('documento') && stringValue.length < 7) return "Documento debe tener al menos 7 caracteres";
            if (field.nombre.toLowerCase().includes('nombre') && stringValue.length < 2) return "Nombre debe tener al menos 2 caracteres";
            break;
    }
    
    return null;
};

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================
/**
 * Renderizador dinámico de campos que construye formularios complejos basados en
 * una configuración JSON proveniente de la base de datos (Backend).
 */
function DynamicFieldRenderer({
    fields,
    values,
    onChange,
    errors = DEFAULT_ERRORS,
    showLabels = true,
    verificados = DEFAULT_VERIFICADOS,
    onVerificado,
    nombreUsuario,
    realTimeValidation = true,
    compact = false,
    adminMode = false,
    onEditField,
    readOnly = false
}: DynamicFieldRendererProps) {
    // ==========================================
    // ESTADOS
    // ==========================================
    const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
    const [realTimeErrors, setRealTimeErrors] = useState<Record<string, string>>({});

    // ==========================================
    // HANDLERS
    // ==========================================
    /**
     * Maneja el cambio de valor en un campo e integra la validación en tiempo real.
     */
    const handleChange = useCallback((name: string, value: unknown) => {
        if (adminMode) return;
        
        // Field value changed - handler for onChange
        if (name === "titulo") {
            // Console log removed for production
        }
        
        onChange(name, value);
        
        if (realTimeValidation) {
            const field = fields.find(f => f.nombre === name);
            if (field) {
                const error = validateField(field, value);
                setRealTimeErrors(prev => ({
                    ...prev,
                    [name]: error || ""
                }));
            }
        }
    }, [onChange, fields, realTimeValidation, adminMode]);

    /** Alterna la visibilidad de campos tipo contraseña. */
    const togglePasswordVisibility = (fieldName: string) => {
        setShowPasswords(prev => ({
            ...prev,
            [fieldName]: !prev[fieldName]
        }));
    };

    if (fields.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500">
                <Target className="mx-auto mb-4 opacity-50" size={48} />
                <p className="text-sm font-medium">No hay campos configurados</p>
            </div>
        );
    }

    // ==========================================
    // PROCESAMIENTO DE CAMPOS (JSX Generator)
    // ==========================================
    const renderedFields: React.ReactNode[] = [];
    let currentSeccion: string | null = null;

    const sortedFields = [...fields].sort((a, b) => a.orden - b.orden);

    sortedFields.forEach((field) => {
        const fieldSeccion = field.seccion || null;
        const currentError = errors[field.nombre] || realTimeErrors[field.nombre];
        const isVerified = verificados[field.nombre];
        const isRequired = field.obligatorio;
        const isReadOnly = readOnly || field.editable_por_usuario === false;
        const isKnownType = KNOWN_TYPES.has((field.tipo || "").toLowerCase());

        if (!isKnownType && !WARNED_FALLBACK_TYPES.has(field.tipo)) {
            WARNED_FALLBACK_TYPES.add(field.tipo);
            // Console warn removed for production - field will fall back to text input
        }

        /** Genera las clases CSS para el input basándose en su estado. */
        const getInputClasses = (hasError: boolean) => {
            const base = `w-full border-2 rounded-xl px-4 text-sm md:text-base transition-all duration-300 shadow-sm focus:outline-none ${
                compact ? 'py-2.5' : 'py-3'
            }`;
            if (hasError) return `${base} border-red-400 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100 animate-shake`;
            if (isReadOnly) return `${base} border-gray-500 bg-gray-100 text-gray-500 cursor-not-allowed`;
            return `${base} border-gray-500 bg-white hover:border-gray-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-50`;
        };

        // Lógica de separación por Secciones
        if (fieldSeccion && fieldSeccion !== currentSeccion) {
            renderedFields.push(
                <div key={`section-header-${field.nombre}`} className="col-span-12 relative">
                    <div className="flex items-center gap-4 mb-6 mt-8 first:mt-0">
                        <div className="shrink-0 w-2 h-12 rounded-full" style={{ backgroundColor: COLORS.primary }} />
                        <div className="flex-1">
                            <h3 className="text-base font-bold uppercase tracking-wider mb-1" style={{ color: COLORS.primary }}>{fieldSeccion}</h3>
                            <div className="h-0.5 bg-linear-to-r from-current to-transparent opacity-30" style={{ color: COLORS.primary }} />
                        </div>
                    </div>
                </div>
            );
            currentSeccion = fieldSeccion;
        } else if (!fieldSeccion) {
            currentSeccion = null;
        }

        // Configuración de grid dinámica (ancho/alto de campo)
        const gridStyle = {
            gridColumn: `span ${Math.min(field.ancho || 12, 12)} / span ${Math.min(field.ancho || 12, 12)}`,
            gridRow: `span ${field.alto || 1} / span ${field.alto || 1}`
        };

        renderedFields.push(
            <div 
                key={field.id || field.nombre} 
                data-field-name={field.nombre}
                className={`transition-all duration-500 ${compact ? 'space-y-2' : 'space-y-3'}`} 
                style={gridStyle}
            >
                {/* Etiqueta del campo */}
                {showLabels && (
                    <FieldLabel 
                        id={`field-${field.nombre}`}
                        etiqueta={field.etiqueta}
                        isRequired={isRequired}
                        isVerified={isVerified}
                        isReadOnly={isReadOnly}
                        hasError={!!currentError}
                        icon={getIcon(field.nombre, field.tipo)}
                        colors={COLORS}
                        compact={compact}
                    />
                )}

                {/* Input específico según tipo de dato */}
                <div className="relative group">
                    {field.tipo === "file" ? (
                        <FileUploader
                            nombre={field.nombre}
                            valor={String(values[field.nombre] || "")}
                            isReadOnly={isReadOnly}
                            hasError={!!currentError}
                            onChange={handleChange}
                            colors={COLORS}
                            nombreUsuario={nombreUsuario}
                            cloudinaryFolder={field.nombre === "cv_url" ? "cv_egresados" : "convocatorias"}
                        />
                    ) : field.tipo === "repeater" ? (
                        <RepeaterField
                            nombre={field.nombre}
                            etiqueta={field.etiqueta}
                            valor={Array.isArray(values[field.nombre]) ? values[field.nombre] : []}
                            subCampos={field.sub_campos || []}
                            isReadOnly={isReadOnly}
                            onChange={handleChange}
                            getIcon={getIcon}
                            colors={COLORS}
                        />
                    ) : field.tipo === "checkbox" ? (
                        <div
className={`relative flex items-center gap-3 p-4 border-2 border-gray-500 rounded-xl transition-all duration-300 ${
                                 isReadOnly ? 'cursor-not-allowed opacity-70 bg-gray-50' : 'cursor-pointer hover:border-blue-300 hover:shadow-md bg-white group-hover:bg-blue-50 focus:ring-4 focus:ring-blue-50 outline-none'
                            }`}
                            onClick={() => !isReadOnly && handleChange(field.nombre, !values[field.nombre])}
                            onKeyDown={(e) => {
                                if (!isReadOnly && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    handleChange(field.nombre, !values[field.nombre]);
                                }
                            }}
                            role="checkbox"
                            aria-checked={!!values[field.nombre]}
                            tabIndex={isReadOnly ? -1 : 0}
                        >
                            <div className={`relative size-6 rounded-lg border-2 flex items-center justify-center transition-all duration-300 ${
                                values[field.nombre] ? `border-green-500 shadow-lg shadow-green-500/25` : 'border-gray-300 bg-gray-50'
                            }`}
                            style={{ backgroundColor: values[field.nombre] ? COLORS.accent : 'white' }}>
                                {values[field.nombre] && <CheckCircle2 size={14} className="text-white animate-in zoom-in-75" />}
                            </div>
                            <span className="text-sm font-medium text-gray-700 flex-1">{field.placeholder || field.etiqueta}</span>
                        </div>
                    ) : field.tipo === "ubicacion" ? (
                        <LocationPicker
                            nombre={field.nombre}
                            valor={String(values[field.nombre] || "")}
                            placeholder={field.placeholder}
                            isReadOnly={isReadOnly}
                            hasError={!!currentError}
                            onChange={handleChange}
                            getInputClasses={getInputClasses}
                            colors={COLORS}
                        />
                    ) : field.tipo === "salario" ? (
                        <SalaryInput
                            nombre={field.nombre}
                            valor={String(values[field.nombre] || "")}
                            placeholder={field.placeholder}
                            isReadOnly={isReadOnly}
                            hasError={!!currentError}
                            onChange={handleChange}
                            getInputClasses={getInputClasses}
                            colors={COLORS}
                        />
                    ) : field.tipo === "carreras" ? (
                        <CarrerasSelector
                            value={Array.isArray(values[field.nombre]) ? values[field.nombre] : []}
                            onChange={(val) => handleChange(field.nombre, val)}
                            error={currentError}
                            label={field.etiqueta}
                            placeholder={field.placeholder || "Selecciona tus programas académicos"}
                            disabled={isReadOnly}
                            required={field.obligatorio}
                        />
                    ) : field.tipo === "categorias" ? (
                        <CategoriasSelector
                            value={Array.isArray(values[field.nombre]) ? values[field.nombre] : []}
                            onChange={(val) => handleChange(field.nombre, val)}
                            error={currentError}
                            label={field.etiqueta}
                            placeholder={field.placeholder || "Selecciona tus sectores económicos"}
                            disabled={isReadOnly}
                            required={field.obligatorio}
                        />
                    ) : (
                        <FieldInput 
                            tipo={isKnownType ? field.tipo : "text"}
                            nombre={field.nombre}
                            etiqueta={field.etiqueta}
                            valor={String(values[field.nombre] || "")}
                            placeholder={field.placeholder}
                            isReadOnly={isReadOnly}
                            hasError={!!currentError}
                            opciones={field.opciones}
                            onChange={handleChange}
                            onToggleShowPassword={togglePasswordVisibility}
                            showPassword={showPasswords[field.nombre]}
                            getInputClasses={getInputClasses}
                            colors={COLORS}
                        />
                    )}
                </div>

                {!isKnownType && (
                    <p className="text-xs text-amber-600">
                        Tipo de campo no soportado; se muestra como texto para no ocultar el valor.
                    </p>
                )}

                {/* Mensaje de Error */}
                {currentError && (
                    <div className="mt-2 flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg animate-in slide-in-from-left-2 border-l-4 border-l-red-400">
                        <AlertTriangle size={14} className="text-red-500 shrink-0 mt-0.5" />
                        <p className="text-xs font-semibold text-red-700">{currentError}</p>
                    </div>
                )}
            </div>
        );
    });

    // ==========================================
    // RENDERIZADO FINAL
    // ==========================================
    return (
        <div className={`grid grid-cols-1 sm:grid-cols-12 gap-6 ${compact ? 'gap-4' : 'gap-6'}`}>
            {renderedFields}
        </div>
    );
}

export default memo(DynamicFieldRenderer);
