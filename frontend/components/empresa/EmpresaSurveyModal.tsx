"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, Loader2, Send, X } from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import axios from "axios";
import { empresaApi } from "@/lib/empresaApi";
import { CampoDinamicoItem } from "@/lib/adminApi";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";

type SurveyDefinition = {
    encuesta_id: string;
    nombre: string;
    descripcion?: string;
    campos: Array<{ key: string; label: string; type: string; required: boolean; options?: string[] }>;
    activa: boolean;
    version: number;
    respondida?: boolean;
};

function encuestaCampoToCampoDinamico(campo: SurveyDefinition["campos"][number]): CampoDinamicoItem {
    return {
        id: campo.key,
        tipo_formulario: "employer_survey",
        nombre: campo.key,
        etiqueta: campo.label,
        tipo: campo.type,
        obligatorio: campo.required,
        opciones: campo.options || [],
        is_active: true,
        orden: 0,
        ancho: 12,
        alto: 1,
        paso: 1,
        editable_por_usuario: true,
        requiere_verificacion: false,
        sub_campos: [],
    };
}

export default function EmpresaSurveyModal() {
    const isReady = useAuthReady();
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [encuestaId, setEncuestaId] = useState<string | null>(null);
    const [encuestaNombre, setEncuestaNombre] = useState("");
    const [encuestaDescripcion, setEncuestaDescripcion] = useState("");
    const [fields, setFields] = useState<CampoDinamicoItem[]>([]);
    const [values, setValues] = useState<Record<string, unknown>>({});
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!isReady) return;

        const loadSurvey = async () => {
            setLoading(true);
            try {
                const res = await empresaApi.listarEncuestasActivas();
                const activa = res.items.find((item) => item.activa && !item.respondida);

                if (!activa) {
                    setIsOpen(false);
                    setEncuestaId(null);
                    setEncuestaNombre("");
                    setEncuestaDescripcion("");
                    setFields([]);
                    setValues({});
                    return;
                }

                const camposData = activa.campos.map(encuestaCampoToCampoDinamico);
                const initialValues: Record<string, unknown> = {};
                camposData.forEach((campo) => {
                    initialValues[campo.nombre] = campo.tipo === "checkbox" ? false : "";
                });

                setEncuestaId(activa.encuesta_id);
                setEncuestaNombre(activa.nombre);
                setEncuestaDescripcion(activa.descripcion || "");
                setFields(camposData);
                setValues(initialValues);
                setIsOpen(true);
                setSuccess(false);
            } catch (error) {
                if (axios.isAxiosError(error) && (error.response?.status === 401 || error.code === 'ECONNABORTED')) return;
                console.error("Error al cargar encuesta de empresa:", error);
                sileo.error({ description: "No se pudo cargar la encuesta de empresas." });
            } finally {
                setLoading(false);
            }
        };

        loadSurvey();
    }, [isReady]);

    const handleValueChange = useCallback((name: string, value: unknown) => {
        setValues((prev) => ({ ...prev, [name]: value }));
    }, []);

    const handleClose = useCallback(() => {
        setIsOpen(false);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isOpen, handleClose]);

    const handleSubmit = useCallback(async () => {
        if (!encuestaId) return;

        const missing = fields.find((field) => field.obligatorio && !values[field.nombre]);
        if (missing) {
            sileo.error({ description: `Complete el campo: ${missing.etiqueta}` });
            return;
        }

        setSending(true);
        try {
            const payload: Record<string, unknown> = {};
            Object.entries(values).forEach(([key, value]) => {
                let normalized = value;
                if (typeof normalized === "string") {
                    const numberValue = Number(normalized);
                    if (!Number.isNaN(numberValue) && String(numberValue) === normalized) {
                        normalized = numberValue;
                    }
                }
                payload[key] = normalized;
            });

            await empresaApi.enviarRespuestaEncuesta(encuestaId, payload);
            window.dispatchEvent(new CustomEvent('badges-update'));
            setSuccess(true);
            sileo.success({
                title: "¡Encuesta enviada!",
                description: "Gracias por tu participación.",
            });
            setTimeout(() => setIsOpen(false), 1800);
        } catch (error) {
            console.error("Error al enviar encuesta de empresa:", error);
            sileo.error({ description: "No se pudo enviar la encuesta. Inténtalo de nuevo." });
        } finally {
            setSending(false);
        }
    }, [encuestaId, fields, values]);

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

    // handleClose defined above

    const handleBackdropClick = () => {
        handleClose();
    };

    if (!isReady || loading || !isOpen) return null;

    return (
        <LazyMotion features={domAnimation}>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                aria-labelledby="empresa-survey-title"
            >
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
                <m.div
                    initial={{ opacity: 0, scale: 0.95, y: 18 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="relative bg-white w-full max-w-2xl rounded-3xl overflow-hidden flex flex-col max-h-[90vh]"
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
                            <h2 id="empresa-survey-title" className="text-xl font-black uppercase tracking-tight">{encuestaNombre || "Encuesta de Empresas"}</h2>
                            <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-widest mt-0.5">Seguimiento Institucional • CNA</p>
                        </div>
                    </div>
                </div>

                <div className="p-4 sm:p-6 md:p-8 overflow-y-auto flex-1 custom-scrollbar">
                    {success ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="size-16 sm:size-24 bg-blue-100 rounded-full flex items-center justify-center text-[#18668f] mb-6">
                                    <CheckCircle2 size={36} />
                                </div>
                                <h3 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">¡Muchas Gracias!</h3>
                            <p className="text-gray-500 mt-4 max-w-sm font-medium italic">
                                {encuestaDescripcion || "Tus respuestas son importantes para la mejora continua de la UniPutumayo."}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {encuestaDescripcion && (
                                <div className="p-6">
                                    <p className="text-sm text-gray-600 leading-relaxed">{encuestaDescripcion}</p>
                                </div>
                            )}

                            <div className="bg-white p-6 rounded-2xl">
                                <DynamicFieldRenderer
                                    fields={fields}
                                    values={values}
                                    onChange={handleValueChange}
                                    showLabels={true}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {!success && (
                    <div className="p-4 sm:p-6 bg-white flex items-center justify-end shrink-0">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="mr-3 px-6 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-700 transition-colors"
                        >
                            Cerrar
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={sending}
                            className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-[#18668f] shadow-lg shadow-blue-900/20 hover:bg-[#145a7a] transition-all active:scale-95 disabled:opacity-60"
                        >
                            {sending ? (
                                <>
                                    <Loader2 className="animate-spin" size={16} />
                                    Enviando...
                                </>
                            ) : (
                                <>
                                    <Send size={16} />
                                    Enviar encuesta
                                </>
                            )}
                        </button>
                    </div>
                )}
            </m.div>
            </div>
        </LazyMotion>
    );
}
