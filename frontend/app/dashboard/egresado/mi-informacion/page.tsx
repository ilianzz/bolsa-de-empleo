"use client";

import { useEffect, useReducer, useCallback, useMemo, useState } from "react";
import { egresadoApi, EgresadoPerfil, EgresadoPerfilUpdate } from "@/lib/egresadoApi";
import { campoDinamicoPublicApi, CampoDinamicoItem, PasoConfigItem, SeccionConfigItem } from "@/lib/adminApi";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
import ProfilePhotoUploader from "@/components/egresado/ProfilePhotoUploader";
import { Loader2, CheckCircle2, ArrowRight, ArrowLeft, Layout, User, FileText, Send, Pencil, X } from "lucide-react";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";
import StepIndicator from "@/components/register/StepIndicator";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { ICONOS_DISPONIBLES } from "@/app/dashboard/admin/campos-dinamicos/constants";

type State = {
    perfil: EgresadoPerfil | null;
    loading: boolean;
    saving: boolean;
    camposDinamicos: CampoDinamicoItem[];
    pasosConfig: PasoConfigItem[];
    seccionesConfig: SeccionConfigItem[];
    currentStep: number;
    dynamicValues: Record<string, unknown>;
    originalValues: Record<string, unknown>;
    errors: Record<string, string>;
    showSummary: boolean;
};

type Action =
    | { type: "INITIAL_LOAD"; payload: { perfil: EgresadoPerfil, campos: CampoDinamicoItem[], pasos: PasoConfigItem[], secciones: SeccionConfigItem[], dynamicValues: Record<string, unknown>, originalValues: Record<string, unknown> } }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_SAVING"; payload: boolean }
    | { type: "SET_CURRENT_STEP"; payload: number }
    | { type: "UPDATE_DYNAMIC_VALUE"; payload: { name: string; value: unknown } }
    | { type: "SET_ERRORS"; payload: Record<string, string> }
    | { type: "SET_PERFIL"; payload: EgresadoPerfil }
    | { type: "TOGGLE_SUMMARY"; payload: boolean }
    | { type: "RESET_CHANGES" };

const ROOT_FIELDS_SET = new Set(['nombre', 'apellido', 'tipo_documento', 'numero_documento', 'email', 'celular']);

const initialState: State = {
    perfil: null,
    loading: true,
    saving: false,
    camposDinamicos: [],
    pasosConfig: [],
    seccionesConfig: [],
    currentStep: 1,
    dynamicValues: {},
    originalValues: {},
    errors: {},
    showSummary: false,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "INITIAL_LOAD":
            return {
                ...state,
                perfil: action.payload.perfil,
                camposDinamicos: action.payload.campos,
                pasosConfig: action.payload.pasos,
                seccionesConfig: action.payload.secciones,
                dynamicValues: action.payload.dynamicValues,
                originalValues: action.payload.originalValues,
                currentStep: action.payload.pasos.length > 0 ? action.payload.pasos[0].paso : 1,
                loading: false,
            };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_SAVING": return { ...state, saving: action.payload };
        case "SET_CURRENT_STEP": return { ...state, currentStep: action.payload, showSummary: false };
        case "UPDATE_DYNAMIC_VALUE":
            return {
                ...state,
                dynamicValues: { ...state.dynamicValues, [action.payload.name]: action.payload.value },
                errors: { ...state.errors, [action.payload.name]: "" }
            };
        case "SET_ERRORS": return { ...state, errors: action.payload };
        case "SET_PERFIL": return { ...state, perfil: action.payload };
        case "TOGGLE_SUMMARY": return { ...state, showSummary: action.payload };
        case "RESET_CHANGES": return { ...state, originalValues: { ...state.dynamicValues } };
        default: return state;
    }
}

