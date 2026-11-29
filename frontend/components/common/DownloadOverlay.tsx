"use client";

import { useEffect, useState, useMemo } from "react";
import { FileSpreadsheet, FileText, LoaderCircle, CheckCircle2, X } from "lucide-react";

interface DownloadOverlayProps {
    loading: boolean;
    type: "pdf" | "excel" | null;
    progress?: number; // 0-100. Si no se pasa, simula progreso automático.
    onComplete?: () => void; // Se ejecuta al llegar al 100% + breve delay
    onCancel?: () => void;   // Nueva: Permite al usuario abortar
}

const FILE_CONFIG = {
    pdf: {
        label: "Reporte PDF",
        accent: "text-red-500",
        bg: "bg-red-50",
        bgAccent: "bg-red-500",
        Icon: FileText,
    },
    excel: {
        label: "Archivo Excel",
        accent: "text-emerald-500",
        bg: "bg-emerald-50",
        bgAccent: "bg-emerald-500",
        Icon: FileSpreadsheet,
    },
} as const;

export function DownloadOverlay({
    loading,
    type,
    progress: externalProgress,
    onComplete,
    onCancel,
}: DownloadOverlayProps) {
    const [simulated, setSimulated] = useState(0);
    const [status, setStatus] = useState<"loading" | "success">("loading");

    const isSimulating = externalProgress === undefined;
    const currentProgress = isSimulating ? simulated : externalProgress;
    const clamped = status === "success" ? 100 : Math.round(Math.min(Math.max(currentProgress, 0), 100));

    const config = useMemo(() => (type ? FILE_CONFIG[type] : null), [type]);

    useEffect(() => {
        if (loading) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [loading]);

    useEffect(() => {
        if (!loading) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape" && status === "loading") onCancel?.();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [loading, status, onCancel]);

    const handleClose = () => {
        onCancel?.();
    };

    const handleBackdropClick = () => {
        handleClose();
    };

    // ── Simulación de progreso ──────────────────────────────────────────
    useEffect(() => {
        if (!loading || !type || !isSimulating || status === "success") return;

        const id = setInterval(() => {
            setSimulated((p) => {
                const step = Math.random() * 5 + 1;
                return Math.min(p + step, 99);
            });
        }, 600);

        return () => clearInterval(id);
    }, [loading, type, isSimulating, status]);

    // ── Transición a éxito y llamada a onComplete ───────────────────────
    if (clamped >= 100 && status === "loading") {
        setStatus("success");
    }

    useEffect(() => {
        if (status !== "success") return;
        const t = setTimeout(() => {
            onComplete?.();
            setStatus("loading");
            setSimulated(0);
        }, 1200);
        return () => clearTimeout(t);
    }, [status, onComplete]);

    if (!loading || !type || !config) return null;

    const Icon = config.Icon;
    const steps = type === "excel"
        ? ["Recopilando datos", "Generando tablas", "Preparando Excel"]
        : ["Recopilando datos", "Generando gráficos", "Preparando PDF"];

    const getStepState = (idx: number) => {
        if (status === "success") return "done";
        if (clamped >= (idx + 1) * 33) return "done";
        if (clamped >= idx * 33) return "active";
        return "pending";
    };

return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            aria-label={`${status === "success" ? "Descarga" : "Generación de"} ${config.label}`}
        >
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
            <div
                tabIndex={-1}
                className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl outline-none 
                    transition-all duration-300 motion-reduce:transition-none"
            >
                {/* Cabecera */}
                <div className="flex flex-col items-center text-center">
                    <div className={`relative flex items-center justify-center size-14 rounded-xl ${config.bg} mb-4`}>
                        {status === "loading" ? (
                            <>
                                <Icon className={`size-7 ${config.accent} motion-safe:animate-pulse`} />
                                <LoaderCircle className="absolute -bottom-1.5 -right-1.5 size-4 text-slate-400 animate-spin motion-reduce:animate-none" />
                            </>
                        ) : (
                            <CheckCircle2 className="size-7 text-slate-600 motion-safe:animate-bounce" />
                        )}
                    </div>

                    <h2 className="text-base font-semibold text-slate-900">
                        {status === "success" ? "¡Archivo listo!" : `Generando ${config.label}`}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                        {status === "success"
                            ? "La descarga comenzará automáticamente."
                            : "Preparando reporte con datos de empleabilidad, salarios y seguimiento CNA."}
                    </p>
                </div>

                {/* Barra de progreso */}
                {status === "loading" && (
                    <div className="mt-6 space-y-2">
                        <div className="flex justify-between text-xs text-slate-500">
                            <span aria-hidden="true">Progreso</span>
                            <span>{clamped}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                                className={`h-full rounded-full ${config.bgAccent} transition-all duration-500 ease-out motion-reduce:transition-none`}
                                style={{ width: `${clamped}%` }}
                                role="progressbar"
                                aria-valuenow={clamped}
                                aria-valuemin={0}
                                aria-valuemax={100}
                            />
                        </div>
                    </div>
                )}

                {/* Pasos */}
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {steps.map((step, i) => {
                        const state = getStepState(i);
                        return (
                            <div key={step} className="flex flex-col items-center gap-2">
                                <div
                                    className={`size-2 rounded-full transition-colors duration-300 ${state === "done" ? "bg-slate-400" :
                                            state === "active" ? config.bgAccent : "bg-slate-200"
                                        }`}
                                />
                                <span className={`text-[11px] font-medium transition-colors duration-300 ${state === "active" ? "text-slate-800" : "text-slate-400"
                                    }`}>
                                    {step}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {/* Botón de Acción / Salida */}
                {status === "loading" && onCancel && (
                    <div className="mt-8 flex justify-center">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-400 hover:text-red-500 transition-colors uppercase tracking-widest"
                        >
                            <X size={14} />
                            Cancelar Proceso
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
