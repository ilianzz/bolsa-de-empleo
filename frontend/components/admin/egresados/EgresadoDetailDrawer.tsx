"use client";

import { useEffect, useRef, useReducer, useState } from "react";
import Image from "next/image";
import {
    X, User, FileText, Settings,
    Mail, Phone, GraduationCap,
    AlertCircle, Copy,
} from "lucide-react";
import {
    egresadoAdminApi,
    EgresadoDetalleResponse,
    EgresadoPerfilCompletoResponse,
    campoDinamicoApi,
    CampoDinamicoItem,
} from "@/lib/adminApi";
import { sileo } from "@/lib/sileo";
import { TabHojaVida } from "./drawer/TabHojaVida";
import { TabCamposDinamicos } from "./drawer/TabCamposDinamicos";
import { TabSistema } from "./drawer/TabSistema";
import { Badge } from "@/components/ui/badge";
import { NIVEL_BADGE } from "@/lib/utils/constants";
import { MergeEgresadosModal } from "./MergeEgresadosModal";

type Tab = "hv" | "campos" | "sistema";

type State = {
    tab: Tab;
    detalle: EgresadoDetalleResponse | null;
    perfilCompleto: EgresadoPerfilCompletoResponse | null;
    loading: boolean;
    campos: CampoDinamicoItem[];
    selectedCarreraIdx: number;
};

type Action =
    | { type: "SET_TAB"; payload: Tab }
    | { type: "SET_CARRERA_IDX"; payload: number }
    | { type: "FETCH_START" }
    | { type: "FETCH_SUCCESS"; payload: { detalle: EgresadoDetalleResponse; perfilCompleto: EgresadoPerfilCompletoResponse; campos: CampoDinamicoItem[] } }
    | { type: "FETCH_ERROR" };

const TABS: { key: Tab; label: string; icon: typeof FileText }[] = [
    { key: "hv", label: "Hoja de Vida", icon: FileText },
    { key: "campos", label: "Campos", icon: Settings },
    { key: "sistema", label: "Sistema", icon: User },
];

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_TAB":
            return { ...state, tab: action.payload };
        case "SET_CARRERA_IDX":
            return { ...state, selectedCarreraIdx: action.payload };
        case "FETCH_START":
            return { ...state, loading: true, detalle: null, perfilCompleto: null, campos: [], selectedCarreraIdx: 0 };
        case "FETCH_SUCCESS":
            return { ...state, loading: false, detalle: action.payload.detalle, perfilCompleto: action.payload.perfilCompleto, campos: action.payload.campos };
        case "FETCH_ERROR":
            return { ...state, loading: false };
    }
}

interface Props {
    egresadoId: string | null;
    onClose: () => void;
}