export default function MiInformacionPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const { perfil, loading, saving, camposDinamicos, pasosConfig, currentStep, dynamicValues, originalValues, errors, showSummary } = state;

    const hasChanges = useMemo(() => {
        const keys = new Set([...Object.keys(dynamicValues), ...Object.keys(originalValues)]);
        for (const key of keys) {
            if (dynamicValues[key] !== originalValues[key]) return true;
        }
        return false;
    }, [dynamicValues, originalValues]);

    const loadData = useCallback(async () => {
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            const [data, camposData, pasosData, seccionesData] = await Promise.all([
                egresadoApi.obtenerPerfil(),
                campoDinamicoPublicApi.listar("graduate"),
                campoDinamicoPublicApi.listarPasos("graduate"),
                campoDinamicoPublicApi.listarSecciones("graduate")
            ]);

            const nombresSeccionesActivas = new Set(
                seccionesData.filter((s) => s.is_active).map((s) => s.titulo)
            );

            const camposActivos = camposData
                .filter(c => c.is_active)
                .map(c => ({
                    ...c,
                    seccion: (c.seccion && nombresSeccionesActivas.has(c.seccion)) ? c.seccion : undefined
                }))
                .sort((a, b) => a.orden - b.orden);

            const pasosConstruidos = pasosData
                .sort((a, b) => a.paso - b.paso)
                .map(pd => ({
                    id: pd.id,
                    paso: pd.paso,
                    tipo_formulario: pd.tipo_formulario,
                    titulo: pd.titulo,
                    descripcion: pd.descripcion,
                    icono: pd.icono
                }))
                .filter(p => camposActivos.some(c => c.paso === p.paso));

            let finalCampos = camposActivos;
            let pasosFinales = pasosConstruidos;
            if (pasosFinales.length === 0 && finalCampos.length > 0) {
                pasosFinales = [{
                    id: "default-graduate-step",
                    paso: 1,
                    tipo_formulario: "graduate",
                    titulo: "Información",
                    descripcion: "Completa tu información personal y profesional.",
                    icono: "Layout",
                }];
                finalCampos = finalCampos.map((c) => ({ ...c, paso: 1 }));
            }

            // 1. Inicializar como objeto vacío (MAPA PLANO)
            const dynamicVals: Record<string, unknown> = {};
            const datosExtra = ((data as unknown as Record<string, unknown>).datos_extra || (data as unknown as Record<string, unknown>).campos_dinamicos || {}) as Record<string, unknown>;
            
            const systemMapping: Record<string, string> = {
                'nombres': 'nombre', 'apellidos': 'apellido', 'tipoDocumento': 'tipo_documento',
                'numeroDocumento': 'numero_documento', 'doc_identidad': 'numero_documento',
                'correo': 'email', 'email': 'email', 'celular': 'celular', 'telefono': 'celular',
            };

            // 2. Poblar ÚNICAMENTE con los valores de los campos activos
            camposActivos.forEach(c => {
                const backendKey = systemMapping[c.nombre] || c.nombre;
                
                if (ROOT_FIELDS_SET.has(backendKey)) {
                    const sysVal = (data as unknown as Record<string, unknown>)[backendKey];
                    if (sysVal !== undefined && sysVal !== null) dynamicVals[c.nombre] = sysVal;
                } else {
                    const dynVal = datosExtra[c.nombre];
                    if (dynVal !== undefined && dynVal !== null) {
                        dynamicVals[c.nombre] = dynVal;
                    }
                }
            });

            dispatch({
                type: "INITIAL_LOAD",
                payload: { perfil: data, campos: finalCampos, pasos: pasosFinales, secciones: seccionesData, dynamicValues: dynamicVals, originalValues: { ...dynamicVals } }
            });

            setIsEditing(false);

            // Inicializar preview de foto si existe
            if (data.foto_perfil) {
                setPhotoPreview(data.foto_perfil);
            }
            } catch {
                sileo.error({ description: "Error al cargar la información del perfil." });
        } finally {
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Handler para subir foto de perfil
    const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validar tipo de archivo
        if (!file.type.startsWith("image/")) {
            sileo.error({ description: "Solo se permiten archivos de imagen" });
            return;
        }

        // Validar tamaño (5MB max)
        if (file.size > 5 * 1024 * 1024) {
            sileo.error({ description: "La imagen no puede superar los 5MB" });
            return;
        }

        try {
            setUploadingPhoto(true);

            // Subir foto al backend y obtener la URL
            const response = await egresadoApi.subirFoto(file);

            // Actualizar preview con la URL del backend
            if (response.ruta) {
                setPhotoPreview(response.ruta);
            } else {
                // Fallback: crear preview local
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPhotoPreview(reader.result as string);
                };
                reader.readAsDataURL(file);
            }

            sileo.success({ description: "Foto de perfil actualizada exitosamente" });

                // Recargar perfil para obtener la nueva URL
                const updated = await egresadoApi.obtenerPerfil();
                dispatch({ type: "SET_PERFIL", payload: updated });
            } catch {
                sileo.error({
                    description: "Error al subir la foto de perfil"
                });
        } finally {
            setUploadingPhoto(false);
            // Limpiar input para permitir subir la misma foto
            e.target.value = "";
        }
    };

    const camposDelPaso = useMemo(() => camposDinamicos.filter(c => c.paso === currentStep), [camposDinamicos, currentStep]);

    const validateStep = (): boolean => {
        const newErrors: Record<string, string> = {};
        let isValid = true;

        camposDelPaso.forEach(campo => {
            if (campo.obligatorio) {
                const val = dynamicValues[campo.nombre];
                if (!val || String(val).trim() === '') {
                    newErrors[campo.nombre] = "Este campo es obligatorio";
                    isValid = false;
                }
            }
        });

        dispatch({ type: "SET_ERRORS", payload: newErrors });
        if (!isValid) {
            sileo.info({ description: "Completa los campos obligatorios para continuar." });
        }
        return isValid;
    };

    const handleSave = async (silent = false) => {
        if (!validateStep()) return false;

        if (!silent) dispatch({ type: "SET_SAVING", payload: true });
        try {
            const basePayload: Record<string, unknown> = {};
            const dynPayload: Record<string, unknown> = {};
            const systemMapping: Record<string, string> = {
                'nombres': 'nombre', 'apellidos': 'apellido', 'tipoDocumento': 'tipo_documento',
                'numeroDocumento': 'numero_documento', 'doc_identidad': 'numero_documento',
                'correo': 'email', 'email': 'email', 'celular': 'celular', 'telefono': 'celular',
            };
            Object.entries(dynamicValues).forEach(([key, val]) => {
                const backendKey = systemMapping[key] || key;
                if (ROOT_FIELDS_SET.has(backendKey)) basePayload[backendKey] = val;
                else dynPayload[key] = val;
            });

            await egresadoApi.actualizarPerfil({ ...(basePayload as Partial<EgresadoPerfilUpdate>), campos_dinamicos: dynPayload });
            const updated = await egresadoApi.obtenerPerfil();
            dispatch({ type: "SET_PERFIL", payload: updated });
            dispatch({ type: "RESET_CHANGES" });
            setIsEditing(false);
            if (!silent) sileo.success({ description: "Información guardada correctamente." });
            return true;
            } catch {
                if (!silent) sileo.error({ description: "Error al actualizar la información." });
            return false;
        } finally {
            if (!silent) dispatch({ type: "SET_SAVING", payload: false });
        }
    };

    const nextStep = async () => {
        if (isEditing) {
            if (!validateStep()) return;
            if (hasChanges) {
                await handleSave(true);
            }
        }

        const currentIndex = pasosConfig.findIndex(p => p.paso === currentStep);
        if (currentIndex < pasosConfig.length - 1) {
            dispatch({ type: "SET_CURRENT_STEP", payload: pasosConfig[currentIndex + 1].paso });
        } else {
            dispatch({ type: "TOGGLE_SUMMARY", payload: true });
        }
    };

    const prevStep = () => {
        if (showSummary) {
            dispatch({ type: "TOGGLE_SUMMARY", payload: false });
            return;
        }
        const currentIndex = pasosConfig.findIndex(p => p.paso === currentStep);
        if (currentIndex > 0) {
            dispatch({ type: "SET_CURRENT_STEP", payload: pasosConfig[currentIndex - 1].paso });
        }
    };

    const currentPasoInfo = pasosConfig.find(p => p.paso === currentStep);
    const isFirstStep = pasosConfig.length > 0 && currentStep === pasosConfig[0].paso && !showSummary;

    if (loading) return (
        <EgresadoLayout title="Mi información" subtitle="Cargando tu perfil...">
            <div className="flex flex-col justify-center items-center py-32 space-y-4">
                <Loader2 className="animate-spin text-brand-dark" size={48} />
                <p className="text-gray-400 font-medium animate-pulse">Sincronizando con la plataforma...</p>
            </div>
        </EgresadoLayout>
    );

    return (
        <EgresadoLayout title="Mi información" subtitle="Completa tu información para destacar ante las empresas.">
            <div className="max-w-4xl mx-auto space-y-10 pb-20">

                {/* Foto de Perfil */}
                <ProfilePhotoUploader
                    photoPreview={photoPreview}
                    uploading={uploadingPhoto}
                    onPhotoChange={handlePhotoChange}
                    nombre={perfil?.nombre}
                    apellido={perfil?.apellido}
                />

                <StepIndicator
                    currentStep={showSummary ? pasosConfig.length + 1 : currentStep}
                    totalSteps={pasosConfig.length + (showSummary ? 0 : 0)}
                    pasosConfig={pasosConfig}
                />

                <AnimatePresence mode="wait">
                    {!showSummary ? (
                        <m.div
                            key={`step-${currentStep}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            className="bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden"
                        >
                            <div className="px-10 py-12 border-b border-gray-50 flex flex-col md:flex-row md:items-center gap-8">
                                <div className="size-16 rounded-xl bg-gray-50 flex items-center justify-center text-brand-dark shrink-0 border border-gray-100">
                                    {(() => {
                                        const IconData = ICONOS_DISPONIBLES.find(i => i.name === currentPasoInfo?.icono);
                                        const Icon = IconData ? IconData.Icon : Layout;
                                        return <Icon size={30} strokeWidth={1.5} />;
                                    })()}
                                </div>
                                <div className="space-y-1 flex-1">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <h2 className="text-2xl font-black text-gray-900 tracking-tight uppercase">
                                                {currentPasoInfo?.titulo || "Información"}
                                            </h2>
                                            {camposDelPaso.some(c => c.obligatorio) && (
                                                <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest bg-red-50/50 px-2 py-0.5 rounded border border-red-100/30">
                                                    Requerido
                                                </span>
                                            )}
                                        </div>
                                        {!isEditing ? (
                                            <button type="button" onClick={() => setIsEditing(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-brand-dark border border-brand-dark rounded-lg hover:bg-brand-dark hover:text-white transition">
                                                <Pencil size={16} /> Editar
                                            </button>
                                        ) : (
                                            <button type="button" onClick={() => { setIsEditing(false); dispatch({ type: "RESET_CHANGES" }); }} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-600 border border-gray-500 rounded-lg hover:bg-gray-100 transition">
                                                <X size={16} /> Cancelar
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-400 font-medium leading-relaxed">
                                        {currentPasoInfo?.descripcion || "Por favor, completa los campos de esta sección."}
                                    </p>
                                </div>
                            </div>

                            <div className="p-10 md:p-14">
                                {camposDelPaso.length > 0 ? (
                                    <DynamicFieldRenderer
                                        fields={camposDelPaso}
                                        values={dynamicValues}
                                        onChange={(n, v) => dispatch({ type: "UPDATE_DYNAMIC_VALUE", payload: { name: n, value: v } })}
                                        nombreUsuario={perfil?.nombre ? `${perfil.nombre} ${perfil.apellido || ''}`.trim() : undefined}
                                        errors={errors}
                                        readOnly={!isEditing}
                                    />
                                ) : (
                                    <div className="text-center py-20 bg-gray-50/30 rounded-xl border-dashed border-gray-500">
                                        <p className="text-gray-400 text-sm font-medium">No hay campos en esta sección.</p>
                                    </div>
                                )}
                            </div>

                            <div className="px-6 py-6 sm:px-10 sm:py-8 bg-gray-50/30 border-t border-gray-100 flex flex-col sm:flex-row items-center sm:justify-between gap-4">
                                <button
                                    type="button"
                                    onClick={prevStep}
                                    disabled={isFirstStep || saving}
                                    className="w-full sm:w-auto text-sm font-bold text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-20 flex items-center justify-center gap-2"
                                >
                                    <ArrowLeft size={16} /> Anterior
                                </button>

                                <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                                    {isEditing && (
                                        <button
                                            type="button"
                                            onClick={() => handleSave()}
                                            disabled={saving || !hasChanges}
                                            className={`w-full sm:w-auto text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
                                                hasChanges
                                                    ? "text-brand-dark hover:text-[#004d3a] scale-105"
                                                    : "text-gray-300 cursor-not-allowed"
                                            }`}
                                        >
                                            <CheckCircle2 size={14} className={hasChanges ? "text-emerald-500" : ""} />
                                            {hasChanges ? "Guardar" : "Guardar Borrador"}
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={nextStep}
                                        disabled={saving}
                                        className="w-full sm:w-auto bg-brand-dark text-white px-8 py-3.5 rounded-xl text-sm font-black hover:bg-black transition-all shadow-lg shadow-brand-dark/10 active:scale-95 flex items-center justify-center gap-3"
                                    >
                                        Continuar <ArrowRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </m.div>
                    ) : (
                        <m.div
                            key="final-summary"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-panel-bg rounded-3xl shadow-2xl border border-gray-500 overflow-hidden"
                        >
                            <div className="p-12 text-center space-y-6">
                                <div className="size-24 bg-emerald-100 text-brand-dark rounded-full flex items-center justify-center mx-auto shadow-inner">
                                    <CheckCircle2 size={48} strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h2 className="text-4xl font-black text-gray-900 uppercase tracking-tighter">¡Todo listo, {perfil?.nombre}!</h2>
                                    <p className="text-gray-500 font-medium max-w-md mx-auto mt-2">
                                        Has completado todas las secciones del formulario.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto pt-6">
                                    <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100 text-left">
                                        <User className="text-brand-dark mb-2" size={24} />
                                        <h4 className="font-bold text-gray-900">Datos Verificados</h4>
                                        <p className="text-xs text-gray-400">Toda tu información personal ha sido validada.</p>
                                    </div>
                                    <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100 text-left">
                                        <FileText className="text-brand-dark mb-2" size={24} />
                                        <h4 className="font-bold text-gray-900">Perfil Actualizado</h4>
                                        <p className="text-xs text-gray-400">Ya puedes postularte a ofertas laborales.</p>
                                    </div>
                                </div>

                                <div className="pt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <button
                                        type="button"
                                        onClick={prevStep}
                                        className="w-full sm:w-auto px-8 py-4 text-gray-400 font-bold hover:text-gray-700 transition-colors"
                                    >
                                        Revisar de nuevo
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            sileo.success({ title: "¡Perfil Finalizado!", description: "Tu información ha sido actualizada con éxito." });
                                            window.location.href = "/dashboard/egresado";
                                        }}
                                        className="w-full sm:w-auto px-10 py-4 bg-brand-dark text-white rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl shadow-brand-dark/30 hover:bg-[#004d3a] hover:-translate-y-1 transition-all"
                                    >
                                        Finalizar y Salir <Send size={20} />
                                    </button>
                                </div>
                            </div>
                        </m.div>
                    )}
                </AnimatePresence>
            </div>
        </EgresadoLayout>
    );
}
