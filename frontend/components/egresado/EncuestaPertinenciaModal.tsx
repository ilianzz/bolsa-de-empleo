"use client";

import { useReducer, useEffect, useCallback, useMemo } from "react";
import {
    ClipboardCheck,
    CheckCircle2,
    Loader2,
    X,
    Send,
    ClipboardEdit,
    ArrowLeft,
    ArrowRight,
    Layout,
    FileText,
    Star,
    Award,
    Shield,
} from "lucide-react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";
import StepIndicator from "@/components/register/StepIndicator";
import { sileo } from "@/lib/sileo";
import { egresadoApi } from "@/lib/egresadoApi";
import { CampoDinamicoItem, PasoConfigItem, SeccionConfigItem } from "@/lib/adminApi";

const STEP_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
    ClipboardCheck, ClipboardEdit, Layout, FileText, Star, Award, Shield,
};

function encuestaCampoToCampoDinamico(c: {
    key: string; label: string; type: string; required: boolean;
    options?: string[]; ancho?: number; alto?: number; orden?: number;
    paso?: number; seccion?: string; placeholder?: string;
}): CampoDinamicoItem {
    return {
        id: c.key,
        tipo_formulario: "graduate_survey",
        nombre: c.key,
        etiqueta: c.label,
        tipo: c.type,
        obligatorio: c.required,
        opciones: c.options || [],
        is_active: true,
        orden: c.orden ?? 0,
        ancho: c.ancho ?? 12,
        alto: c.alto ?? 1,
        paso: c.paso ?? 1,
        seccion: c.seccion,
        editable_por_usuario: true,
        requiere_verificacion: false,
        sub_campos: [],
    };
}

interface SurveyState {
    isOpen: boolean;
    loading: boolean;
    sending: boolean;
    success: boolean;
    encuestaId: string | null;
    pasos: PasoConfigItem[];
    secciones: SeccionConfigItem[];
    fields: CampoDinamicoItem[];
    values: Record<string, unknown>;
    currentStep: number;
}

type SurveyAction =
    | { type: 'SET_OPEN'; payload: boolean }
    | { type: 'SET_LOADING'; payload: boolean }
    | { type: 'SET_SENDING'; payload: boolean }
    | { type: 'SET_SUCCESS'; payload: boolean }
    | { type: 'SET_ENCUESTA_ID'; payload: string }
    | { type: 'SET_PASOS'; payload: PasoConfigItem[] }
    | { type: 'SET_SECCIONES'; payload: SeccionConfigItem[] }
    | { type: 'SET_FIELDS'; payload: CampoDinamicoItem[] }
    | { type: 'SET_VALUES'; payload: Record<string, unknown> }
    | { type: 'UPDATE_FIELD'; payload: { name: string; value: unknown } }
    | { type: 'NEXT_STEP' }
    | { type: 'PREV_STEP' }
    | { type: 'SET_CURRENT_STEP'; payload: number };

const initialState: SurveyState = {
    isOpen: false,
    loading: true,
    sending: false,
    success: false,
    encuestaId: null,
    pasos: [],
    secciones: [],
    fields: [],
    values: {},
    currentStep: 0,
};

function surveyReducer(state: SurveyState, action: SurveyAction): SurveyState {
    switch (action.type) {
        case 'SET_OPEN': return { ...state, isOpen: action.payload };
        case 'SET_LOADING': return { ...state, loading: action.payload };
        case 'SET_SENDING': return { ...state, sending: action.payload };
        case 'SET_SUCCESS': return { ...state, success: action.payload };
        case 'SET_ENCUESTA_ID': return { ...state, encuestaId: action.payload };
        case 'SET_PASOS': return { ...state, pasos: action.payload };
        case 'SET_SECCIONES': return { ...state, secciones: action.payload };
        case 'SET_FIELDS': return { ...state, fields: action.payload };
        case 'SET_VALUES': return { ...state, values: action.payload };
        case 'UPDATE_FIELD': return { ...state, values: { ...state.values, [action.payload.name]: action.payload.value } };
        case 'NEXT_STEP': return { ...state, currentStep: state.currentStep + 1 };
        case 'PREV_STEP': return { ...state, currentStep: state.currentStep - 1 };
        case 'SET_CURRENT_STEP': return { ...state, currentStep: action.payload };
        default: return state;
    }
}

function getStepIconEl(iconName?: string, className?: string, size?: number) {
    const Icon = STEP_ICONS[iconName || "Layout"] || ClipboardEdit;
    return <Icon className={className} size={size} />;
}

