import React, { useState, useRef } from "react";
import { FileText, CheckCircle, XCircle, Eye, Mail, Phone, Star, Loader2, Sparkles, Info, Brain } from "lucide-react";
import { empresaApi, PostulacionEmpresa, ContactCanal } from "@/lib/empresaApi";
import { sileo } from "sileo";
import Link from "next/link";

interface PostulanteRowProps {
    post: PostulacionEmpresa;
    isHiring: boolean;
    onIniciarContratacion: () => void;
    onRechazar: () => void;
    onContratarDirecto?: () => void;
    contratoData: { cargo: string; fechaInicio: string };
    onContratoChange: (updates: Partial<{ cargo: string; fechaInicio: string }>) => void;
    onConfirmarContrato: () => void;
    onCancelarContratacion: () => void;
    isSelected: boolean;
    onSelect: () => void;
    isPinned: boolean;
    onTogglePinned: () => void;
    onRefresh?: () => void;
    onOpenHv: (payload: { url: string; nombre: string }) => void;
    isInhabilitado?: boolean;
    seleccionCerrada?: boolean;
}

/**
 * Componente principal que representa una fila en la tabla de postulantes.
 * Refactorizado para cumplir con estándares de arquitectura (componentes pequeños).
 */
export function PostulanteRow(props: PostulanteRowProps) {
    const { post, isSelected, isInhabilitado = false } = props;
    const esConsiderado = String(post.estado).toUpperCase() === "CONSIDERADO";

    return (
        <tr
            className={`group transition-all duration-200 ${
                isInhabilitado
                    ? "opacity-55 bg-surface-muted/50"
                    : isSelected
                        ? "bg-[var(--nav-active-bg)] hover:bg-[var(--nav-hover-bg)]"
                        : esConsiderado
                            ? "bg-[var(--success-bg)]"
                            : "hover:bg-[var(--nav-hover-bg)]"
            }`}
        >
            <PostulanteRowCells {...props} />
        </tr>
    );
}

/**
 * Contenido de celdas (<td/>) para una fila de postulante.
 * Útil para virtualización con TableVirtuoso (donde el <tr> lo controla el contenedor).
 */
export function PostulanteRowCells(props: PostulanteRowProps) {
    const { post, isSelected, onSelect, isInhabilitado = false } = props;

    return (
        <>
            <td className="px-3 py-2.5 w-12 text-xs">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={onSelect}
                    disabled={isInhabilitado}
                    className="rounded border-gray-500 text-primary-blue focus:ring-2 focus:ring-[var(--ring-color)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                />
            </td>

            {/* Candidato */}
            <PostulanteInfo {...props} />

            {/* IA Matchmaking Score */}
            <PostulanteIAMatch post={post} />

            {/* Estado */}
            <PostulanteStatus estado={String(post.estado)} />

            {/* Fecha */}
            <td className="px-3 py-2.5 text-xs border-b border-gray-500">
                <span className="text-gray-600">
                    {new Date(post.fecha_postulacion).toLocaleDateString("es-ES", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                    })}
                </span>
            </td>

            {/* Documentos (CV) */}
            <PostulanteDocs {...props} />

            {/* Contacto */}
            <PostulanteContact {...props} />

            {/* Acciones Finales */}
            <PostulanteActions {...props} />
        </>
    );
}

// ─── SUBCOMPONENTES INTERNOS ──────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5" title={`${rating} de 5 estrellas`}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={12}
                    className={star <= rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}
                />
            ))}
        </div>
    );
}

