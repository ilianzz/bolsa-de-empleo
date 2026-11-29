// IMPORTACIONES
"use client";
import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { MapPinIcon, Briefcase, Clock, Users, X, DollarSign, GraduationCap, Target, Share2 } from "lucide-react";
import { Convocatoria } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { egresadoApi } from "@/lib/egresadoApi";
import { publicApi } from "@/lib/publicApi";
import { EmpresaLogo } from "./OfertaCard";
import { OfertaDetalleContent, OfertaSaveButton, ModalityBadge, ContratoBadge, CategoriaBadge } from "./OfertaDetalleContent";

// Hook de guardado
function useGuardado(convId?: string) {
    const { user, isAuthenticated } = useAuth();
    const isEgresado = isAuthenticated && user?.rol === "egresado";

    const [guardado, setGuardado] = useState(false);
    const [guardando, setGuardando] = useState(false);

    const toggleGuardado = async () => {
        if (!convId || !isEgresado) return;
        setGuardando(true);
        try {
            if (guardado) {
                await egresadoApi.quitarGuardado(convId);
                setGuardado(false);
            } else {
                await egresadoApi.guardarConvocatoria(convId);
                setGuardado(true);
            }
        } finally {
            setGuardando(false);
        }
    };

    return { guardado, guardando, toggleGuardado, isEgresado };
}

