"use client";

import React, { useEffect } from "react";
import { Download, Loader2, Clock, Star, X } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";

export interface ContratoDetalleData {
    id: string;
    codigo_unico?: string;
    estado: string;
    cargo?: string;
    modalidad_contrato?: string;
    fecha_oferta?: string;
    fecha_limite_respuesta?: string;
    dias_restantes?: number | null;
    fecha_respuesta_egresado?: string;
    motivo_rechazo_egresado?: string;
    created_at?: string;
    egresado_nombre?: string;
    egresado_email?: string;
    empresa_razon_social?: string;
    empresa_logo?: string;
    empresa_email_contacto?: string;
    convocatoria_titulo?: string;
    convocatoria_descripcion?: string;
    convocatoria_requisitos?: string;
    convocatoria_funciones?: string;
    salario_min?: number;
    salario_max?: number;
    modalidad?: string;
    tipo_contrato_convocatoria?: string;
    ubicacion?: string;
    vacantes?: number;
    categorias_nombres?: string[];
    fecha_inicio?: string;
    fecha_fin?: string;
    evaluacion?: {
        calificacion?: number;
        comentarios?: string;
        fecha?: string;
    } | null;
}

interface ContratoDetalleModalProps {
    isOpen: boolean;
    onClose: () => void;
    contrato: ContratoDetalleData | null;
    loading?: boolean;
    acciones?: React.ReactNode;
    onDownloadPdf?: (contratoId: string, filename: string) => void;
}



function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
            <p className="text-sm text-slate-800 mt-1">{children}</p>
        </div>
    );
}

function StarRating({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={16}
                    className={star <= rating ? "text-amber-400 fill-amber-400" : "text-slate-200"}
                />
            ))}
            <span className="ml-1 text-sm font-bold text-slate-800">{rating}/5</span>
        </div>
    );
}