function PostulanteIAMatch({ post }: { post: PostulacionEmpresa }) {
    const [showAnalysis, setShowAnalysis] = useState(false);
    const [showCvAnalysis, setShowCvAnalysis] = useState(false);
    const [analysisPos, setAnalysisPos] = useState({ top: 0, left: 0 });
    const [cvAnalysisPos, setCvAnalysisPos] = useState({ top: 0, left: 0 });
    const analysisBtnRef = useRef<HTMLButtonElement>(null);
    const cvBtnRef = useRef<HTMLButtonElement>(null);
    const score = post.ai_match_score;
    const analysis = post.ai_match_analysis;
    const estrellas = post.ranking_estrellas;
    const cvAnalisis = post.cv_analisis;

    const handleAnalysisToggle = () => {
        if (!showAnalysis && analysisBtnRef.current) {
            const rect = analysisBtnRef.current.getBoundingClientRect();
            setAnalysisPos({ top: rect.bottom + 4, left: rect.left - 260 });
        }
        setShowAnalysis(!showAnalysis);
    };

    const handleCvAnalysisToggle = () => {
        if (!showCvAnalysis && cvBtnRef.current) {
            const rect = cvBtnRef.current.getBoundingClientRect();
            setCvAnalysisPos({ top: rect.bottom + 4, left: rect.left - 290 });
        }
        setShowCvAnalysis(!showCvAnalysis);
    };

    return (
        <td className="px-3 py-2.5 text-xs border-b border-gray-500">
            <div className="flex flex-col items-start gap-1.5">
                {/* AI Match Score */}
                <div className="flex items-center gap-2">
                    {score !== undefined && score !== null ? (
                        <div className={`px-2 py-0.5 rounded-lg border font-bold text-[11px] ${
                            score >= 80 ? "text-emerald-600 bg-emerald-50 border-emerald-100" :
                            score >= 50 ? "text-amber-600 bg-amber-50 border-amber-100" :
                            "text-rose-600 bg-rose-50 border-rose-100"
                        }`}>
                            {score}%
                        </div>
                    ) : (
                        <div className="flex items-center gap-1 opacity-40">
                            <Sparkles size={12} className="text-gray-400" />
                            <span className="text-[10px] font-bold text-gray-400">—</span>
                        </div>
                    )}
                    {analysis && (
                        <button
                            ref={analysisBtnRef}
                            type="button"
                            onClick={handleAnalysisToggle}
                            className="p-0.5 text-blue-500 hover:bg-blue-50 rounded transition-colors"
                            title="Ver análisis de matching"
                        >
                            <Info size={12} />
                        </button>
                    )}
                </div>

                {/* Ranking Estrellas (CV) */}
                {estrellas !== undefined && estrellas !== null && (
                    <div className="flex items-center gap-1.5">
                        <StarRating rating={estrellas} />
                        {cvAnalisis && (
                            <button
                                ref={cvBtnRef}
                                type="button"
                                onClick={handleCvAnalysisToggle}
                                className="p-0.5 text-violet-500 hover:bg-violet-50 rounded transition-colors"
                                title="Ver análisis del CV"
                            >
                                <Brain size={12} />
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Tooltip: Análisis de Matching (fixed position, outside table overflow) */}
            {showAnalysis && analysis && (
                <div
                    style={{ position: 'fixed', top: analysisPos.top, left: analysisPos.left, zIndex: 9999 }}
                    className="w-72 max-w-[calc(100vw-1rem)] bg-white rounded-xl shadow-2xl border border-blue-100 p-4 animate-in fade-in zoom-in duration-200"
                >
                    <div className="flex items-center gap-2 mb-3 text-blue-700">
                        <Sparkles size={16} className="fill-current" />
                        <h4 className="font-bold text-sm uppercase tracking-wider">Match IA</h4>
                    </div>

                    <div className="space-y-3">
                        <div>
                            <span className="text-[10px] font-bold text-emerald-600 block mb-1 uppercase">Puntos Fuertes</span>
                            <ul className="text-xs text-gray-600 list-disc list-inside space-y-0.5">
                                {analysis.puntos_fuertes?.map((p, i) => <li key={i}>{p}</li>)}
                            </ul>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold text-rose-600 block mb-1 uppercase">Brechas</span>
                            <ul className="text-xs text-gray-600 list-disc list-inside space-y-0.5">
                                {analysis.brechas?.map((b, i) => <li key={i}>{b}</li>)}
                            </ul>
                        </div>

                        {analysis.recomendacion && (
                            <div className="pt-2 border-t border-gray-100">
                                <p className="text-xs text-gray-700 italic leading-relaxed">
                                    "{analysis.recomendacion}"
                                </p>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowAnalysis(false)}
                        className="mt-4 w-full py-1.5 bg-gray-50 text-gray-500 text-[10px] font-bold rounded-lg hover:bg-gray-100"
                    >
                        CERRAR
                    </button>
                </div>
            )}

            {/* Tooltip: Análisis de CV (fixed position, outside table overflow) */}
            {showCvAnalysis && cvAnalisis && (
                <div
                    style={{ position: 'fixed', top: cvAnalysisPos.top, left: cvAnalysisPos.left, zIndex: 9999 }}
                    className="w-80 max-w-[calc(100vw-1rem)] bg-white rounded-xl shadow-2xl border border-violet-100 p-4 animate-in fade-in zoom-in duration-200"
                >
                    <div className="flex items-center gap-2 mb-3 text-violet-700">
                        <Brain size={16} />
                        <h4 className="font-bold text-sm uppercase tracking-wider">Análisis CV vs Vacante</h4>
                    </div>

                    {cvAnalisis.habilidades_detectadas?.length > 0 && (
                        <div className="mb-3">
                            <span className="text-[10px] font-bold text-blue-600 block mb-1 uppercase">Habilidades Detectadas</span>
                            <div className="flex flex-wrap gap-1">
                                {cvAnalisis.habilidades_detectadas.map((h, i) => (
                                    <span key={i} className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-medium">{h}</span>
                                ))}
                            </div>
                        </div>
                    )}

                    {cvAnalisis.puntos_fuertes && cvAnalisis.puntos_fuertes.length > 0 && (
                        <div className="mb-3">
                            <span className="text-[10px] font-bold text-emerald-600 block mb-1 uppercase">Fortalezas</span>
                            <ul className="text-xs text-gray-600 list-disc list-inside space-y-0.5">
                                {cvAnalisis.puntos_fuertes.map((p, i) => <li key={i}>{p}</li>)}
                            </ul>
                        </div>
                    )}

                    {cvAnalisis.brechas && cvAnalisis.brechas.length > 0 && (
                        <div className="mb-3">
                            <span className="text-[10px] font-bold text-rose-600 block mb-1 uppercase">Brechas</span>
                            <ul className="text-xs text-gray-600 list-disc list-inside space-y-0.5">
                                {cvAnalisis.brechas.map((b, i) => <li key={i}>{b}</li>)}
                            </ul>
                        </div>
                    )}

                    {cvAnalisis.recomendacion && (
                        <div className="pt-2 border-t border-gray-100">
                            <p className="text-xs text-gray-700 italic leading-relaxed">
                                "{cvAnalisis.recomendacion}"
                            </p>
                        </div>
                    )}

                    {cvAnalisis.analizado_por && (
                        <div className="mt-2 text-[9px] text-gray-400 uppercase tracking-wider">
                            Analizado por: {cvAnalisis.analizado_por}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setShowCvAnalysis(false)}
                        className="mt-3 w-full py-1.5 bg-gray-50 text-gray-500 text-[10px] font-bold rounded-lg hover:bg-gray-100"
                    >
                        CERRAR
                    </button>
                </div>
            )}
        </td>
    );
}

function PostulanteInfo({ post, isPinned, onTogglePinned }: PostulanteRowProps) {
    const initials = (post.egresado_nombre || "?")
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase();

    return (
        <td className="px-3 py-2.5 text-xs border-b border-gray-500">
            <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-linear-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                    {initials}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                            {post.egresado_nombre}
                        </p>
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onTogglePinned(); }}
                            className={`shrink-0 p-1 rounded-full transition-colors ${
                                isPinned
                                    ? "bg-amber-50 text-amber-600 hover:bg-amber-100"
                                    : "bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            }`}
                            title={isPinned ? "Desfijar" : "Fijar"}
                        >
                            <Star size={12} className={isPinned ? "fill-current" : undefined} />
                        </button>
                    </div>
                </div>
            </div>
        </td>
    );
}

function PostulanteStatus({ estado }: { estado: string }) {
    const getStyles = (est: string) => {
        switch (est.toUpperCase()) {
            case "CONSIDERADO": return "bg-blue-100 text-blue-700 border-blue-200";
            case "RECHAZADO": return "bg-red-100 text-red-700 border-red-200";
            case "CONTRATADO": return "bg-emerald-100 text-emerald-700 border-emerald-200";
            case "NO_CONTRATADO": return "bg-orange-100 text-orange-700 border-orange-200";
            case "CANCELADO": return "bg-gray-100 text-gray-500 border-gray-200";
            case "CONTRATO_PENDIENTE": return "bg-sky-100 text-sky-700 border-sky-200";
            case "CONTRATO_ACEPTADO": return "bg-emerald-100 text-emerald-700 border-emerald-200";
            case "CONTRATO_RECHAZADO": return "bg-red-100 text-red-700 border-red-200";
            default: return "bg-amber-100 text-amber-700 border-amber-200";
        }
    };

    const getIcon = (est: string) => {
        switch (est.toUpperCase()) {
            case "CONTRATADO": return "✓ ";
            case "CONTRATO_ACEPTADO": return "✓ ";
            case "CONSIDERADO": return "→ ";
            case "RECHAZADO": return "✗ ";
            case "CONTRATO_RECHAZADO": return "✗ ";
            case "NO_CONTRATADO": return "✗ ";
            case "CANCELADO": return "— ";
            default: return "";
        }
    };

    const getLabel = (est: string) => {
        switch (est.toUpperCase()) {
            case "CONSIDERADO": return "Considerado";
            case "NO_CONTRATADO": return "No Contratado";
            case "CONTRATO_PENDIENTE": return "Oferta enviada";
            case "CONTRATO_ACEPTADO": return "Contrato aceptado";
            case "CONTRATO_RECHAZADO": return "Contrato rechazado";
            default: return est;
        }
    };

    return (
        <td className="px-3 py-2.5 text-xs border-b border-gray-500">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStyles(estado)}`}>
                {getIcon(estado)}
                {getLabel(estado)}
            </span>
        </td>
    );
}

function PostulanteDocs({ post, onOpenHv, onRefresh }: PostulanteRowProps) {
    const [loading, setLoading] = useState(false);
    const hvDoc = post.documentos?.find((d) => d.campo_requerido === "cv") || null;
    const hasCv = !!(post.cv_url || post.perfil_cv_url || hvDoc?.ruta);

    const getCvUrl = () => {
        if (post.cv_url) return post.cv_url;
        return hvDoc?.ruta || "";
    };

    const handleOpenHv = async () => {
        if (loading) return;
        setLoading(true);
        try {
            // Determinar la URL del CV con la jerarquía:
            // 1. Si el egresado subió explícitamente un CV para esta postulación → úsalo
            // 2. Si no, usa el CV del perfil (siempre actualizado)
            // 3. Si no hay nada, informar
            let ruta = "";
            let nombre = post.egresado_nombre || "";

            if (post.cv_explicitly_uploaded && post.cv_url) {
                // El egresado subió un CV específico para esta postulación
                ruta = post.cv_url;
            } else {
                // Obtener el CV del perfil (default, siempre actualizado)
                const perfil = await empresaApi.getPerfilEgresado(post.egresado_id);
                ruta = String(perfil?.cv_url ?? "").trim();
                if (!nombre) {
                    const n = String(perfil?.nombres || perfil?.nombre || "").trim();
                    const a = String(perfil?.apellidos || perfil?.apellido || "").trim();
                    nombre = `${n} ${a}`.trim();
                }
            }

            if (!ruta) {
                sileo.info({ description: "El egresado aún no ha subido su Hoja de Vida." });
                return;
            }

            try { await empresaApi.marcarCvVisto(post.id); } catch { /* ignore */ }
            onOpenHv({ url: ruta, nombre: nombre || "" });
            onRefresh?.();
        } catch (e) {
            sileo.error({ description: "Error al abrir CV." });
        } finally {
            setLoading(false);
        }
    };

    return (
        <td className="px-3 py-2.5 text-xs border-b border-gray-500">
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={handleOpenHv}
                    disabled={loading}
                    className={`inline-flex items-center justify-center h-8 w-8 rounded-lg border transition ${
                        hasCv ? "border-blue-300 bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-200" : "border-gray-200 bg-gray-100 text-gray-400"
                    }`}
                    title={hasCv ? `Ver Hoja de Vida — ${post.egresado_nombre}` : "Sin HV cargada"}
                >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                </button>
            </div>
        </td>
    );
}

function PostulanteContact({ post }: PostulanteRowProps) {
    const [loading, setLoading] = useState<ContactCanal | null>(null);
    const estado = String(post.estado || "").toLowerCase();
    // Email always available; WhatsApp requires estado not "postulado"
    const disabledWpp = estado === "postulado" || loading !== null;

    const handleEmail = async () => {
        setLoading("email");
        try {
            const res = await empresaApi.contactarPostulacion(post.id, "email");
            if (res.dato_contacto) {
                await navigator.clipboard.writeText(res.dato_contacto);
                sileo.success({ description: `Correo copiado: ${res.dato_contacto}` });
            }
        } catch {
            sileo.info({ description: "Correo no disponible para este candidato." });
        } finally {
            setLoading(null);
        }
    };

    const handleWhatsApp = async () => {
        setLoading("whatsapp");
        try {
            const res = await empresaApi.contactarPostulacion(post.id, "whatsapp");
            let tel = String(res.dato_contacto).replace(/\D/g, "");
            if (tel.startsWith("57") && tel.length > 10) tel = tel.slice(2);
            window.open(`https://wa.me/57${tel}?text=${encodeURIComponent("Hola, te contactamos desde la empresa.")}`, "_blank");
        } catch {
            sileo.info({ description: "Teléfono no disponible para este candidato." });
        } finally {
            setLoading(null);
        }
    };

    return (
        <td className="px-3 py-2.5 text-xs border-b border-gray-500">
            <div className="inline-flex items-center gap-2">
                <button
                    type="button"
                    onClick={handleEmail}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center text-blue-600 hover:bg-blue-50 transition-colors"
                    title="Copiar correo electrónico"
                >
                    {loading === "email" ? <Loader2 size={12} className="animate-spin" /> : <Mail size={12} />}
                </button>
                <button
                    type="button"
                    onClick={handleWhatsApp}
                    disabled={disabledWpp}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-40"
                    title="Abrir WhatsApp Web"
                >
                    {loading === "whatsapp" ? <Loader2 size={12} className="animate-spin" /> : <Phone size={12} />}
                </button>
            </div>
        </td>
    );
}

function PostulanteActions({ 
    post, isHiring, onRechazar, onIniciarContratacion, onContratarDirecto,
    contratoData, onContratoChange, onConfirmarContrato, onCancelarContratacion,
    isInhabilitado = false,
    seleccionCerrada = false,
}: PostulanteRowProps) {
    const estado = String(post.estado || "").toLowerCase();
    const isFinal = estado === "rechazado" || estado === "contratado" || estado === "ofertado" || estado === "contrato_aceptado" || estado === "contrato_rechazado" || estado === "no_contratado";
    const canHire = !isFinal && estado === "considerado" && seleccionCerrada;
    const canHireDirect = canHire && !!onContratarDirecto;

    const egresadoIdString = typeof post.egresado_id === 'object' ? ((post.egresado_id as any).id || (post.egresado_id as any)._id || "") : post.egresado_id;

    if (isInhabilitado) {
        return (
            <td className="px-3 py-2.5 text-right text-xs border-b border-gray-500">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-surface-strong text-muted-foreground border border-gray-500">
                    Solo lectura
                </span>
            </td>
        );
    }

    return (
        <td className="px-3 py-2.5 text-right text-xs border-b border-gray-500">
            <div className="flex items-center justify-end gap-2">
                <Link
                    href={`/dashboard/empresa/egresados/${egresadoIdString}?postulacionId=${post.id}`}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center text-gray-600 hover:bg-gray-50"
                    title="Ver Perfil"
                >
                    <Eye size={14} />
                </Link>
                <button
                    type="button"
                    onClick={onRechazar}
                    disabled={isFinal}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center text-red-500 hover:bg-red-50 disabled:opacity-40"
                    title="Rechazar"
                >
                    <XCircle size={14} />
                </button>
                {canHireDirect && (
                    <button
                        type="button"
                        onClick={onContratarDirecto}
                        className="h-8 w-8 rounded-lg border flex items-center justify-center text-emerald-600 hover:bg-emerald-50 border-emerald-300"
                        title="Contratar"
                    >
                        <CheckCircle size={14} />
                    </button>
                )}
            </div>
        </td>
    );
}