export default function EncuestaPertinenciaModal() {
    const [state, dispatch] = useReducer(surveyReducer, initialState);
    const { isOpen, loading, sending, success, encuestaId, pasos, fields, values, currentStep } = state;

    const sortedPasos = useMemo(() => [...pasos].sort((a, b) => a.paso - b.paso), [pasos]);
    const hasMultipleSteps = sortedPasos.length > 1;
    const currentStepData = sortedPasos[currentStep] || sortedPasos[0];

    const currentFields = useMemo(() => {
        if (!hasMultipleSteps) return fields;
        const stepNum = currentStepData?.paso ?? 1;
        return fields.filter(f => f.paso === stepNum).sort((a, b) => a.orden - b.orden);
    }, [fields, hasMultipleSteps, currentStepData]);

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const res = await egresadoApi.obtenerEstadoEncuestasActivas();
                const activa = res.items.find(e => e.activa && !e.respondida);
                if (activa) {
                    dispatch({ type: 'SET_LOADING', payload: true });
                    try {
                        const pasosData: PasoConfigItem[] = (activa.pasos || []).map(p => ({
                            id: `paso-${p.paso}`,
                            paso: p.paso,
                            tipo_formulario: "graduate_survey" as const,
                            titulo: p.titulo,
                            descripcion: p.descripcion,
                            icono: p.icono,
                            is_active: p.is_active,
                        }));
                        const seccionesData: SeccionConfigItem[] = (activa.secciones || []).map(s => ({
                            id: s.id || `seccion-${s.titulo}`,
                            tipo_formulario: s.tipo_formulario as SeccionConfigItem["tipo_formulario"],
                            titulo: s.titulo,
                            paso: s.paso,
                            orden: s.orden,
                            is_active: s.is_active ?? true,
                        }));
                        const camposData: CampoDinamicoItem[] = (activa.campos || []).map(encuestaCampoToCampoDinamico);

                        dispatch({ type: 'SET_ENCUESTA_ID', payload: activa.encuesta_id });
                        dispatch({ type: 'SET_PASOS', payload: pasosData });
                        dispatch({ type: 'SET_SECCIONES', payload: seccionesData });
                        dispatch({ type: 'SET_FIELDS', payload: camposData });

                        const initialValues: Record<string, unknown> = {};
                        camposData.forEach(f => {
                            if (f.tipo === "checkbox") initialValues[f.nombre] = false;
                            else initialValues[f.nombre] = "";
                        });
                        dispatch({ type: 'SET_VALUES', payload: initialValues });
                        dispatch({ type: 'SET_CURRENT_STEP', payload: 0 });
                        dispatch({ type: 'SET_OPEN', payload: true });
                    } catch (error) {
                        console.error("Error cargando configuración de encuesta:", error);
                    } finally {
                        dispatch({ type: 'SET_LOADING', payload: false });
                    }
                }
            } catch (err) {
                console.error("Error al verificar estado de encuestas", err);
            }
        };
        checkStatus();
    }, []);

    const handleValueChange = useCallback((name: string, value: unknown) => {
        dispatch({ type: 'UPDATE_FIELD', payload: { name, value } });
    }, []);

    const handleNext = useCallback(() => {
        dispatch({ type: 'NEXT_STEP' });
    }, []);

    const handlePrev = useCallback(() => {
        dispatch({ type: 'PREV_STEP' });
    }, []);

    const handleSubmit = useCallback(async () => {
        if (!encuestaId) return;
        const missing = currentFields.filter(f => f.obligatorio && !values[f.nombre]);
        if (missing.length > 0) {
            sileo.error({ description: `Complete el campo: ${missing[0].etiqueta}` });
            return;
        }
        dispatch({ type: 'SET_SENDING', payload: true });
        try {
            const payload: Record<string, unknown> = {};
            Object.keys(values).forEach(key => {
                let val = values[key];
                if (typeof val === 'string') {
                    const num = parseInt(val);
                    if (!isNaN(num) && String(num) === val) val = num;
                }
                payload[key] = val;
            });
            await egresadoApi.registrarRespuestaEncuesta(encuestaId, payload);
            window.dispatchEvent(new CustomEvent('badges-update'));
            dispatch({ type: 'SET_SUCCESS', payload: true });
            sileo.success({ title: "¡Encuesta Enviada!", description: "Gracias por tu valioso aporte." });
            setTimeout(() => dispatch({ type: 'SET_OPEN', payload: false }), 3000);
        } catch (error) {
            console.error("Error al enviar encuesta:", error);
            sileo.error({ description: "Error al enviar la encuesta. Inténtalo de nuevo." });
        } finally {
            dispatch({ type: 'SET_SENDING', payload: false });
        }
    }, [currentFields, values, encuestaId]);

    const isLastStep = currentStep === sortedPasos.length - 1;

    const handleClose = () => {
        dispatch({ type: 'SET_OPEN', payload: false });
    };

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isOpen, handleClose]);

    const handleBackdropClick = () => {
        handleClose();
    };

    if (!isOpen) return null;

    return (
        <LazyMotion features={domAnimation}>
            <div
                className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                aria-labelledby="survey-modal-title"
            >
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
                <m.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="relative bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
                >
                    <div className="bg-[#18668f] p-4 sm:p-6 text-white relative shrink-0">
                        {!success && (
                            <button
                                type="button"
                                onClick={handleClose}
                                className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
                                aria-label="Cerrar encuesta"
                            >
                                <X size={20} />
                            </button>
                        )}
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/10 dark:bg-black/10 rounded-2xl backdrop-blur-md">
                                <ClipboardCheck size={28} className="text-blue-200" />
                            </div>
                            <div>
                                <h2 id="survey-modal-title" className="text-xl font-black uppercase tracking-tight">Encuesta de Pertinencia</h2>
                                <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-widest mt-0.5">Seguimiento Institucional • CNA</p>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 sm:p-6 md:p-8 overflow-y-auto flex-1 custom-scrollbar">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20 space-y-4">
                                <Loader2 className="animate-spin text-[#18668f]" size={48} />
                                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest animate-pulse">Cargando Encuesta...</p>
                            </div>
                        ) : success ? (
                            <m.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex flex-col items-center justify-center py-12 text-center"
                            >
                                <div className="size-16 sm:size-24 bg-blue-100 rounded-full flex items-center justify-center text-[#18668f] mb-6">
                                    <CheckCircle2 size={36} />
                                </div>
                                <h3 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">¡Muchas Gracias!</h3>
                                <p className="text-gray-500 mt-4 max-w-sm font-medium italic">
                                    Tus respuestas son la base para el crecimiento y la acreditación de alta calidad de la <b>UniPutumayo</b>.
                                </p>
                            </m.div>
                        ) : (
                            <div className="space-y-6">
                                {hasMultipleSteps && (
                                    <StepIndicator
                                        currentStep={currentStep + 1}
                                        totalSteps={sortedPasos.length}
                                        pasosConfig={sortedPasos}
                                    />
                                )}

                                <AnimatePresence mode="wait">
                                    <m.div
                                        key={currentStep}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        className="space-y-6"
                                    >
                                        {hasMultipleSteps ? (
                                            <div className="flex items-start gap-4 p-4 bg-blue-50/60 rounded-xl border border-blue-100">
                                                <div className="p-3 bg-white rounded-xl shadow-sm">
                                                    {getStepIconEl(currentStepData?.icono, "text-[#18668f]", 20)}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-blue-100 text-blue-800 border border-blue-200 mb-2">
                                                        Paso {currentStep + 1} de {sortedPasos.length}
                                                    </span>
                                                    <h2 className="text-lg font-black text-gray-900 leading-tight uppercase">
                                                        {currentStepData?.titulo || "Tu Opinión"}
                                                    </h2>
                                                    <p className="text-xs text-gray-400 font-medium italic">
                                                        {currentStepData?.descripcion || "Por favor, completa la información solicitada."}
                                                    </p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-4">
                                                <div className="p-3 bg-blue-50 rounded-xl">
                                                    <ClipboardEdit className="text-[#18668f]" size={20} />
                                                </div>
                                                <div>
                                                    <h2 className="text-lg font-black text-gray-900 leading-tight uppercase">Tu Opinión</h2>
                                                    <p className="text-xs text-gray-400 font-medium italic">Por favor, completa la información solicitada.</p>
                                                </div>
                                            </div>
                                        )}

                                        <div className="bg-white p-6 rounded-2xl">
                                            <DynamicFieldRenderer
                                                fields={currentFields}
                                                values={values}
                                                onChange={handleValueChange}
                                                showLabels={true}
                                            />
                                        </div>
                                    </m.div>
                                </AnimatePresence>
                            </div>
                        )}
                    </div>

                    {!success && !loading && (
                        <div className="p-4 sm:p-6 bg-white flex items-center justify-between shrink-0">
                            {hasMultipleSteps && currentStep > 0 ? (
                                <button
                                    type="button"
                                    onClick={handlePrev}
                                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-500 hover:bg-gray-50 transition-all"
                                >
                                    <ArrowLeft size={16} /> Anterior
                                </button>
                            ) : <div />}

                            {hasMultipleSteps && !isLastStep ? (
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-[#18668f] shadow-lg shadow-blue-900/20 hover:bg-[#145a7a] transition-all active:scale-95"
                                >
                                    Siguiente <ArrowRight size={16} />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={sending}
                                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-[#18668f] shadow-lg shadow-blue-900/20 hover:bg-[#145a7a] transition-all active:scale-95"
                                >
                                    {sending ? (
                                        <>Enviando... <Loader2 className="animate-spin" size={16} /></>
                                    ) : (
                                        <>Enviar Encuesta <Send size={16} /></>
                                    )}
                                </button>
                            )}
                        </div>
                    )}
                </m.div>
            </div>
        </LazyMotion>
    );
}
