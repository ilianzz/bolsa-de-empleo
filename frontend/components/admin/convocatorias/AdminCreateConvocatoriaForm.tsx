"use client";

import { useCallback, useState, useMemo } from "react";
import { ArrowLeft, Loader2, ArrowRight, Check, Eye, X } from "lucide-react";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import { EmpresaAdminItem } from "@/lib/adminApi";
import { convocatoriaAdminApi } from "@/lib/admin/convocatorias";
import { OfertaDetalle } from "@/app/bolsa-de-empleo/components/OfertaDetalle";
import type { Convocatoria } from "@/lib/types";

import DynamicFieldsStep from "@/components/empresa/convocatorias/DynamicFieldsStep";
import StepIndicator from "@/components/register/StepIndicator";
import FlyerSection from "@/components/empresa/convocatorias/FlyerSection";

import { useStepNavigation } from "@/hooks/useStepNavigation";
import { useDynamicFieldsLoader } from "@/hooks/useDynamicFieldsLoader";
import { campoDinamicoApi } from "@/lib/admin/campos-dinamicos";
import { ConvocatoriaValidator } from "@/lib/convocatoria.validators";

interface AdminCreateConvocatoriaFormProps {
    empresa: EmpresaAdminItem;
    onBack: () => void;
    onCreated?: () => void;
}

const IMAGE_FIELD_NAMES = new Set(["imagen_convocatoria"]);

function normalizeModalidad(value: string): string {
    const modalidadMap: Record<string, string> = {
        "presencial": "presencial", "remoto": "remoto", "hibrido": "hibrido",
        "Presencial": "presencial", "Remoto": "remoto", "Híbrido": "hibrido",
        "PRESENCIAL": "presencial", "REMOTO": "remoto", "HIBRIDO": "hibrido",
    };
    const trimmed = value.trim();
    if (modalidadMap[trimmed]) return modalidadMap[trimmed];
    return trimmed.toLowerCase().replace(/á/g, "a").replace(/é/g, "e").replace(/í/g, "i").replace(/ó/g, "o").replace(/ú/g, "u");
}

