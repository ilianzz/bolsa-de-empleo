"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, FileText, Star, Building2, Calendar, XCircle, Eye } from "lucide-react";
import PostulacionTimeline from "./PostulacionTimeline";
import CvUploader from "./CvUploader";
import { Postulacion } from "@/lib/egresadoApi";
import { PdfViewerModal } from "@/components/shared/PdfViewerModal";

import Link from "next/link";

const ESTADOS_BADGE: Record<string, { label: string; color: string }> = {
    postulado: { label: "Postulado", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
    considerado: { label: "Considerado", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    rechazado: { label: "Rechazado", color: "bg-red-100 text-red-700 border-red-200" },
    contratado: { label: "Contratado", color: "bg-brand-dark text-white border-brand-dark" },
    no_contratado: { label: "No Contratado", color: "bg-orange-100 text-orange-700 border-orange-200" },
    cancelado: { label: "Cancelado", color: "bg-gray-100 text-gray-500 border-gray-200" },
    ofertado: { label: "Oferta de contrato", color: "bg-amber-100 text-amber-700 border-amber-200" },
    contrato_pendiente: { label: "Oferta de contrato", color: "bg-amber-100 text-amber-700 border-amber-200" },
    contrato_aceptado: { label: "Contrato Aceptado", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    contrato_rechazado: { label: "Contrato Rechazado", color: "bg-red-100 text-red-700 border-red-200" },
};

interface PostulacionCardProps {
    postulacion: Postulacion;
    onSubirDocumento: (postulacionId: string, file: File) => void;
    onCancelar: (postulacionId: string, titulo: string) => void;
    subiendo: string | null;
    cancelando: string | null;
}

function StarRating({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5" title={`${rating} de 5`}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} size={12} className={star <= rating ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
            ))}
        </div>
    );
}

export default function PostulacionCard({ postulacion, onSubirDocumento, onCancelar, subiendo, cancelando }: PostulacionCardProps) {
    const [expanded, setExpanded] = useState(false);
    const [pdfModalOpen, setPdfModalOpen] = useState(false);
    const estadoKey = postulacion.estado.toLowerCase();
    const badge = ESTADOS_BADGE[estadoKey] || ESTADOS_BADGE.postulado;
    const estadosCancelables = ["postulado"];
    const puedeCancelar = estadosCancelables.includes(estadoKey);

    return (
        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm overflow-hidden transition-all">
            <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-gray-800 truncate">{postulacion.convocatoria_titulo}</h3>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                                <Building2 size={14} />
                                {postulacion.empresa_nombre || "Confidencial"}
                            </span>
                            <span className="flex items-center gap-1">
                                <Calendar size={14} />
                                {new Date(postulacion.fecha_postulacion).toLocaleDateString()}
                            </span>
                        </div>
                        {(postulacion.convocatoria_estado === "cerrada" || postulacion.convocatoria_estado === "cancelada") && (
                            <div className="flex items-center gap-2 mt-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border border-gray-200 ${
                                    postulacion.convocatoria_estado === "cancelada" ? "bg-red-50 text-red-600" : "bg-gray-100 text-gray-600"
                                }`}>
                                    {postulacion.convocatoria_estado === "cancelada" ? "Convocatoria cancelada" : "Convocatoria cerrada"}
                                </span>
                            </div>
                        )}
                        {postulacion.ranking_estrellas !== null && postulacion.ranking_estrellas !== undefined && (
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs text-gray-500">Match CV:</span>
                                <StarRating rating={postulacion.ranking_estrellas} />
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${badge.color}`}>
                            {badge.label}
                        </span>
                        <button
                            type="button"
                            onClick={() => setExpanded(!expanded)}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400"
                        >
                            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </button>
                    </div>
                </div>

                {(estadoKey === "ofertado" || estadoKey === "contrato_pendiente" || estadoKey === "contrato_aceptado") && (
                    <div className="mt-4">
                        <Link
                            href="/dashboard/egresado/contratos"
                            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border transition-colors ${
                                estadoKey === "ofertado" || estadoKey === "contrato_pendiente"
                                    ? "text-amber-600 bg-amber-50 border-amber-200 hover:bg-amber-100"
                                    : "text-emerald-600 bg-emerald-50 border-emerald-200 hover:bg-emerald-100"
                            }`}
                        >
                            <FileText size={14} />
                            {estadoKey === "ofertado" || estadoKey === "contrato_pendiente" ? "Ver oferta de contrato" : "Ver contrato"}
                        </Link>
                    </div>
                )}
                <div className="flex items-center gap-3 mt-4">
                    <CvUploader
                        postulacionId={postulacion.id || postulacion._id || ""}
                        fechaPostulacion={postulacion.fecha_postulacion}
                        cvNombre={postulacion.cv_nombre}
                        cvSizeMb={postulacion.cv_size_mb}
                        cvUrl={postulacion.cv_url}
                        subiendo={subiendo === (postulacion.id || postulacion._id)}
                        puedeEditar={puedeCancelar}
                        onSubir={(file) => onSubirDocumento(postulacion.id || postulacion._id || "", file)}
                    />
                    {puedeCancelar && (
                        <button
                            type="button"
                            onClick={() => onCancelar(postulacion.id || postulacion._id || "", postulacion.convocatoria_titulo)}
                            disabled={cancelando === (postulacion.id || postulacion._id)}
                            className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 font-medium px-3 py-2 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                        >
                            <XCircle size={14} />
                            Cancelar
                        </button>
                    )}
                </div>
            </div>

            {expanded && (
                <div className="border-t border-gray-500 px-5 py-4 space-y-4 bg-gray-50/50">
                    <PostulacionTimeline
                        estado={postulacion.estado}
                        fecha_postulacion={postulacion.fecha_postulacion}
                    />

                    {postulacion.cv_nombre && (
                        <div className="flex items-center justify-between gap-2 text-sm text-gray-500 bg-white px-3 py-2 rounded-lg border border-gray-500">
                            <div className="flex items-center gap-2">
                                <FileText size={14} />
                                {postulacion.cv_nombre}
                                {postulacion.cv_size_mb !== undefined && (
                                    <span className="text-xs">({postulacion.cv_size_mb.toFixed(1)} MB)</span>
                                )}
                            </div>
                            {postulacion.cv_url && (
                                <button
                                    type="button"
                                    onClick={() => setPdfModalOpen(true)}
                                    className="flex items-center gap-1 text-xs font-medium text-primary-blue hover:text-blue-700 px-2 py-1 rounded-md hover:bg-blue-50 transition-colors"
                                >
                                    <Eye size={14} />
                                    Ver CV
                                </button>
                            )}
                        </div>
                    )}

                    {postulacion.mensaje_empresa && (
                        <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800 border border-blue-100">
                            <strong>Mensaje de la empresa:</strong>
                            <p className="mt-1">{postulacion.mensaje_empresa}</p>
                        </div>
                    )}

                    {postulacion.motivo_rechazo && (estadoKey === "rechazado" || estadoKey === "no_contratado") && (
                        <div className="bg-red-50 p-3 rounded-lg text-sm text-red-700 border border-red-100">
                            <strong>Motivo de rechazo:</strong>
                            <p className="mt-1">{postulacion.motivo_rechazo}</p>
                        </div>
                    )}
                </div>
            )}

            <PdfViewerModal
                isOpen={pdfModalOpen}
                title={postulacion.convocatoria_titulo}
                url={postulacion.cv_url || null}
                onClose={() => setPdfModalOpen(false)}
            />
        </div>
    );
}
