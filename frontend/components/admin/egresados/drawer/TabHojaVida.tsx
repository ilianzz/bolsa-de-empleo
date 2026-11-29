"use client";

import { useMemo, useState } from "react";
import { BookOpen, Clock, FileText, AlertCircle } from "lucide-react";
import { EgresadoDetalleResponse, CarreraItpItem } from "@/lib/adminApi";
import { Divider, Campo } from "./shared";

export function TabHojaVida({ d, selectedCarrera }: { d: EgresadoDetalleResponse; selectedCarrera?: CarreraItpItem | null }) {
    const nivelRaw = selectedCarrera?.nivel ?? d.nivel_estudio_itp ?? (d.campos_adicionales?.["nivel_estudio_itp"] as string | undefined);
    
    // Extraer programa académico, asegurándose de que sea una string
    let programa: string | undefined = selectedCarrera?.nombre_carrera;
    if (!programa) {
        const programaValue = d.programa_academico ?? (d.campos_adicionales?.["programa_academico"] as unknown | undefined);
        if (typeof programaValue === "string") {
            programa = programaValue;
        } else if (programaValue && typeof programaValue === "object") {
            const obj = programaValue as Record<string, unknown>;
            const raw = obj.carrera_nombre ?? obj.nombre_carrera;
            programa = typeof raw === "string" ? raw : undefined;
        }
    }
    
    const fechaGrad = selectedCarrera?.fecha_graduacion ?? d.fecha_graduacion ?? (d.campos_adicionales?.["fecha_graduacion"] as string | undefined);

    const [pdfError, setPdfError] = useState(false);

    const cvUrl = d.campos_adicionales?.["cv_url"] as string | undefined;
    const cvNombre = d.campos_adicionales?.["cv_nombre"] as string | undefined;
    const cvRuta = d.campos_adicionales?.["cv_ruta"] as string | undefined;
    const resolvedCvUrl = cvUrl?.startsWith("http") ? cvUrl : cvRuta?.startsWith("http") ? cvRuta : undefined;
    const nombreEgresado = `${d.nombre ?? ""} ${d.apellido ?? ""}`.trim();
    const pdfFilename = cvNombre || (nombreEgresado ? `CV_${nombreEgresado.replace(/\s+/g, "_")}` : undefined);
    const proxyUrl = useMemo(() => {
        if (!resolvedCvUrl) return undefined;
        let base = `/api/v1/archivos/proxy-pdf?url=${encodeURIComponent(resolvedCvUrl)}`;
        if (pdfFilename) {
            base += `&filename=${encodeURIComponent(pdfFilename)}`;
        }
        return base;
    }, [resolvedCvUrl, pdfFilename]);

    return (
        <div className="space-y-2">
            <Divider title="Hoja de Vida" />
            {proxyUrl ? (
                <div className="px-2">
                    <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
                        <FileText size={13} />
                        <span>{cvNombre || "Documento adjunto"}</span>
                    </div>
                    {pdfError ? (
                        <div className="w-full h-96 rounded-lg border border-red-200 bg-red-50 flex flex-col items-center justify-center gap-2 px-4">
                            <AlertCircle size={24} className="text-red-400" />
                            <p className="text-sm text-red-600 font-medium">No se pudo cargar el PDF</p>
                            <p className="text-xs text-red-400 text-center">Verifica que el archivo exista en Cloudinary o esté correctamente subido</p>
                        </div>
                    ) : (
                        <iframe
                            src={proxyUrl}
                            className="w-full h-96 rounded-lg border border-gray-500"
                            title="Hoja de Vida"
                            sandbox="allow-scripts allow-same-origin"
                            onLoad={() => setPdfError(false)}
                            onError={() => setPdfError(true)}
                        />
                    )}
                </div>
            ) : (
                <div className="px-2 py-6 text-center">
                    <FileText size={32} className="mx-auto mb-2 text-gray-300" />
                    <p className="text-sm text-gray-400">
                        El egresado no ha subido ningún PDF
                    </p>
                </div>
            )}
            {(nivelRaw || programa) && (
                <>
                    <Divider title="Formación en la ITP" />
                    <div className="grid grid-cols-1 gap-3 px-2">
                        <Campo label="Programa Académico" value={programa} icon={BookOpen} />
                        <Campo label="Fecha de Graduación" value={fechaGrad ? (fechaGrad.includes("T") ? fechaGrad.split("T")[0].replace(/-/g, "/") : fechaGrad.replace(/-/g, "/")) : undefined} icon={Clock} />
                    </div>
                </>
            )}
        </div>
    );
}