// COMPONENTE PRINCIPAL
export function OfertaDetalle({
    conv,
    loading,
    isMobile = false,
    inModal = false,
    onClose,
    onPostularse,
    customCtas,
    readOnly = false,
}: {
    conv: Convocatoria | null;
    loading: boolean;
    isMobile?: boolean;
    inModal?: boolean;
    onClose?: () => void;
    onPostularse?: (convId: string) => Promise<boolean>;
    customCtas?: React.ReactNode;
    readOnly?: boolean;
}) {

    const t = (key: string, opts?: Record<string, any>) => {
        const map: Record<string, string> = {
            "loadingDetails": "Cargando detalles...",
            "vacancyDetail": "Detalle de la vacante",
            "emptyDetail": "Encuentra tu próximo paso",
            "emptyDetailDesc": "Selecciona una vacante para explorar todos los detalles",
            "company": "Empresa",
            "vacancyCount": "{count} vacante(s)",
            "applied": "Ya Postulado",
            "notAvailable": "No disponible",
            "expired": "Plazo vencido",
            "apply": "Postularme",
            "save": "Guardar",
            "saved": "Guardado",
            "salary": "Salario",
            "closingDate": "Cierre de convocatoria",
            "description": "Descripción",
            "requirements": "Requisitos",
            "functions": "Funciones",
            "similarJobs": "Empleos similares",
            "remote": "Remoto",
            "onsite": "Presencial",
            "hybrid": "Híbrido"
        };
        let str = map[key] || key;
        if (opts) {
            for (const [k,v] of Object.entries(opts)) {
                str = str.replace(`{${k}}`, String(v));
            }
        }
        return str;
    };
    const c = (key: string) => {
        const map: Record<string, string> = {
            "close": "Cerrar",
            "loading": "Cargando..."
        };
        return map[key] || key;
    };

    const { isAuthenticated, user } = useAuth();
    const isEgresado = isAuthenticated && user?.rol === "egresado";
    const router = useRouter();

    const nowRef = useRef(new Date());

    const isExpired = useMemo(() => {
        if (!conv?.fecha_cierre) return false;
        return new Date(conv.fecha_cierre) < nowRef.current;
    }, [conv?.fecha_cierre]);

    const puedePostularse = conv?.estado === "aprobada" && !conv?.ya_postulado &&
        (!conv?.fecha_cierre || !isExpired);

    const handlePostularse = useCallback(() => {
        if (!conv?.id) return;
        if (conv.ya_postulado) return;
        if (conv.estado !== "aprobada") {
            return;
        }
        if (conv.fecha_cierre && new Date(conv.fecha_cierre) < nowRef.current) {
            return;
        }
        if (!isEgresado) {
            router.push("/login?rol=egresado");
            return;
        }
        onPostularse?.(conv.id);
    }, [conv?.id, conv?.ya_postulado, conv?.estado, conv?.fecha_cierre, isEgresado, onPostularse, router]);
    const { guardado, guardando, toggleGuardado } = useGuardado(conv?.id);
    const [copiado, setCopiado] = useState(false);
    const [similares, setSimilares] = useState<Convocatoria[]>([]);

    // Fetch similar vacancies when conv.id changes
    useEffect(() => {
        if (!conv?.id) return;
        let active = true;
        setSimilares([]);
        (async () => {
            try {
                const cat = conv.categorias_nombres?.[0];
                const data = await publicApi.getConvocatorias(1, 4, cat ? { busqueda: cat } : {});
                if (active) setSimilares(data.items.filter((c: Convocatoria) => c.id !== conv.id).slice(0, 3));
            } catch { if (active) setSimilares([]); }
        })();
        return () => { active = false; };
    }, [conv?.id, conv?.categorias_nombres]);

    const compartir = useCallback(async () => {
        const url = `${window.location.origin}/bolsa-de-empleo?id=${conv?.id}`;
        try {
            if (navigator.share) {
                await navigator.share({ title: conv?.titulo, url });
            } else {
                await navigator.clipboard.writeText(url);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 2000);
            }
        } catch {
            // fallback silencioso si el usuario cancela o hay error de permisos
        }
    }, [conv?.id, conv?.titulo]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <div className="relative mx-auto size-8">
                        <div className="absolute inset-0 border-4 border-primary-blue/20 rounded-full" />
                        <div className="absolute inset-0 border-4 border-primary-blue border-t-transparent rounded-full animate-spin" />
                    </div>
                    <p className="mt-3 text-gray-500 text-sm">{"Cargando detalles..."}</p>
                </div>
            </div>
        );
    }

    if (!conv) {
        if (isMobile) return null;
        return (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-panel-bg">
                <div className="p-6 rounded-2xl bg-gray-50 mb-4">
                    <Briefcase className="size-12 text-gray-300" />
                </div>
                <h2 className="text-base font-semibold text-gray-800 mb-1">{"Encuentra tu próximo paso"}</h2>
                <p className="max-w-xs text-gray-500 text-sm leading-relaxed">
                    {"Selecciona una vacante para explorar todos los detalles"}
                </p>
            </div>
        );
    }

    const Content = conv && (
        <OfertaDetalleContent conv={conv} similares={similares} readOnly={readOnly} t={t} />
    );

    const mobileRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isMobile) return;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = ""; };
    }, [isMobile]);

    useEffect(() => {
        if (!isMobile) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleMobileClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isMobile]);

    const handleMobileClose = () => {
        onClose?.();
    };

    const handleMobileBackdropClick = () => {
        handleMobileClose();
    };

    // ── MOBILE ──
    if (isMobile) {
        return (
                <div
                ref={mobileRef}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                aria-label={"Detalle de la vacante"}
            >
                <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" aria-hidden="true" onClick={handleMobileBackdropClick} />
                <div className="w-full max-h-[90vh] rounded-2xl flex flex-col">
                    <div className="flex justify-center pt-3 pb-1">
                        <div className="w-10 h-1.5 bg-gray-200 rounded-full" />
                    </div>
                    <div className="flex items-start gap-3 px-5 py-3 border-b border-gray-100">
                        <EmpresaLogo nombre={conv.empresa_nombre} logo={conv.empresa_logo} size={44} />
                        <div className="flex-1 min-w-0">
                            <h1 className="text-base font-bold text-gray-900 leading-tight line-clamp-2">{conv.titulo}</h1>
                            <p className="text-sm text-gray-600 truncate">{conv.empresa_nombre || "Empresa"}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            {!readOnly && (
                                <button type="button" onClick={compartir} className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors" aria-label="Compartir">
                                    <Share2 size={16} className="text-gray-500" />
                                </button>
                            )}
                            <button type="button" onClick={onClose} className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors" aria-label={"Cerrar"}>
                                <X size={18} className="text-gray-500" />
                            </button>
                        </div>
                    </div>
                    <div className="overflow-y-auto flex-1 px-5 pt-4 custom-scrollbar">
                        <div className="flex flex-wrap gap-2 mb-5">
                            <span className="inline-flex items-center gap-1.5 text-xs text-gray-600 bg-gray-100 px-3 py-1 rounded-full font-medium">
                                <MapPinIcon size={12} className="text-gray-500" />{conv.ubicacion}
                            </span>
                            <ModalityBadge modalidad={conv.modalidad} t={t} />
                            <ContratoBadge tipo={conv.tipo_contrato} />
                            {conv.categorias_nombres?.map((cat) => (
                                <CategoriaBadge key={cat} nombre={cat} />
                            ))}
                            {conv.vacantes > 0 && (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700">
                                    {t("vacancyCount", { count: conv.vacantes })}
                                </span>
                            )}
                            {conv.total_postulaciones !== undefined && conv.total_postulaciones > 0 && (
                                <span className="inline-flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 px-3 py-1 rounded-full font-medium border border-blue-100">
                                    <Users size={12} className="text-blue-500" />{conv.total_postulaciones} postulantes
                                </span>
                            )}
                        </div>
                        {Content}
                    </div>
                    {!readOnly && (
                        <div className="p-4 bg-panel-bg border-t border-gray-100 flex gap-3">
                            {customCtas ? customCtas : (
<>
                                     <button
                                         type="button"
                                         onClick={handlePostularse}
                                         disabled={!puedePostularse}
                                         className="flex-1 bg-primary-blue hover:bg-primary-blue/90 text-white text-center font-semibold py-3.5 rounded-xl shadow-md transition-all active:scale-[0.98] text-sm disabled:bg-gray-300 disabled:cursor-not-allowed disabled:hover:bg-gray-300"
                                     >
                                         {conv.ya_postulado ? "Ya Postulado" : conv.estado !== "aprobada" ? "No disponible" : isExpired ? "Plazo vencido" : "Postularme"}
                                     </button>
                                     <OfertaSaveButton isEgresado={isEgresado} guardado={guardado} guardando={guardando} onToggle={toggleGuardado} t={t} />
                                 </>
                            )}
                        </div>
                    )}
                </div>
                {copiado && typeof document !== 'undefined' && createPortal(
                    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-4 py-2 rounded-full shadow-xl z-[100] animate-in fade-in duration-200 pointer-events-none">
                        Link copiado
                    </div>,
                    document.body
                )}
            </div>
        );
    }

    // ── DESKTOP ──
    return (
        <>
            <div className="relative h-full w-full bg-panel-bg flex flex-col overflow-hidden">
                {/* Header */}
                <div className="shrink-0 px-6 pt-5 pb-4 border-b border-gray-100 bg-panel-bg">
                    <div className="flex items-start gap-4">
                        <EmpresaLogo nombre={conv.empresa_nombre} logo={conv.empresa_logo} size={56} />
                        <div className="flex-1 min-w-0">
                            <h1 className="text-xl font-bold text-gray-900 leading-tight mb-0.5">{conv.titulo}</h1>
                            <p className="text-sm text-gray-600 font-medium">{conv.empresa_nombre || "Empresa"}</p>
                            <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5">
                                <MapPinIcon size={13} className="shrink-0 text-gray-400" />
                                {conv.ubicacion}
                                {conv.total_postulaciones !== undefined && (
                                    <span className="text-gray-400">
                                        · <Users size={12} className="inline mr-0.5" />
                                        {conv.total_postulaciones} postulantes
                                    </span>
                                )}
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            {!readOnly && (
                                <button type="button" onClick={compartir} className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors" aria-label="Compartir">
                                    <Share2 size={16} className="text-gray-500" />
                                </button>
                            )}
                            {onClose && (
<button type="button" onClick={handleMobileClose} className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors" aria-label={"Cerrar"}>
                                    <X size={18} className="text-gray-500" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3 mb-1">
                        <ModalityBadge modalidad={conv.modalidad} t={t} />
                        <ContratoBadge tipo={conv.tipo_contrato} />
                        {conv.categorias_nombres?.map((cat) => (
                            <CategoriaBadge key={cat} nombre={cat} />
                        ))}
                        {conv.vacantes > 0 && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-100">
                                {t("vacancyCount", { count: conv.vacantes })}
                            </span>
                        )}
                    </div>

                    {/* CTAs */}
                    {!readOnly && (
                        <div className="flex items-center gap-3 mt-4 w-full">
                            {customCtas ? customCtas : (
                                <>
                                    <button
                                        type="button"
                                        onClick={handlePostularse}
                                        disabled={!puedePostularse}
                                        className="inline-flex items-center gap-2 bg-primary-blue text-white px-5 py-2 rounded-full font-semibold text-sm hover:bg-primary-blue/90 transition-colors shadow-sm disabled:bg-gray-300 disabled:cursor-not-allowed disabled:hover:bg-gray-300"
                                    >
                                        {conv.ya_postulado ? "Ya Postulado" : conv.estado !== "aprobada" ? "No disponible" : isExpired ? "Plazo vencido" : "Postularme"}
                                    </button>
                                    <OfertaSaveButton isEgresado={isEgresado} guardado={guardado} guardando={guardando} onToggle={toggleGuardado} t={t} />
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Scroll area */}
                <div className="flex-1 overflow-y-auto px-6 pt-5 custom-scrollbar scroll-smooth">
                    {Content}
                </div>
            </div>
            {copiado && typeof document !== 'undefined' && createPortal(
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-4 py-2 rounded-full shadow-xl z-[100] animate-in fade-in duration-200 pointer-events-none">
                    Link copiado
                </div>,
                document.body
            )}
        </>
    );
}
