"use client";

import { MessageSquare, Building2 } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import { OfertaDetalle } from "@/app/bolsa-de-empleo/components/OfertaDetalle";
import type { Convocatoria } from "@/lib/types";

interface AdminConvocatoriaDetailModalProps {
    detalle: Record<string, any> | null;
    loading?: boolean;
    onClose: () => void;
}

function normalizeAdminConv(d: Record<string, any>): Convocatoria {
    const empresa = d.empresa || {};
    return {
        id: d.id || "",
        titulo: d.titulo || "",
        descripcion: d.descripcion || "",
        requisitos: d.requisitos || "",
        funciones: d.funciones || "",
        salario_min: d.salario_min,
        salario_max: d.salario_max,
        salario_visible: d.salario_visible !== false,
        modalidad: d.modalidad || "presencial",
        tipo_contrato: d.tipo_contrato || "",
        ubicacion: d.ubicacion || empresa.ciudad || "",
        ciudad: d.ubicacion || empresa.ciudad || "",
        vacantes: d.vacantes || 1,
        fecha_cierre: d.fecha_cierre,
        estado: d.estado || "pendiente",
        empresa_nombre: empresa.razon_social || "",
        empresa_logo: empresa.logo || "",
        categorias_nombres: d.categorias_nombres || [],
        categorias_ids: d.categorias_ids || [],
        flyer_path: d.flyer_path,
        total_postulaciones: d.total_postulaciones || 0,
        created_at: d.created_at || new Date().toISOString(),
    };
}

const standardKeys = new Set([
    "id", "_id", "empresa_id", "titulo", "descripcion", "requisitos", "funciones",
    "salario_min", "salario_max", "salario_visible", "modalidad", "tipo_contrato",
    "ciudad", "ubicacion", "vacantes", "categorias_ids", "categorias_nombres", "flyer_path",
    "flyer_public_id", "analisis_resultado", "nivel_riesgo_global", "requiere_revision_manual",
    "timestamp_analisis", "analizado_por", "estado", "motivo_rechazo", "observaciones_admin",
    "aprobada_por", "aprobada_at", "fecha_cierre", "fecha_publicacion", "campos_requeridos",
    "total_postulaciones", "vistas", "edit_count", "last_edited_at", "is_active",
    "created_at", "updated_at", "empresa", "total_considerados", "total_contratados",
    "seleccion_cerrada", "seleccion_finalizada",
]);

function estadoSeleccionLabel(d: Record<string, any>): string {
    if (d.seleccion_finalizada) return "Selección finalizada";
    if (d.seleccion_cerrada) return "Selección cerrada";
    return "En proceso";
}

function getExtraFields(d: Record<string, any>): [string, any][] {
    return Object.entries(d).filter(([key, value]) =>
        !standardKeys.has(key) &&
        value !== null &&
        value !== undefined &&
        value !== "" &&
        typeof value !== "object"
    );
}

export default function AdminConvocatoriaDetailModal({ detalle, loading, onClose }: AdminConvocatoriaDetailModalProps) {
    if (loading) {
        return (
            <ModalShell open onClose={onClose} maxWidth="6xl">
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                    <div className="size-10 border-2 border-primary-blue border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-400 text-xs font-medium tracking-widest uppercase">Cargando detalles...</p>
                </div>
            </ModalShell>
        );
    }

    if (!detalle) return null;

    const d = detalle as Record<string, any>;
    const convNormalized = normalizeAdminConv(d);
    const extraFields = getExtraFields(d);
    const isExpired = convNormalized.fecha_cierre && new Date(convNormalized.fecha_cierre) < new Date();

    return (
        <ModalShell open onClose={onClose} maxWidth="6xl" title={d.titulo}>
            <div className="space-y-6">
                {isExpired && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                        <div className="size-10 bg-red-100 rounded-full flex items-center justify-center text-red-600 shrink-0">
                            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                        </div>
                        <div>
                            <h4 className="font-bold text-sm text-red-900">Plazo de convocatoria vencido</h4>
                            <p className="text-xs text-red-700">Esta convocatoria cerró el {new Date(convNormalized.fecha_cierre!).toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" })}.</p>
                        </div>
                    </div>
                )}
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                    <OfertaDetalle
                        conv={convNormalized}
                        loading={false}
                        inModal
                        onClose={onClose}
                        readOnly
                    />
                </div>

                <div className="border-t border-gray-200 pt-6 space-y-6">
                    {d.estado === "aprobada" && (
                        <div>
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Estadísticas</h4>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="bg-white p-3 rounded-lg border border-gray-200">
                                    <p className="text-lg font-bold text-primary-blue">{d.vistas || 0}</p>
                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tight">Vistas</p>
                                </div>
                                <div className="bg-white p-3 rounded-lg border border-gray-200">
                                    <p className="text-lg font-bold text-primary-blue">{d.total_postulaciones || 0}</p>
                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tight">Postulaciones</p>
                                </div>
                                <div className="bg-white p-3 rounded-lg border border-gray-200">
                                    <p className="text-lg font-bold text-orange-500">{d.total_considerados || 0}</p>
                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tight">Considerados</p>
                                </div>
                                <div className="bg-white p-3 rounded-lg border border-gray-200">
                                    <p className="text-lg font-bold text-emerald-600">{d.total_contratados || 0}</p>
                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tight">Contratados</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {d.observaciones_admin && (
                        <div className="p-4 bg-amber-50 rounded-lg border border-amber-100">
                            <div className="flex items-center gap-2 text-amber-700 mb-2">
                                <MessageSquare size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Observaciones Admin</span>
                            </div>
                            <p className="text-xs text-amber-900/70 italic leading-relaxed">{d.observaciones_admin}</p>
                        </div>
                    )}

                    <div>
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-3">Estado de selección</h4>
                        <p className="text-sm text-gray-700 font-medium">
                            {estadoSeleccionLabel(d)}
                        </p>
                    </div>

                    {extraFields.length > 0 && (
                        <div>
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-3">Información Adicional</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                                {extraFields.map(([key, value]) => (
                                    <div key={key}>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{key.replace(/_/g, " ")}</p>
                                        <p className="text-sm text-gray-700 font-medium">{String(value)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </ModalShell>
    );
}