function normalizeTipoContrato(value: string): string {
    const tipoContratoMap: Record<string, string> = {
        "termino_fijo": "termino_fijo", "termino_indefinido": "termino_indefinido",
        "obra_labor": "obra_labor", "prestacion_servicios": "prestacion_servicios",
        "practicas": "practicas",
        "Término Fijo": "termino_fijo", "Término Indefinido": "termino_indefinido",
        "Obra Labor": "obra_labor", "Prestación de Servicios": "prestacion_servicios",
        "Practicante": "practicas",
    };
    const trimmed = value.trim();
    if (tipoContratoMap[trimmed]) return tipoContratoMap[trimmed];
    const normalized = trimmed.toLowerCase()
        .replace(/á/g, "a").replace(/é/g, "e").replace(/í/g, "i").replace(/ó/g, "o").replace(/ú/g, "u")
        .replace(/\s+/g, "_").replace(/[^\w_]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
    const correcciones: Record<string, string> = {
        "obra_o_labor": "obra_labor",
        "prestacion_de_servicios": "prestacion_servicios",
    };
    return correcciones[normalized] || normalized;
}

export function AdminCreateConvocatoriaForm({ empresa, onBack, onCreated }: AdminCreateConvocatoriaFormProps) {
    const dynamicFieldsState = useDynamicFieldsLoader("convocatoria",
        () => campoDinamicoApi.obtenerConfiguracion("convocatoria") as Promise<any>
    );
    const [dynamicValues, setDynamicValues] = useState<Record<string, unknown>>({});
    const [saving, setSaving] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    const [flyer, setFlyer] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [previewLoadError, setPreviewLoadError] = useState(false);

    const camposFiltrados = useMemo(
        () => dynamicFieldsState.campos.filter((c) => !IMAGE_FIELD_NAMES.has(c.nombre)),
        [dynamicFieldsState.campos]
    );

    const stepNavigation = useStepNavigation({
        totalSteps: dynamicFieldsState.pasos.length,
        onValidateStep: () => validateCurrentStep(),
    });

    const validateCurrentStep = useCallback((): boolean => {
        const camposDelPaso = camposFiltrados.filter((c) => c.paso === stepNavigation.currentStep);
        const errors: Record<string, string> = {};
        const camposObligatorios: string[] = [];
        let primerCampoIncompleto: string | null = null;
        let isValid = true;

        camposDelPaso.forEach((campo) => {
            const error = ConvocatoriaValidator.validateDynamicField(campo, dynamicValues[campo.nombre]);
            if (error) {
                errors[campo.nombre] = error;
                isValid = false;
                if (campo.obligatorio && (!dynamicValues[campo.nombre] || dynamicValues[campo.nombre] === "")) {
                    camposObligatorios.push(campo.etiqueta || campo.nombre);
                    if (!primerCampoIncompleto) primerCampoIncompleto = campo.nombre;
                }
            }
        });

        if (!isValid && camposObligatorios.length > 0) {
            sileo.error({
                title: "Campos obligatorios incompletos",
                description: `Faltan completar los siguientes campos:\n${camposObligatorios.join("\n")}`
            });
            if (primerCampoIncompleto) {
                setTimeout(() => {
                    const elemento = document.querySelector(`[data-field-name="${primerCampoIncompleto}"]`);
                    if (elemento) {
                        elemento.scrollIntoView({ behavior: "smooth", block: "center" });
                        const input = elemento.querySelector("input, textarea, select");
                        if (input instanceof HTMLElement) input.focus();
                    }
                }, 100);
            }
        }
        return isValid;
    }, [camposFiltrados, stepNavigation.currentStep, dynamicValues]);

    const previewConv = useMemo((): Convocatoria => ({
        id: "preview",
        titulo: (dynamicValues["titulo"] as string) || "Título de la convocatoria",
        descripcion: (dynamicValues["descripcion"] as string) || "Descripción de la convocatoria",
        requisitos: (dynamicValues["requisitos"] as string) || undefined,
        funciones: (dynamicValues["funciones"] as string) || undefined,
        salario_min: dynamicValues["salario_min"] ? Number(String(dynamicValues["salario_min"]).replace(/\./g, '')) : undefined,
        salario_max: dynamicValues["salario_max"] ? Number(String(dynamicValues["salario_max"]).replace(/\./g, '')) : undefined,
        salario_visible: true,
        modalidad: normalizeModalidad(dynamicValues["modalidad"] as string || "presencial"),
        tipo_contrato: normalizeTipoContrato(dynamicValues["tipo_contrato"] as string || "termino_fijo"),
        ubicacion: (dynamicValues["ubicacion"] as string) || (dynamicValues["ciudad"] as string) || "Ubicación no especificada",
        ciudad: (dynamicValues["ciudad"] as string) || "",
        vacantes: dynamicValues["vacantes"] ? parseInt(String(dynamicValues["vacantes"]), 10) : 1,
        fecha_cierre: (dynamicValues["fecha_cierre"] as string) || undefined,
        estado: "borrador",
        empresa_id: "preview",
        empresa_nombre: empresa.razon_social,
        empresa_logo: undefined,
        categorias_nombres: [],
        categorias_ids: [],
        flyer_path: preview || (dynamicValues["imagen_convocatoria"] as string) || undefined,
        created_at: new Date().toISOString(),
    }), [dynamicValues, preview, empresa.razon_social]);

    const handleFileChange = (file: File | null) => {
        if (file) {
            setPreviewLoadError(false);
            const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/svg+xml"];
            if (!validTypes.includes(file.type)) {
                sileo.error({ description: "Solo se permiten archivos WebP, JPG, PNG, GIF o SVG" });
                return;
            }
            if (file.size > 3 * 1024 * 1024) {
                sileo.error({ description: "El archivo no debe superar los 3MB" });
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFlyer(file);
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const removeFlyer = () => {
        setFlyer(null);
        setPreview(null);
        setPreviewLoadError(false);
    };

    const handleSave = useCallback(async () => {
        if (!validateCurrentStep()) return;
        setSaving(true);
        try {
            const tituloRaw = String(dynamicValues["titulo"] || "").trim();
            const descripcionRaw = String(dynamicValues["descripcion"] || "").trim();

            if (!tituloRaw) {
                sileo.error({ title: "Título requerido", description: "El campo 'Título de la Posición' está vacío." });
                setSaving(false);
                return;
            }
            if (tituloRaw.length < 5) {
                sileo.error({ title: "Título muy corto", description: "El título debe tener al menos 5 caracteres." });
                setSaving(false);
                return;
            }
            if (!descripcionRaw) {
                sileo.error({ title: "Descripción requerida", description: "El campo 'Descripción' está vacío." });
                setSaving(false);
                return;
            }

            const fechaCierreRaw = dynamicValues["fecha_cierre"] as string | undefined;
            if (fechaCierreRaw) {
                const fechaError = ConvocatoriaValidator.validateFechaCierre(fechaCierreRaw);
                if (fechaError) {
                    sileo.error({ title: "Fecha de cierre inválida", description: fechaError });
                    setSaving(false);
                    return;
                }
            }

            const camposRequeridos = Object.keys(dynamicValues).filter(
                (k) => camposFiltrados.some((c) => c.nombre === k) && dynamicValues[k] !== undefined && dynamicValues[k] !== ""
            );

            const modalidadRaw = dynamicValues["modalidad"] as string || "presencial";
            const tipoContratoRaw = dynamicValues["tipo_contrato"] as string || "termino_fijo";

            const toOptionalString = (value: unknown): string | undefined => {
                if (value === null || value === undefined) return undefined;
                const s = String(value).trim();
                return s.length > 0 ? s : undefined;
            };

            const ubicacionValue = toOptionalString(dynamicValues["ubicacion"])
                ?? toOptionalString(dynamicValues["ciudad"])
                ?? "";

            const payload = {
                titulo: tituloRaw,
                descripcion: descripcionRaw,
                requisitos: toOptionalString(dynamicValues["requisitos"]),
                funciones: toOptionalString(dynamicValues["funciones"]),
                salario_min: toOptionalString(String(dynamicValues["salario_min"] ?? '').replace(/\./g, '')),
                salario_max: toOptionalString(String(dynamicValues["salario_max"] ?? '').replace(/\./g, '')),
                salario_visible: true,
                modalidad: normalizeModalidad(modalidadRaw),
                tipo_contrato: normalizeTipoContrato(tipoContratoRaw),
                ubicacion: ubicacionValue,
                vacantes: dynamicValues["vacantes"] ? parseInt(String(dynamicValues["vacantes"]), 10) : 1,
                fecha_cierre: toOptionalString(dynamicValues["fecha_cierre"]) ?? null,
                categorias_ids: [],
                campos_requeridos: camposRequeridos,
            };

            const res = await convocatoriaAdminApi.crear(empresa.id, payload);

            if (flyer) {
                await convocatoriaAdminApi.uploadFlyer(res.id, flyer);
            }

            window.dispatchEvent(new CustomEvent('badges-update'));

            sileo.success({
                title: "¡Convocatoria creada!",
                description: "La convocatoria ha sido creada como pendiente para la empresa seleccionada. Usa la acción 'aprobar' para publicarla."
            });
            onCreated?.();
        } catch (error) {
            const mensaje = extractErrorMessage(error);
            sileo.error({ title: "Error al crear convocatoria", description: mensaje });
        } finally {
            setSaving(false);
        }
    }, [dynamicValues, camposFiltrados, validateCurrentStep, flyer, empresa.id, onBack, onCreated]);

    if (dynamicFieldsState.loading) {
        return (
            <div className="flex flex-col justify-center items-center py-32 space-y-4">
                <Loader2 size={48} className="animate-spin text-blue-600" />
                <p className="text-gray-600">Preparando el formulario...</p>
            </div>
        );
    }

    if (dynamicFieldsState.error) {
        return (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-700">{dynamicFieldsState.error}</p>
            </div>
        );
    }

    return (
        <div>
            <div className="mb-6">
                <button type="button" onClick={onBack}
                    className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium transition">
                    <ArrowLeft size={18} /> Volver a selección de empresa
                </button>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                <p className="text-sm text-blue-800 font-medium">
                    Creando convocatoria para: <span className="font-bold">{empresa.razon_social}</span> (NIT: {empresa.nit})
                </p>
            </div>

            <StepIndicator currentStep={stepNavigation.currentStep} totalSteps={stepNavigation.totalSteps} />

            <div className="bg-panel-bg rounded-xl p-6 border border-gray-200 mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    {dynamicFieldsState.pasos[stepNavigation.currentStep - 1]?.titulo}
                </h2>
                {dynamicFieldsState.pasos[stepNavigation.currentStep - 1]?.descripcion && (
                    <p className="text-gray-600">
                        {dynamicFieldsState.pasos[stepNavigation.currentStep - 1].descripcion}
                    </p>
                )}
            </div>

            <DynamicFieldsStep
                campos={camposFiltrados}
                currentStep={stepNavigation.currentStep}
                dynamicValues={dynamicValues}
                onValueChange={(name, value) => setDynamicValues((prev) => ({ ...prev, [name]: value }))}
                errors={{}}
                touched={{}}
            />

            {stepNavigation.isLastStep && (
                <div className="mt-6">
                    <FlyerSection
                        preview={preview}
                        flyer={flyer}
                        isDragging={isDragging}
                        errors={{}}
                        previewLoadError={previewLoadError}
                        handleFileInputChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            handleFileChange(file);
                        }}
                        handleDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        handleDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
                        handleDrop={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                            const file = e.dataTransfer.files?.[0] || null;
                            handleFileChange(file);
                        }}
                        removeFlyer={removeFlyer}
                        handlePreviewError={() => setPreviewLoadError(true)}
                    />
                </div>
            )}

            <div className="space-y-4 mt-6">
                {stepNavigation.isLastStep && (
                    <button type="button" onClick={() => setShowPreview(true)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200 transition font-semibold border border-purple-300">
                        <Eye size={16} /> Ver Preview
                    </button>
                )}
                <div className="flex justify-between gap-4">
                    <button type="button" onClick={() => stepNavigation.prevStep()}
                        disabled={stepNavigation.isFirstStep}
                        className="px-6 py-3 rounded-xl bg-gray-300 text-gray-900 font-semibold hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition">
                        Atrás
                    </button>
                    {stepNavigation.isLastStep ? (
                        <button type="button" onClick={handleSave} disabled={saving}
                            className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 transition font-semibold">
                            {saving ? <Loader2 size={20} className="animate-spin" /> : <Check size={20} />}
                            {saving ? "Creando..." : "Crear y publicar"}
                        </button>
                    ) : (
                        <button type="button" onClick={() => { if (validateCurrentStep()) stepNavigation.nextStep(); }}
                            className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-semibold">
                            Siguiente <ArrowRight size={20} />
                        </button>
                    )}
                </div>
            </div>

            {showPreview && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="relative w-full max-w-4xl h-[85vh] bg-white rounded-2xl overflow-hidden flex flex-col shadow-2xl">
                        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-panel-bg rounded-t-2xl">
                            <h2 className="text-lg font-bold text-gray-900">Vista Previa</h2>
                            <button type="button" onClick={() => setShowPreview(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-500">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <OfertaDetalle conv={previewConv} loading={false} inModal onClose={() => setShowPreview(false)} readOnly />
                        </div>
                        <div className="shrink-0 bg-blue-50 border-t border-blue-100 px-6 py-3 rounded-b-2xl">
                            <p className="text-xs text-blue-700 font-medium">
                                Esta es una vista previa. La convocatoria aparecerá así en la Bolsa de Empleo.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
