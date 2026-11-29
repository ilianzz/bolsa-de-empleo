"use client";

import { CheckCircle, Clock, Star, FileText, FileCheck, XCircle } from "lucide-react";

const STEPS = [
    { key: "postulado", label: "Postulado", icon: Clock },
    { key: "considerado", label: "Considerado", icon: Star },
    { key: "contrato_pendiente", label: "Oferta enviada", icon: FileText },
    { key: "contrato_aceptado", label: "Aceptado", icon: FileCheck },
    { key: "contratado", label: "Contratado", icon: CheckCircle },
];

/** Ordered index for each estado for comparison */
const ORDER_INDEX: Record<string, number> = {
    postulado: 0,
    considerado: 1,
    ofertado: 1,
    contrato_pendiente: 2,
    contrato_aceptado: 3,
    contratado: 4,
};

/** Terminal estados that end the process */
const TERMINAL = ["rechazado", "cancelado", "no_contratado", "contrato_rechazado"];

interface PostulacionTimelineProps {
    estado: string;
    fecha_postulacion: string;
    fecha_revision?: string;
    fecha_respuesta?: string;
}

export default function PostulacionTimeline({ estado, fecha_postulacion, fecha_revision, fecha_respuesta }: PostulacionTimelineProps) {
    const estadoLower = estado.toLowerCase();
    const isTerminal = TERMINAL.includes(estadoLower);
    const currentIdx = ORDER_INDEX[estadoLower] ?? -1;

    const getStepState = (stepKey: string) => {
        const stepIdx = ORDER_INDEX[stepKey];
        if (currentIdx === -1) return isTerminal ? "skipped" : "pending";
        if (stepIdx < currentIdx) return "completed";
        if (stepIdx === currentIdx) return "current";
        return "pending";
    };

    /** Which pasos are completed (line filled before current) */
    const isLineFilled = (stepKey: string) => {
        const stepIdx = ORDER_INDEX[stepKey];
        if (currentIdx === -1) return false;
        return stepIdx < currentIdx;
    };

    return (
        <div className="w-full">
            <div className="flex items-center justify-between">
                {STEPS.map((step, i) => {
                    const state = getStepState(step.key);
                    const Icon = step.icon;
                    const isCompleted = state === "completed";
                    const isCurrent = state === "current";

                    return (
                        <div key={step.key} className="flex items-center flex-1">
                            <div className="flex flex-col items-center">
                                <div className={`size-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                                    isCompleted ? "bg-emerald-500 border-emerald-500 text-white" :
                                    isCurrent ? "bg-blue-500 border-blue-500 text-white scale-110" :
                                    "bg-gray-100 border-gray-300 text-gray-400"
                                }`}>
                                    <Icon size={isCompleted ? 18 : 16} />
                                </div>
                                <p className={`text-xs mt-1.5 font-medium ${
                                    isCompleted ? "text-emerald-600" :
                                    isCurrent ? "text-blue-600" :
                                    "text-gray-400"
                                }`}>
                                    {step.label}
                                </p>
                                {isCurrent && (
                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                        {new Date(fecha_postulacion).toLocaleDateString()}
                                    </p>
                                )}
                            </div>
                            {i < STEPS.length - 1 && (
                                <div className={`flex-1 h-0.5 mx-2 mt-[-1.5rem] ${
                                    isLineFilled(step.key) ? "bg-emerald-400" : "bg-gray-200"
                                }`} />
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Terminal states */}
            {isTerminal && (
                <div className="mt-4 flex justify-center">
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                        estadoLower === "rechazado" ? "bg-red-100 text-red-700" :
                        estadoLower === "no_contratado" ? "bg-orange-100 text-orange-700" :
                        estadoLower === "contrato_rechazado" ? "bg-red-100 text-red-700" :
                        "bg-gray-100 text-gray-600"
                    }`}>
                        <XCircle size={16} />
                        {estadoLower === "rechazado" ? "Proceso finalizado - No considerado" :
                         estadoLower === "no_contratado" ? "Proceso finalizado - No contratado" :
                         estadoLower === "contrato_rechazado" ? "Contrato rechazado" :
                         "Postulación cancelada"}
                    </div>
                </div>
            )}

            {/* Current step description for non-terminal estados */}
            {!isTerminal && currentIdx > 0 && (
                <div className="mt-4 flex justify-center">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
                        {estadoLower === "contrato_pendiente" && <>La empresa te envió una oferta de contrato. Revisa la sección de contratos.</>}
                        {estadoLower === "ofertado" && <>La empresa te envió una oferta de contrato. Revisa la sección de contratos.</>}
                        {estadoLower === "contrato_aceptado" && <>Contrato aceptado por ti, esperando confirmación de la empresa</>}
                        {estadoLower === "contratado" && <>¡Felicidades! Has sido contratado</>}
                        {!["contrato_pendiente", "ofertado", "contrato_aceptado", "contratado"].includes(estadoLower) && (
                            <>Estado actual: {estadoLower.replace(/_/g, " ")}</>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
