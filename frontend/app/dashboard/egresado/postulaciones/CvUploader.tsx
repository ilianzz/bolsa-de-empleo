"use client";

import { useState, useEffect, useRef } from "react";
import { Upload, FileText, Clock, Loader2, CheckCircle } from "lucide-react";

interface CvUploaderProps {
    postulacionId: string;
    fechaPostulacion: string;
    cvNombre?: string | null;
    cvSizeMb?: number | null;
    cvUrl?: string | null;
    subiendo: boolean;
    puedeEditar: boolean;
    /** Ahora recibe el File directamente para poder subirlo */
    onSubir: (file: File) => void;
}

function calcularHorasRestantes(fechaPostulacion: string): number {
    const tieneTimezone = /[+-]\d{2}:\d{2}$/.test(fechaPostulacion) || fechaPostulacion.endsWith("Z");
    const fecha = tieneTimezone ? fechaPostulacion : fechaPostulacion + "Z";
    const postulacion = new Date(fecha).getTime();
    const ahora = Date.now();
    const diffMs = ahora - postulacion;
    const horasPasadas = diffMs / (1000 * 60 * 60);
    return Math.max(0, 24 - horasPasadas);
}

export default function CvUploader({ postulacionId: _postulacionId, fechaPostulacion, cvNombre, cvSizeMb, cvUrl: _cvUrl, subiendo, puedeEditar, onSubir }: CvUploaderProps) {
    const [horasRestantes, setHorasRestantes] = useState(() => calcularHorasRestantes(fechaPostulacion));
    const [dragOver, setDragOver] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const vencido = horasRestantes <= 0;
    const puedeSubir = puedeEditar && !vencido && !subiendo;

    useEffect(() => {
        if (vencido) return;
        const interval = setInterval(() => {
            const hrs = calcularHorasRestantes(fechaPostulacion);
            setHorasRestantes(hrs);
            if (hrs <= 0) clearInterval(interval);
        }, 60000);
        return () => clearInterval(interval);
    }, [fechaPostulacion, vencido]);

    const handleFileSelected = (file: File | null | undefined) => {
        if (!file || !puedeSubir) return;
        if (file.type !== "application/pdf") return;
        onSubir(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        if (puedeSubir) handleFileSelected(e.dataTransfer.files?.[0]);
    };

    const formatTiempo = (hrs: number) => {
        const h = Math.floor(hrs);
        const m = Math.round((hrs - h) * 60);
        return `${h}h ${m}m`;
    };

    return (
        <div className="flex-1">
            <div
                role="button"
                tabIndex={0}
                aria-label="Subir CV"
                onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && puedeSubir && inputRef.current) inputRef.current.click(); }}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border-2 border-dashed transition-all cursor-pointer ${
                    dragOver ? "border-blue-400 bg-blue-50" :
                    vencido ? "border-gray-500 bg-gray-50 opacity-50 cursor-not-allowed" :
                    "border-gray-500 hover:border-blue-300 hover:bg-blue-50/50"
                }`}
                onClick={() => { if (puedeSubir && inputRef.current) inputRef.current.click(); }}
            >
                {subiendo ? (
                    <Loader2 size={20} className="animate-spin text-blue-600" />
                ) : cvNombre ? (
                    <CheckCircle size={20} className="text-emerald-500" />
                ) : (
                    <Upload size={20} className={puedeSubir ? "text-blue-500" : "text-gray-300"} />
                )}
                <div className="flex-1 min-w-0">
                    {cvNombre ? (
                        <>
                            <p className="text-sm font-medium text-gray-700 truncate flex items-center gap-1">
                                <FileText size={14} className="shrink-0" />
                                {cvNombre}
                                {cvSizeMb !== undefined && cvSizeMb !== null && (
                                    <span className="text-xs text-gray-400 font-normal">({cvSizeMb.toFixed(1)} MB)</span>
                                )}
                            </p>
                            {puedeSubir && (
                                <p className="text-xs text-blue-600 mt-0.5">Click o arrastra para actualizar</p>
                            )}
                        </>
                    ) : (
                        <p className="text-sm text-gray-800">
                            {subiendo ? "Subiendo CV..." : vencido ? "Ventana de 24h vencida" : "Arrastra tu CV (PDF) o haz click para subir"}
                        </p>
                    )}
                </div>
                {!vencido && (
                    <div className={`flex items-center gap-1 text-xs font-medium shrink-0 ${
                        horasRestantes < 6 ? "text-red-500" : "text-gray-400"
                    }`}>
                        <Clock size={12} />
                        {formatTiempo(horasRestantes)}
                    </div>
                )}
            </div>
            {/* Input nativo que entrega el File real */}
            <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
        </div>
    );
}
