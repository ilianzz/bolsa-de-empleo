import React, { useState, useEffect } from "react";
import { X, ArrowRight, ArrowLeft, Layout, ClipboardCheck, Send, ClipboardEdit, FileText, Star, Award, Shield } from "lucide-react";
import { CampoDinamicoItem, PasoConfigItem } from "@/lib/adminApi";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";
import StepIndicator from "@/components/register/StepIndicator";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";

const STEP_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
    ClipboardCheck, ClipboardEdit, Layout, FileText, Star, Award, Shield,
};

function getStepIconEl(iconName?: string, className?: string, size?: number) {
    const Icon = STEP_ICONS[iconName || "Layout"] || ClipboardEdit;
    return <Icon className={className} size={size} />;
}

interface FormPreviewProps {
    isOpen: boolean;
    onClose: () => void;
    tipoForm: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    encuestaNombre?: string;
    encuestaDescripcion?: string;
    campos: CampoDinamicoItem[];
    pasos: PasoConfigItem[];
}

function encuestaLabel(tipoForm: FormPreviewProps["tipoForm"]): string {
    switch (tipoForm) {
        case "graduate_survey": return "Encuesta de Pertinencia";
        case "employer_survey": return "Encuesta de Desempeño";
        default: return "";
    }
}

export default function FormPreview({
    isOpen,
    onClose,
    tipoForm,
    encuestaNombre,
    encuestaDescripcion,
    campos,
    pasos,
}: FormPreviewProps) {
    const [currentStepIdx, setCurrentStepIdx] = useState(0);
    const [values, setValues] = useState<Record<string, unknown>>({});

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isOpen, onClose]);

    const handleClose = () => {
        onClose();
    };

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        handleClose();
    };

    if (!isOpen) return null;

    const isSurvey = tipoForm === "graduate_survey" || tipoForm === "employer_survey";

    if (isSurvey) {
        const surveySortedPasos = [...pasos].sort((a, b) => a.paso - b.paso);
        const surveyHasMultipleSteps = surveySortedPasos.length > 1;
        const surveyCurrentStepData = surveySortedPasos[currentStepIdx] || surveySortedPasos[0];

        const surveyCurrentFields = surveyHasMultipleSteps
            ? campos
                .filter(c => c.paso === surveyCurrentStepData?.paso && c.is_active)
                .sort((a, b) => a.orden - b.orden)
            : campos;

        const surveyIsLastStep = currentStepIdx === surveySortedPasos.length - 1;

        return (
            <LazyMotion features={domAnimation}>
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                    aria-labelledby="survey-preview-title"
                >
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
                    <m.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="relative bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
                    >
                        <div className="bg-[#18668f] p-4 sm:p-6 text-white shrink-0">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
                                aria-label="Cerrar vista previa"
                            >
                                <X size={20} />
                            </button>
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
                                    <ClipboardCheck size={28} className="text-blue-200" />
                                </div>
                                <div>
                                    <h2 id="survey-preview-title" className="text-xl font-black uppercase tracking-tight">{encuestaNombre || encuestaLabel(tipoForm)}</h2>
                                    <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-widest mt-0.5">Seguimiento Institucional • CNA</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 md:p-8 overflow-y-auto flex-1 custom-scrollbar">
                            <div className="space-y-6">
                                {surveyHasMultipleSteps && (
                                    <StepIndicator
                                        currentStep={currentStepIdx + 1}
                                        totalSteps={surveySortedPasos.length}
                                        pasosConfig={surveySortedPasos}
                                    />
                                )}

                                <AnimatePresence mode="wait">
                                    <m.div
                                        key={currentStepIdx}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        className="space-y-6"
                                    >
                                        {surveyHasMultipleSteps && surveyCurrentStepData ? (
                                            <div className="flex items-start gap-4 p-4 bg-blue-50/60 rounded-xl border border-blue-100">
                                                <div className="p-3 bg-white rounded-xl shadow-sm">
                                                    {getStepIconEl(surveyCurrentStepData.icono, "text-[#18668f]", 20)}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-blue-100 text-blue-800 border border-blue-200 mb-2">
                                                        Paso {currentStepIdx + 1} de {surveySortedPasos.length}
                                                    </span>
                                                    <h2 className="text-lg font-black text-gray-900 leading-tight uppercase">
                                                        {surveyCurrentStepData.titulo}
                                                    </h2>
                                                    <p className="text-xs text-gray-400 font-medium italic">
                                                        {surveyCurrentStepData.descripcion || "Complete la información solicitada."}
                                                    </p>
                                                </div>
                                            </div>
                                        ) : tipoForm === "graduate_survey" ? (
                                            <div className="flex items-center gap-4 p-4 bg-blue-50/60 rounded-xl border border-blue-100">
                                                <div className="p-3 bg-white rounded-xl shadow-sm">
                                                    <ClipboardEdit className="text-[#18668f]" size={20} />
                                                </div>
                                                <div>
                                                    <h2 className="text-lg font-black text-gray-900 leading-tight uppercase">Tu Opinión</h2>
                                                    <p className="text-xs text-gray-400 font-medium italic">Por favor, completa la información solicitada.</p>
                                                </div>
                                            </div>
                                        ) : null}

                                        {encuestaDescripcion && !surveyHasMultipleSteps && (
                                            <div>
                                                <p className="text-sm text-gray-600 leading-relaxed">{encuestaDescripcion}</p>
                                            </div>
                                        )}

                                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                            <DynamicFieldRenderer
                                                fields={surveyCurrentFields}
                                                values={values}
                                                onChange={(name, val) => setValues(prev => ({ ...prev, [name]: val }))}
                                                showLabels={true}
                                            />
                                        </div>
                                    </m.div>
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 bg-white flex items-center justify-between shrink-0 border-t border-gray-100">
                            {surveyHasMultipleSteps && currentStepIdx > 0 ? (
                                <button
                                    type="button"
                                    onClick={() => setCurrentStepIdx(prev => prev - 1)}
                                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-500 hover:bg-gray-50 transition-all"
                                >
                                    <ArrowLeft size={16} /> Anterior
                                </button>
                            ) : <div />}

                            {surveyHasMultipleSteps && !surveyIsLastStep ? (
                                <button
                                    type="button"
                                    onClick={() => setCurrentStepIdx(prev => prev + 1)}
                                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-[#18668f] shadow-lg shadow-blue-900/20 hover:bg-[#145a7a] transition-all"
                                >
                                    Siguiente <ArrowRight size={16} />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled
                                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-[#18668f] shadow-lg shadow-blue-900/20 opacity-60 cursor-not-allowed"
                                >
                                    <Send size={16} /> Vista Previa
                                </button>
                            )}
                        </div>
                    </m.div>
                </div>
            </LazyMotion>
        );
    }

    const sortedPasos = [...pasos].sort((a, b) => a.paso - b.paso);
    const step = sortedPasos[currentStepIdx] || sortedPasos[0];

    const currentFields = campos
        .filter(c => c.paso === step?.paso && c.is_active)
        .sort((a, b) => a.orden - b.orden);

    const isLastStep = currentStepIdx === sortedPasos.length - 1;

    const handleNext = () => {
        if (currentStepIdx < sortedPasos.length - 1) {
            setCurrentStepIdx(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (currentStepIdx > 0) {
            setCurrentStepIdx(prev => prev - 1);
        }
    };

    return (
            <LazyMotion features={domAnimation}>
            <div
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8"
                aria-labelledby="preview-title"
            >
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
                <m.div
                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                    <div className="bg-brand-dark px-6 py-4 flex items-center justify-between text-white shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/10 rounded-lg">
                                <Layout size={20} className="text-emerald-400" />
                            </div>
                            <div>
                                <h3 id="preview-title" className="font-black text-sm uppercase tracking-widest">Vista Previa Interactiva</h3>
                                <p className="text-[10px] text-emerald-200/70 font-bold uppercase tracking-tighter">Modo: {
                                    tipoForm === "graduate" ? "Egresado" :
                                        tipoForm === "company" ? "Empresa" :
                                            "Convocatoria"
                                }</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="p-2 hover:bg-white/10 rounded-full transition-colors"
                            aria-label="Cerrar vista previa"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 custom-scrollbar">
                        <StepIndicator
                            currentStep={currentStepIdx + 1}
                            totalSteps={sortedPasos.length}
                            pasosConfig={sortedPasos}
                        />

                        <AnimatePresence mode="wait">
                            <m.div
                                key={step?.id || 'empty-preview-step'}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-8"
                            >
                                <div className="flex items-start gap-5 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
                                    <div className="p-4 bg-emerald-50 rounded-2xl shadow-sm border border-emerald-100/50 shrink-0">
                                        <ClipboardEdit className="text-brand-dark" size={24} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-100 text-emerald-800 border border-emerald-200 mb-2">
                                            Paso {currentStepIdx + 1} de {sortedPasos.length}
                                        </span>
                                        <h2 className="text-2xl font-black text-gray-900 leading-tight uppercase tracking-tight">
                                            {step?.titulo || "Cargando..."}
                                        </h2>
                                        <p className="text-gray-500 font-medium italic">
                                            {step?.descripcion || "Completa la siguiente información para continuar."}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                                    <DynamicFieldRenderer
                                        fields={currentFields}
                                        values={values}
                                        onChange={(name, val) => setValues(prev => ({ ...prev, [name]: val }))}
                                        showLabels={true}
                                    />
                                </div>
                            </m.div>
                        </AnimatePresence>
                    </div>

                    <div className="p-6 bg-white border-t border-gray-100 flex items-center justify-between shrink-0">
                        <button
                            type="button"
                            onClick={handlePrev}
                            disabled={currentStepIdx === 0}
                            className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-black uppercase tracking-widest text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                        >
                            <ArrowLeft size={18} /> Anterior
                        </button>

                        <div className="flex items-center gap-2">
                            <div className="flex gap-1.5 px-4" role="presentation">
                                {sortedPasos.map((p, dotIdx) => (
                                    <div
                                        key={p.id || `dot-preview-${dotIdx}`}
                                        className={`h-1.5 rounded-full transition-all duration-300 ${dotIdx === currentStepIdx ? "w-8 bg-emerald-500" : "w-1.5 bg-gray-200"}`}
                                    />
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={isLastStep ? undefined : handleNext}
                                className={`flex items-center gap-2 px-8 py-3 rounded-2xl text-sm font-black uppercase tracking-widest text-white shadow-xl transition-all hover:scale-105 active:scale-95 ${isLastStep ? 'bg-emerald-600 shadow-emerald-200' : 'bg-blue-600 shadow-blue-200'}`}
                            >
                                {isLastStep ? (
                                    <>Terminar <Send size={18} /></>
                                ) : (
                                    <>Siguiente <ArrowRight size={18} /></>
                                )}
                            </button>
                        </div>
                    </div>
                </m.div>
            </div>
        </LazyMotion>
    );
}