export function EgresadoDetailDrawer({ egresadoId, onClose }: Props) {
    const [state, dispatch] = useReducer(reducer, { tab: "hv", detalle: null, perfilCompleto: null, loading: false, campos: [], selectedCarreraIdx: 0 });
    const [showMergeModal, setShowMergeModal] = useState(false);
    const backdropRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!egresadoId) return;
        dispatch({ type: "FETCH_START" });
        Promise.all([
            egresadoAdminApi.obtenerDetalle(egresadoId),
            egresadoAdminApi.obtenerPerfilCompleto(egresadoId),
            campoDinamicoApi.listar("graduate"),
        ])
            .then(([det, perfilCompleto, campos]) => {
                dispatch({
                    type: "FETCH_SUCCESS",
                    payload: { detalle: det, perfilCompleto, campos: campos.filter(c => c.is_active) },
                });
            })
            .catch(() => {
                sileo.error({ description: "No se pudo cargar el detalle." });
                dispatch({ type: "FETCH_ERROR" });
            });
    }, [egresadoId]);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [onClose]);

    if (!egresadoId) return null;

    const { tab, detalle, perfilCompleto, loading, campos, selectedCarreraIdx } = state;

    const carrerasItp = detalle?.carreras_itp ?? [];
    const selectedCarrera = carrerasItp[selectedCarreraIdx] ?? null;

    const nivelRaw = selectedCarrera?.nivel ?? detalle?.nivel_estudio_itp ?? (detalle?.campos_adicionales?.["nivel_estudio_itp"] as string | undefined);
    const nivelBadge = nivelRaw ? (NIVEL_BADGE as Record<string, typeof NIVEL_BADGE[keyof typeof NIVEL_BADGE]>)[nivelRaw.toLowerCase()] ?? null : null;

    return (
        <div ref={backdropRef} onClick={e => { if (e.target === backdropRef.current) onClose(); }}
            role="button"
            tabIndex={0}
            aria-label="Cerrar"
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-2xl min-h-130 max-sm:min-h-100 max-h-[85dvh] max-sm:max-h-[92dvh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="shrink-0 bg-gray-50 border-b border-gray-200 px-4 sm:px-5 py-4">
                    <div className="flex items-start gap-3">
                        {loading ? (
                            <div className="size-10 rounded-full bg-gray-200 animate-pulse shrink-0" />
                        ) : detalle?.foto_perfil ? (
                            <Image src={detalle.foto_perfil} alt="foto" width={40} height={40} className="rounded-full object-cover border border-gray-200 shrink-0" unoptimized />
                        ) : (
                            <div className="size-10 rounded-full bg-brand-dark/10 flex items-center justify-center shrink-0">
                                <User size={18} className="text-brand-dark" />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            {loading ? (
                                <div className="space-y-2">
                                    <div className="h-5 w-48 bg-gray-200 rounded animate-pulse" />
                                    <div className="h-3 w-32 bg-gray-100 rounded animate-pulse" />
                                </div>
                            ) : detalle ? (
                                <>
                                    <p className="text-sm font-bold text-gray-900 uppercase leading-tight">
                                        {detalle.nombre} {detalle.apellido}
                                    </p>
                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                        {detalle.tipo_documento?.toUpperCase()} {detalle.numero_documento}
                                    </p>
                                    {(detalle.email || detalle.celular) && (
                                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
                                            {detalle.email && (
                                                <span className="flex items-center gap-1 text-[10px] text-gray-500">
                                                    <Mail size={9} />{String(detalle.email)}
                                                </span>
                                            )}
                                            {detalle.celular && (
                                                <span className="flex items-center gap-1 text-[10px] text-gray-500">
                                                    <Phone size={9} />{String(detalle.celular)}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                    {nivelBadge && (
                                        <div className="flex gap-2 mt-2">
                                            <Badge variant={nivelBadge.variant}>{nivelBadge.label}</Badge>
                                            {(detalle.titulo_itp || detalle.programa_academico) && (
                                                <span className="flex items-center gap-1 text-[10px] font-medium text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded-full">
                                                    <GraduationCap size={9} />
                                                    {detalle.titulo_itp ?? detalle.programa_academico}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                            {detalle && detalle.grados_relacionados && detalle.grados_relacionados.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setShowMergeModal(true)}
                                    className="p-1.5 rounded-lg text-purple-500 hover:text-purple-700 hover:bg-purple-50 transition"
                                    title="Unificar duplicados"
                                >
                                    <Copy size={16} />
                                </button>
                            )}
                            <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition">
                                <X size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Carrera Selector (solo si hay múltiples carreras) */}
                {carrerasItp.length > 1 && (
                    <div className="flex items-center gap-2 px-5 py-2 bg-gray-50/50 border-b border-gray-200 shrink-0">
                        <GraduationCap size={13} className="text-gray-400 shrink-0" />
                        <select
                            value={selectedCarreraIdx}
                            onChange={(e) => dispatch({ type: "SET_CARRERA_IDX", payload: Number(e.target.value) })}
                            className="text-xs font-semibold bg-white border border-gray-200 rounded-lg px-2 py-1.5 outline-none text-gray-700 cursor-pointer"
                        >
                            {carrerasItp.map((c, i) => (
                                <option key={c.carrera_id} value={i}>
                                    {c.nombre_carrera} ({c.nivel?.replace(/_/g, " ").toUpperCase()})
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {/* Tabs */}
                <div className="flex border-b border-gray-200 shrink-0 overflow-x-auto">
                    {TABS.map(({ key, label, icon: Icon }) => (
                        <button key={key}
                            type="button"
                            onClick={() => dispatch({ type: "SET_TAB", payload: key })}
                            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                                tab === key ? "border-brand-dark text-brand-dark" : "border-transparent text-gray-400 hover:text-gray-700"
                            }`}>
                            <Icon size={13} /> {label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5" style={{ scrollbarWidth: "thin" }}>
                    {loading ? (
                        <div className="space-y-4 animate-pulse">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="space-y-1.5">
                                    <div className="h-2.5 w-20 bg-gray-100 rounded" />
                                    <div className="h-4 w-48 bg-gray-200 rounded" />
                                </div>
                            ))}
                        </div>
                    ) : detalle ? (
                        <>
                            {tab === "hv" && <TabHojaVida d={detalle} selectedCarrera={selectedCarrera} />}
                            {tab === "campos" && perfilCompleto && <TabCamposDinamicos d={perfilCompleto} campos={campos} egresadoId={egresadoId} />}
                            {tab === "sistema" && <TabSistema d={detalle} />}
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                            <AlertCircle size={32} className="mb-2" />
                            <p className="text-sm">No se pudo cargar la información</p>
                        </div>
                    )}
                </div>
            </div>
            {showMergeModal && detalle && (
                <MergeEgresadosModal
                    egresadoId={egresadoId}
                    numeroDocumento={detalle.numero_documento}
                    onClose={() => setShowMergeModal(false)}
                    onMerged={() => {
                        dispatch({ type: "FETCH_START" });
                        Promise.all([
                            egresadoAdminApi.obtenerDetalle(egresadoId),
                            egresadoAdminApi.obtenerPerfilCompleto(egresadoId),
                            campoDinamicoApi.listar("graduate"),
                        ])
                            .then(([det, perfilCompleto, campos]) => {
                                dispatch({
                                    type: "FETCH_SUCCESS",
                                    payload: { detalle: det, perfilCompleto, campos: campos.filter(c => c.is_active) },
                                });
                            })
                            .catch(() => sileo.error({ description: "Error al recargar detalle." }));
                    }}
                />
            )}
        </div>
    );
}