export default function ContratoDetalleModal({ isOpen, onClose, contrato, loading, acciones, onDownloadPdf }: ContratoDetalleModalProps) {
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
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            aria-labelledby="contrato-detalle-titulo"
        >
            <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={onClose} />
            <div className="bg-white rounded-2xl shadow-xl border border-[#E2E8F0] w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] shrink-0">
                    <div>
                        <h2 id="contrato-detalle-titulo" className="text-xl font-bold text-slate-900">Detalle del Contrato</h2>
                        {contrato?.codigo_unico && (
                            <p className="text-sm text-slate-500 mt-0.5 font-mono">{contrato.codigo_unico}</p>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {onDownloadPdf && contrato && (
                            <button
                                type="button"
                                onClick={() => onDownloadPdf(contrato.id, `contrato_${contrato.codigo_unico || contrato.id}.pdf`)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0066FF] rounded-lg hover:bg-[#0052CC] transition-colors"
                                title="Descargar PDF"
                            >
                                <Download size={15} /> Descargar PDF
                            </button>
                        )}
                        <button type="button" onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors">
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="py-14 flex justify-center"><Loader2 className="animate-spin text-[#0066FF]" size={32} /></div>
                    ) : contrato && (
                        <div className="space-y-6">
                            {/* Estado badge */}
                            <div className="flex items-center justify-between">
                                <StatusBadge status={contrato.estado} />
                                
                                {contrato.empresa_logo && (
                                    <img src={contrato.empresa_logo} alt="Logo" className="h-10 w-10 object-contain rounded-lg border border-[#E2E8F0]" />
                                )}
                            </div>

                            {/* Información del Contrato */}
                            <div>
                                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Información del Contrato</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                                    {contrato.egresado_nombre !== undefined && (
                                        <DetailRow label="Egresado">{contrato.egresado_nombre || "—"}</DetailRow>
                                    )}
                                    {contrato.egresado_email !== undefined && (
                                        <DetailRow label="Email Egresado">{contrato.egresado_email || "—"}</DetailRow>
                                    )}
                                    {contrato.empresa_razon_social !== undefined && (
                                        <DetailRow label="Empresa">{contrato.empresa_razon_social || "—"}</DetailRow>
                                    )}
                                    {contrato.empresa_email_contacto !== undefined && (
                                        <DetailRow label="Email Contacto">{contrato.empresa_email_contacto || "—"}</DetailRow>
                                    )}
                                    <DetailRow label="Fecha Oferta">{contrato.fecha_oferta ? new Date(contrato.fecha_oferta).toLocaleDateString() : "—"}</DetailRow>
                                    <DetailRow label="Modalidad">{contrato.modalidad_contrato || contrato.modalidad || "—"}</DetailRow>
                                    <DetailRow label="Cargo">{contrato.cargo || "—"}</DetailRow>
                                    {contrato.fecha_inicio && (
                                        <DetailRow label="Fecha Inicio">{new Date(contrato.fecha_inicio).toLocaleDateString()}</DetailRow>
                                    )}
                                    {contrato.fecha_fin && (
                                        <DetailRow label="Fecha Fin">{new Date(contrato.fecha_fin).toLocaleDateString()}</DetailRow>
                                    )}
                                    {contrato.fecha_respuesta_egresado && (
                                        <DetailRow label="Fecha Respuesta">{new Date(contrato.fecha_respuesta_egresado).toLocaleDateString()}</DetailRow>
                                    )}
                                    {contrato.motivo_rechazo_egresado && (
                                        <div className="col-span-2">
                                            <DetailRow label="Motivo Rechazo"><span className="text-red-600 font-medium">{contrato.motivo_rechazo_egresado}</span></DetailRow>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="border-b border-[#E2E8F0]" />

                            {/* Plazo de respuesta */}
                            {contrato.estado === "pendiente" && contrato.fecha_limite_respuesta && (
                                <div className={`rounded-xl p-4 border-l-4 ${(contrato.dias_restantes ?? 0) <= 2 ? "border-l-red-400 bg-red-50/50 border border-red-100" : (contrato.dias_restantes ?? 0) <= 4 ? "border-l-amber-400 bg-amber-50/50 border border-amber-100" : "border-l-emerald-400 bg-emerald-50/50 border border-emerald-100"}`}>
                                    <p className="text-[11px] text-slate-500 font-semibold uppercase mb-1">Plazo de respuesta</p>
                                    <div className="flex items-center gap-2">
                                        <Clock className={`w-5 h-5 ${(contrato.dias_restantes ?? 0) <= 2 ? "text-red-500" : (contrato.dias_restantes ?? 0) <= 4 ? "text-amber-500" : "text-emerald-500"}`} />
                                        <div>
                                            <p className={`text-sm font-semibold ${(contrato.dias_restantes ?? 0) <= 2 ? "text-red-700" : (contrato.dias_restantes ?? 0) <= 4 ? "text-amber-700" : "text-emerald-700"}`}>
                                                {(contrato.dias_restantes ?? 0) > 0
                                                    ? `${contrato.dias_restantes} día${contrato.dias_restantes !== 1 ? "s" : ""} restante${contrato.dias_restantes !== 1 ? "s" : ""}`
                                                    : "Vence hoy"}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                Fecha límite: {new Date(contrato.fecha_limite_respuesta).toLocaleDateString("es-CO", {
                                                    year: "numeric", month: "long", day: "numeric"
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {contrato.estado === "expirado" && (
                                <div className="rounded-xl p-4 bg-slate-50 border border-[#E2E8F0] border-l-4 border-l-slate-400">
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-slate-400" />
                                        <p className="text-sm text-slate-500">
                                            Esta oferta expiró{contrato.fecha_limite_respuesta ? ` el ${new Date(contrato.fecha_limite_respuesta).toLocaleDateString("es-CO", {
                                                year: "numeric", month: "long", day: "numeric"
                                            })}` : ""} por falta de respuesta.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="border-b border-[#E2E8F0]" />

                            {/* Detalles de la Convocatoria */}
                            <div>
                                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Detalles de la Convocatoria</h3>
                                <div className="space-y-3">
                                    <DetailRow label="Título"><span className="font-medium text-slate-800">{contrato.convocatoria_titulo || "—"}</span></DetailRow>
                                    {contrato.convocatoria_descripcion && (
                                        <div>
                                            <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Descripción</p>
                                            <p className="text-sm text-slate-600 whitespace-pre-wrap mt-1">{contrato.convocatoria_descripcion}</p>
                                        </div>
                                    )}
                                    {contrato.convocatoria_requisitos && (
                                        <div>
                                            <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Requisitos</p>
                                            <p className="text-sm text-slate-600 whitespace-pre-wrap mt-1">{contrato.convocatoria_requisitos}</p>
                                        </div>
                                    )}
                                    {contrato.convocatoria_funciones && (
                                        <div>
                                            <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Funciones</p>
                                            <p className="text-sm text-slate-600 whitespace-pre-wrap mt-1">{contrato.convocatoria_funciones}</p>
                                        </div>
                                    )}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                                        {contrato.salario_min !== undefined && contrato.salario_max !== undefined && (
                                            <div className="p-3 bg-slate-50 rounded-xl border border-[#E2E8F0]">
                                                <p className="text-[11px] text-slate-500 font-semibold uppercase">Salario</p>
                                                <p className="text-sm font-medium text-slate-800">${contrato.salario_min?.toLocaleString('es-CO')} - ${contrato.salario_max?.toLocaleString('es-CO')}</p>
                                            </div>
                                        )}
                                        {contrato.tipo_contrato_convocatoria && (
                                            <div className="p-3 bg-slate-50 rounded-xl border border-[#E2E8F0]">
                                                <p className="text-[11px] text-slate-500 font-semibold uppercase">Tipo Contrato</p>
                                                <p className="text-sm text-slate-700 capitalize">{contrato.tipo_contrato_convocatoria.replace(/_/g, " ")}</p>
                                            </div>
                                        )}
                                        {contrato.ubicacion && (
                                            <div className="p-3 bg-slate-50 rounded-xl border border-[#E2E8F0]">
                                                <p className="text-[11px] text-slate-500 font-semibold uppercase">Ubicación</p>
                                                <p className="text-sm text-slate-700">{contrato.ubicacion}</p>
                                            </div>
                                        )}
                                        {contrato.vacantes !== undefined && (
                                            <div className="p-3 bg-slate-50 rounded-xl border border-[#E2E8F0]">
                                                <p className="text-[11px] text-slate-500 font-semibold uppercase">Vacantes</p>
                                                <p className="text-sm text-slate-700">{contrato.vacantes}</p>
                                            </div>
                                        )}
                                    </div>
                                    {contrato.categorias_nombres && contrato.categorias_nombres.length > 0 && (
                                        <div className="mt-2">
                                            <p className="text-[11px] text-slate-500 font-semibold uppercase mb-1">Categorías</p>
                                            <div className="flex flex-wrap gap-1">
                                                {contrato.categorias_nombres.map((cat, i) => (
                                                    <span key={i} className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium border border-blue-200">{cat}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="border-b border-[#E2E8F0]" />

                            {/* Evaluación */}
                            {contrato.evaluacion && (
                                <div>
                                    <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Evaluación de Desempeño</h3>
                                    <StarRating rating={contrato.evaluacion.calificacion || 0} />
                                    {contrato.evaluacion.comentarios && (
                                        <div className="mt-3">
                                            <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Comentario</p>
                                            <p className="text-sm text-slate-600 mt-1">{contrato.evaluacion.comentarios}</p>
                                        </div>
                                    )}
                                    <p className="text-xs text-slate-400 mt-2">{contrato.evaluacion.fecha ? new Date(contrato.evaluacion.fecha).toLocaleDateString() : ""}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                {acciones && (
                    <div className="flex items-center gap-3 px-6 py-4 border-t border-[#E2E8F0] shrink-0">
                        {acciones}
                    </div>
                )}
            </div>
        </div>
    );
}
