"use client";

// IMPORTACIONES
import React, { useEffect, useState, useReducer, useMemo } from "react";
import { CheckCircle, MessageSquare, XCircle, AlertTriangle, Shield, ShieldCheck, Tag, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import { Action, AccionModal } from "@/app/dashboard/admin/convocatorias/hooks/useConvocatoriasAdmin";
import { categoriaApi, CategoriaItem, convocatoriaAdminApi, AnalisisConvocatoriaResult, ConvocatoriaAdminItem } from "@/lib/adminApi";
import { extractErrorMessage } from "@/lib/api";
import type { CategoriaSugeridaResult } from "@/lib/admin/types";

// INTERFAZ
interface ConvocatoriaActionModalProps {
    modal: AccionModal;
    motivo: string;
    observaciones: string;
    categoriasSeleccionadas: string[];
    procesando: boolean;
    dispatch: React.Dispatch<Action>;
    ejecutarAccion: () => Promise<void>;
    categoriasCache?: unknown[];
    setCategoriasCache?: (cats: unknown[]) => void;
}

// ─── Componente del Panel de Análisis ────────────────────────────────────────
function PanelAnalisis({ conv, onSugerirCat, categoriasSeleccionadas }: { conv: ConvocatoriaAdminItem; onSugerirCat: (ids: string[], categorias: CategoriaItem[]) => void; categoriasSeleccionadas: string[] }) {
    type PanelState = { analisis: AnalisisConvocatoriaResult | null; loading: boolean; categorias: CategoriaItem[]; error: unknown };
    type PanelAction = { type: string; payload?: any };
    const [{ analisis, loading, categorias, error }, dispatchPanel] = useReducer((s: PanelState, action: PanelAction) => {
        if (action.type === 'START') return { ...s, loading: true, error: null };
        if (action.type === 'SUCCESS') return { ...s, loading: false, analisis: action.payload?.analisis, categorias: action.payload?.categorias ?? [] };
        if (action.type === 'ERROR') return { ...s, loading: false, error: action.payload };
        return s;
    }, { analisis: null, loading: false, categorias: [], error: null });
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        const ejecutar = async () => {
            dispatchPanel({ type: 'START' });
            try {
                const res = await convocatoriaAdminApi.analizar({
                    titulo: conv.titulo ?? "",
                    descripcion: conv.descripcion ?? "",
                    requisitos: conv.requisitos,
                    funciones: conv.funciones,
                });
                // Categorías se cargan desde el cache del componente padre para evitar race con categoriaApi.listar()
                dispatchPanel({ type: 'SUCCESS', payload: { analisis: res, categorias: [] } });
            } catch (err) {
                const mensaje = extractErrorMessage(err) || "Error desconocido";
                console.error("❌ Error al analizar convocatoria:", mensaje);
                dispatchPanel({ type: 'ERROR', payload: mensaje });
            }
        };
        ejecutar();
    }, [conv.id, conv.titulo, conv.descripcion, conv.requisitos, conv.funciones]);

    if (loading) {
        return (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-2 text-blue-600 text-xs mb-4">
                <Loader2 size={14} className="animate-spin" />
                <span>Analizando contenido para posibles fraudes…</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-2 text-red-700 text-xs mb-4">
                <AlertTriangle size={14} />
                <div>
                    <p className="font-bold">Error en análisis</p>
                    <p className="text-[10px] opacity-75">{error}</p>
                </div>
            </div>
        );
    }

    if (!analisis) return null;

    const nivelColor = {
        ninguno: { bg: "bg-emerald-50  border-emerald-200 text-emerald-700", icon: <ShieldCheck size={16} className="text-emerald-600" /> },
        bajo: { bg: "bg-blue-50     border-blue-200   text-blue-700", icon: <Shield size={16} className="text-blue-500" /> },
        medio: { bg: "bg-amber-50    border-amber-200  text-amber-700", icon: <AlertTriangle size={16} className="text-amber-500" /> },
        alto: { bg: "bg-red-50      border-red-200    text-red-700", icon: <AlertTriangle size={16} className="text-red-600" /> },
    }[analisis.nivel_riesgo as "ninguno" | "bajo" | "medio" | "alto"];

    // Auto-sugerir categorías más relevantes (score > 0.3)
    const sugiereIds = () => {
        if (!analisis.categorias_sugeridas.length) return;
        const relevantes = analisis.categorias_sugeridas.filter((s: CategoriaSugeridaResult) => s.score >= 0.3);
        if (!relevantes.length) return;
        const ids = relevantes.flatMap((s: CategoriaSugeridaResult) => {
            const match = categorias.find((c: CategoriaItem) =>
                c.nombre.toLowerCase().includes(s.slug) || s.slug.includes(c.nombre.toLowerCase())
            );
            return match ? [match.id] : [];
        });
        if (ids.length) onSugerirCat(ids, categorias);
    };

    return (
        <div className={`border rounded-xl mb-4 overflow-hidden ${nivelColor.bg}`}>
            {/* Header del panel - siempre visible */}
            <button type="button"
                className="flex items-center gap-2 px-4 py-3 cursor-pointer"
                onClick={() => setExpanded(!expanded)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpanded(!expanded);
                    }
                }}
            >
                {nivelColor.icon}
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold">
                        {analisis.nivel_riesgo === "ninguno" ? "Sin señales de fraude detectadas" :
                            analisis.nivel_riesgo === "bajo" ? "1 señal menor detectada" :
                                analisis.nivel_riesgo === "medio" ? `${analisis.señales_detectadas.length} señales de alerta` :
                                    `${analisis.señales_detectadas.length} señales de posible fraude`}
                    </p>
                    <p className="text-[10px] opacity-75 mt-1 leading-snug break-words">
                        {analisis.resumen.replace(/^[✅⚡⚠️ℹ️]\s*/u, "")}
                    </p>
                </div>
                {expanded ? <ChevronUp size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
            </button>

            {expanded && (
                <div className="px-4 pb-4 space-y-3">
                    {/* Señales de fraude/NSFW detectadas */}
                    {analisis.señales_detectadas.length > 0 && (
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Motivos de alerta</p>
                            {analisis.señales_detectadas.map((s: string, i: number) => (
                                <div key={i} className="flex items-start gap-1.5 text-[11px]">
                                    <span className="shrink-0 mt-0.5">•</span>
                                    <span>{s}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Categorías sugeridas */}
                    {analisis.categorias_sugeridas.length > 0 && (
                        <div className="space-y-1.5">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Categorías sugeridas</p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {analisis.categorias_sugeridas.slice(0, 5).map((cat: CategoriaSugeridaResult) => (
                                    <span key={cat.slug} className="inline-flex items-center gap-1 text-[10px] font-medium bg-white/60 border border-current/20 rounded-full px-2 py-0.5">
                                        <Tag size={8} />
                                        {cat.nombre}
                                        <span className="opacity-50">{Math.round(cat.score * 100)}%</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Badge de tipo de análisis */}
                    <div className="pt-2 border-t border-current/10 space-y-1">
                        <p className="text-[9px] opacity-50">
                            IA Groq Llama 3.3 70B + Filtro heuristico local
                        </p>
                        <p className="text-[9px] opacity-40 italic">
                            ⚠️ La IA puede cometer errores al analizar convocatorias. Verifica siempre los resultados.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Componente Principal ─────────────────────────────────────────────────────
export default function ConvocatoriaActionModal({
    modal,
    motivo,
    observaciones,
    categoriasSeleccionadas,
    procesando,
    dispatch,
    ejecutarAccion,
    categoriasCache,
    setCategoriasCache,
}: ConvocatoriaActionModalProps) {
    type CatsState = { categorias: CategoriaItem[]; loadingCats: boolean };
    type CatsAction = { type: string; payload?: CategoriaItem[] };
    const [{ categorias, loadingCats }, dispatchCats] = useReducer((state: CatsState, action: CatsAction) => {
        if (action.type === 'START') return { ...state, loadingCats: true };
        if (action.type === 'SUCCESS') return { categorias: action.payload ?? [], loadingCats: false };
        if (action.type === 'ERROR') return { ...state, loadingCats: false };
        return state;
    }, { categorias: [], loadingCats: false });

    const categoriasSeleccionadasSet = useMemo(() => new Set(categoriasSeleccionadas), [categoriasSeleccionadas]);

    useEffect(() => {
        if (modal?.accion === "aprobada") {
            // Si tenemos cache, usarlo
            if (categoriasCache && categoriasCache.length > 0) {
                dispatchCats({ type: 'SUCCESS', payload: categoriasCache.filter((c: any) => c.nombre) as CategoriaItem[] });
                return;
            }

            // Si no, cargar y guardar en cache
            const load = async () => {
                dispatchCats({ type: 'START' });
                try {
                    const data = await categoriaApi.listar();
                    const arr = Array.isArray(data) ? data : [];
                    const filtered = arr.filter(c => c.nombre);
                    dispatchCats({ type: 'SUCCESS', payload: filtered });
                    if (setCategoriasCache) {
                        setCategoriasCache(filtered);
                    }
                } catch (error) {
                    console.error("Error loading categories", error);
                    dispatchCats({ type: 'ERROR' });
                }
            };
            load();
        }
    }, [modal?.accion, categoriasCache, setCategoriasCache]);

    if (!modal) return null;

    const handleSugerirCat = (ids: string[], _cats: CategoriaItem[]) => {
        // Merge con las ya seleccionadas
        const merged = Array.from(new Set([...categoriasSeleccionadas, ...ids]));
        dispatch({ type: "SET_CATEGORIAS_SELECCIONADAS", payload: merged });
    };

    return (
        <ModalShell
            open={!!modal}
            onClose={() => dispatch({ type: "SET_MODAL", payload: null })}
            footer={
                <div className="flex gap-3 justify-end w-full">
                    <button
                        type="button"
                        onClick={() => dispatch({ type: "SET_MODAL", payload: null })}
                        className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={ejecutarAccion}
                        disabled={
                            procesando ||
                            (modal.accion === "rechazada" && !motivo.trim()) ||
                            (modal.accion === "observaciones" && !observaciones.trim()) ||
                            (modal.accion === "aprobada" && categoriasSeleccionadas.length === 0)
                        }
                        className={`px-4 py-2 text-sm text-white rounded-lg font-medium disabled:opacity-50 transition-all
                  ${modal.accion === "aprobada" ? "bg-emerald-600 hover:bg-emerald-700" :
                                modal.accion === "observaciones" ? "bg-amber-600 hover:bg-amber-700" :
                                    "bg-red-600 hover:bg-red-700"}`}
                    >
                        {procesando ? "Procesando..." : "Confirmar"}
                    </button>
                </div>
            }
        >
            <div className="flex items-center gap-3 pb-6 border-b border-gray-100 -mx-6 -mt-6 px-6 pt-6 mb-6">
                {modal.accion === "aprobada" ? (
                    <div className="size-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                        <CheckCircle size={20} className="text-emerald-600" />
                    </div>
                ) : modal.accion === "observaciones" ? (
                    <div className="size-10 bg-amber-100 rounded-xl flex items-center justify-center">
                        <MessageSquare size={20} className="text-amber-600" />
                    </div>
                ) : (
                    <div className="size-10 bg-red-100 rounded-xl flex items-center justify-center">
                        <XCircle size={20} className="text-red-600" />
                    </div>
                )}
                <div>
                    <h3 className="font-bold text-gray-900 capitalize">
                        {modal.accion === "observaciones" ? "Agregar Observaciones" : `${modal.accion} Convocatoria`}
                    </h3>
                    <p className="text-sm text-gray-500 truncate mt-0.5">{modal.conv.titulo}</p>
                </div>
            </div>

            <PanelAnalisis conv={modal.conv} onSugerirCat={handleSugerirCat} categoriasSeleccionadas={categoriasSeleccionadas} />

            {modal.accion === "rechazada" && (
                <div className="mb-4">
                    <label htmlFor="motivo-rechazo" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Motivo de rechazo *
                    </label>
                    <textarea
                        id="motivo-rechazo"
                        value={motivo}
                        onChange={(e) => dispatch({ type: "SET_MOTIVO", payload: e.target.value })}
                        className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none transition-all"
                        rows={3}
                        placeholder="Escribe el motivo del rechazo..."
                    />
                </div>
            )}
            {modal.accion === "observaciones" ? (
                <div className="mb-4">
                    <label htmlFor="observaciones" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Observaciones para la empresa
                    </label>
                    <textarea
                        id="observaciones"
                        value={observaciones}
                        onChange={(e) => dispatch({ type: "SET_OBSERVACIONES", payload: e.target.value })}
                        className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none transition-all"
                        rows={4}
                        placeholder="Escribe las observaciones para que la empresa pueda mejorar la convocatoria..."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                        Estas observaciones se enviarán a la empresa sin rechazar la convocatoria.
                    </p>
                </div>
            ) : (
                <>
                    {modal.accion === "aprobada" && (
                        <>
                            <div className="mb-4">
                                <label htmlFor="observaciones-aprobada" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Observaciones (opcional)
                                </label>
                                <textarea
                                    id="observaciones-aprobada"
                                    value={observaciones}
                                    onChange={(e) => dispatch({ type: "SET_OBSERVACIONES", payload: e.target.value })}
                                    className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 resize-none transition-all"
                                    rows={2}
                                    placeholder="Observaciones adicionales (opcional)..."
                                />
                            </div>
                            <div className="mb-4">
                                <span className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Asignar Categorías *
                                </span>
                                <div className="max-h-40 overflow-y-auto border border-gray-500 rounded-lg p-3 space-y-2">
                                    {(Array.isArray(categorias) ? categorias : []).map((cat: CategoriaItem) => (
                                        <label key={cat.id} className="flex items-center gap-2 cursor-pointer group">
                                            <input
                                                type="checkbox"
                                                className="size-4 text-emerald-600 border-gray-500 rounded focus:ring-emerald-500 cursor-pointer"
                                                checked={categoriasSeleccionadasSet.has(cat.id)}
                                                onChange={(e) => {
                                                    const ids = e.target.checked
                                                        ? [...categoriasSeleccionadas, cat.id]
                                                        : categoriasSeleccionadas.filter(id => id !== cat.id);
                                                    dispatch({ type: "SET_CATEGORIAS_SELECCIONADAS", payload: ids });
                                                }}
                                            />
                                            <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">
                                                {cat.nombre}
                                            </span>
                                        </label>
                                    ))}
                                    {(Array.isArray(categorias) ? categorias.length : 0) === 0 && !loadingCats && (
                                        <p className="text-xs text-gray-400 italic">No hay categorías creadas.</p>
                                    )}
                                    {loadingCats && (
                                        <p className="text-xs text-gray-400 animate-pulse">Cargando categorías...</p>
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 mt-1.5">
                                    Selecciona una o más categorías para esta convocatoria.
                                </p>
                            </div>
                        </>
                    )}
                    <p className="text-sm text-gray-600">
                        ¿Estás seguro de que deseas{" "}
                        <strong className="capitalize">{modal.accion}</strong> esta convocatoria?
                    </p>
                </>
            )}
        </ModalShell>
    );
}
