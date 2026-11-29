"use client";

import { useReducer, useEffect, useMemo, useCallback, useState } from "react";
import axios from "axios";
import { cnaApi, SeguimientoEgresadosCNA, CNAIndicadoresResponseV2 } from "@/lib/adminApi";
import { estadisticasApi } from "@/lib/adminApi";
import { useAuthReady } from "@/lib/useAuthFetch";
import dynamic from "next/dynamic";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { Download, FileText, AlertCircle, Loader2 } from "lucide-react";

import TarjetaKPI from "@/components/admin/graficos/TarjetaKPI";

const GraficoBarras = dynamic(() => import("@/components/admin/graficos/GraficoBarras"), { ssr: false });
const GraficoCircular = dynamic(() => import("@/components/admin/graficos/GraficoCircular"), { ssr: false });
const GraficoLinea = dynamic(() => import("@/components/admin/graficos/GraficoLinea"), { ssr: false });
const GraficoMapa = dynamic(() => import("@/components/admin/graficos/GraficoMapa"), { ssr: false });
const NubePalabras = dynamic(() => import("@/components/admin/graficos/NubePalabras"), { ssr: false });
import TablaDetalle from "@/components/admin/graficos/TablaDetalle";
import SelectorVisualizacion from "@/components/admin/graficos/SelectorVisualizacion";
import BadgeEstadisticas from "@/components/admin/graficos/BadgeEstadisticas";
import { DownloadOverlay } from "@/components/common/DownloadOverlay";
import { ModalShell } from "@/components/ui/modal";
import ModalDetallePrograma from "@/components/admin/graficos/ModalDetallePrograma";
import SeguimientoCNAGraficos from "@/components/admin/cna/SeguimientoCNAGraficos";
import CNAInfoButton from "@/components/admin/cna/CNAInfoButton";
import { getModuloInfo } from "@/components/admin/cna/cnaModuloInfo";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

const HIDDEN_MODULES = new Set([
    "modalidad_contrato",
    "salarios_detalle",
    "contratos_analisis",
    "pertinencia",
    "trayectoria_laboral",
]);

interface PageState {
    data: {
        seguimiento: SeguimientoEgresadosCNA | null;
        cnaV2: CNAIndicadoresResponseV2 | null;
    };
    loading: boolean;
    exportando: "pdf" | "excel" | null;
    errorDescarga: string | null;
    fechaInicio: string;
    fechaFin: string;
    activeTab: string | null;
}

type PageAction =
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_DATA"; payload: PageState["data"] }
    | { type: "SET_EXPORTANDO"; payload: "pdf" | "excel" | null }
    | { type: "SET_ERROR_DOWNLOAD"; payload: string | null }
    | { type: "SET_FECHAS"; payload: { fechaInicio: string; fechaFin: string } }
    | { type: "SET_ACTIVE_TAB"; payload: string | null };

const initialState: PageState = {
    data: { seguimiento: null, cnaV2: null },
    loading: true,
    exportando: null,
    errorDescarga: null,
    fechaInicio: "",
    fechaFin: "",
    activeTab: null,
};

function pageReducer(state: PageState, action: PageAction): PageState {
    switch (action.type) {
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_DATA": return { ...state, data: action.payload };
        case "SET_EXPORTANDO": return { ...state, exportando: action.payload };
        case "SET_ERROR_DOWNLOAD": return { ...state, errorDescarga: action.payload };
        case "SET_FECHAS": return { ...state, fechaInicio: action.payload.fechaInicio, fechaFin: action.payload.fechaFin };
        case "SET_ACTIVE_TAB": return { ...state, activeTab: action.payload };
        default: return state;
    }
}

function LoadingState() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <div className="size-8 border-2 border-gray-500 border-t-brand-dark rounded-full animate-spin" />
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cargando indicadores CNA...</p>
        </div>
    );
}

function ModuleLoadingState() {
    return (
        <div className="flex items-center justify-center py-12">
            <Loader2 size={20} className="animate-spin text-brand-dark" />
        </div>
    );
}

function CampoGrafico({
    campo,
    chartType,
    onChartTypeChange,
}: {
    campo: CNAIndicadoresResponseV2["modulos"][0]["campos"][0];
    chartType: string;
    onChartTypeChange: (t: string) => void;
}) {
    const datos = (campo.datos ?? []) as DatoGrafico[];
    const estadisticas = campo.estadisticas as EstadisticasCampo;

    const effectiveTipo = campo.tipo === "wordcloud" ? "text" :
        campo.tipo === "geo" ? "geo" :
        campo.tipo === "temporal" ? "temporal" :
        campo.tipo === "numeric" ? "cuantitativo" : "cuantitativo";

    if (!datos.length && campo.tipo !== "kpi" && campo.tipo !== "wordcloud") {
        return null;
    }

    return (
        <section className="bg-panel-bg rounded-2xl border border-gray-500 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-50 flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest">{campo.label}</h4>
                <div className="flex items-center gap-2">
                    {datos.length > 0 && campo.tipo !== "wordcloud" && (
                        <ModalDetallePrograma
                            titulo={`${campo.label} — Vista completa`}
                            datos={datos}
                            estadisticas={estadisticas}
                        />
                    )}
                    {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && campo.tipo !== "geo" && (
                        <SelectorVisualizacion tipo={effectiveTipo} chartType={chartType} onChange={onChartTypeChange} />
                    )}
                </div>
            </div>
            <div className="p-4">
                {campo.tipo === "kpi" && <TarjetaKPI datos={datos} estadisticas={estadisticas} />}
                {campo.tipo === "wordcloud" && <NubePalabras datos={datos} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && chartType === "bars" && <GraficoBarras datos={datos} estadisticas={estadisticas} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && chartType === "line" && <GraficoLinea datos={datos} estadisticas={estadisticas} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && chartType === "pie" && <GraficoCircular datos={datos} estadisticas={estadisticas} innerRadius={0} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && chartType === "map" && <GraficoMapa datos={datos} estadisticas={estadisticas} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && chartType === "table" && <TablaDetalle datos={datos} estadisticas={estadisticas} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && chartType === "kpi" && <TarjetaKPI datos={datos} estadisticas={estadisticas} />}
                {campo.tipo !== "kpi" && campo.tipo !== "wordcloud" && (
                    <div className="mt-2"><BadgeEstadisticas estadisticas={estadisticas} /></div>
                )}
            </div>
        </section>
    );
}

interface Props {
    title: string;
    subtitle: string;
}

export default function IndicadoresCNADashboard({ title: _title, subtitle: _subtitle }: Props) {
    const [state, dispatch] = useReducer(pageReducer, initialState);
    const { data, loading, exportando, errorDescarga, fechaInicio, fechaFin, activeTab } = state;
    const isReady = useAuthReady();

    const [chartTypes, setChartTypes] = useState<Record<string, string>>({});

    const setChartType = useCallback((key: string, type: string) => {
        setChartTypes((prev) => ({ ...prev, [key]: type }));
    }, []);

    const [loadingModulos, setLoadingModulos] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (!isReady) return;
        const fetchData = async () => {
            dispatch({ type: "SET_LOADING", payload: true });
            try {
                const fi = fechaInicio || undefined;
                const ff = fechaFin || undefined;
                const [segData, cnaV2Data] = await Promise.all([
                    cnaApi.obtenerSeguimiento(fi, ff),
                    cnaApi.obtenerIndicadoresV2(undefined, fi, ff),
                ]);
                dispatch({
                    type: "SET_DATA",
                    payload: {
                        seguimiento: segData.data,
                        cnaV2: cnaV2Data.data,
                    },
                });
                if (cnaV2Data.data?.modulos?.length) {
                    const modLoading: Record<string, boolean> = {};
                    cnaV2Data.data.modulos.forEach((m: any) => { modLoading[m.id] = false; });
                    setLoadingModulos(modLoading);
                }
            } catch (error) {
                if (axios.isAxiosError(error) && error.response?.status === 401) return;
                console.error("Error al cargar indicadores CNA", error);
            } finally {
                dispatch({ type: "SET_LOADING", payload: false });
            }
        };
        fetchData();
    }, [isReady, fechaInicio, fechaFin]);

    const handleExportPDF = useCallback(async () => {
        dispatch({ type: "SET_EXPORTANDO", payload: "pdf" });
        try {
            await estadisticasApi.descargarIndicadoresCNAPDF(fechaInicio || undefined, fechaFin || undefined);
        } catch {
            dispatch({ type: "SET_ERROR_DOWNLOAD", payload: "Ocurrió un error al generar el reporte. Intenta nuevamente más tarde." });
        } finally {
            dispatch({ type: "SET_EXPORTANDO", payload: null });
        }
    }, [fechaInicio, fechaFin]);

    const handleExportExcel = useCallback(async () => {
        dispatch({ type: "SET_EXPORTANDO", payload: "excel" });
        try {
            await estadisticasApi.descargarIndicadoresCNAExcel(fechaInicio || undefined, fechaFin || undefined);
        } catch {
            dispatch({ type: "SET_ERROR_DOWNLOAD", payload: "Ocurrió un error al generar el reporte. Intenta nuevamente más tarde." });
        } finally {
            dispatch({ type: "SET_EXPORTANDO", payload: null });
        }
    }, [fechaInicio, fechaFin]);

    const handleExportModuloPDF = useCallback(async (moduloId: string) => {
        setLoadingModulos((prev) => ({ ...prev, [moduloId]: true }));
        try {
            await estadisticasApi.descargarIndicadoresCNAPDF(fechaInicio || undefined, fechaFin || undefined, moduloId);
        } catch {
            dispatch({ type: "SET_ERROR_DOWNLOAD", payload: "Error al exportar módulo. Intenta nuevamente." });
        } finally {
            setLoadingModulos((prev) => ({ ...prev, [moduloId]: false }));
        }
    }, [fechaInicio, fechaFin]);

    const handleExportModuloExcel = useCallback(async (moduloId: string) => {
        setLoadingModulos((prev) => ({ ...prev, [moduloId]: true }));
        try {
            await estadisticasApi.descargarIndicadoresCNAExcel(fechaInicio || undefined, fechaFin || undefined, moduloId);
        } catch {
            dispatch({ type: "SET_ERROR_DOWNLOAD", payload: "Error al exportar módulo. Intenta nuevamente." });
        } finally {
            setLoadingModulos((prev) => ({ ...prev, [moduloId]: false }));
        }
    }, [fechaInicio, fechaFin]);

    const { seguimiento, cnaV2 } = data;

    const filteredModulos = useMemo(() => {
        if (!cnaV2?.modulos) return [];
        return cnaV2.modulos.filter((m) => !HIDDEN_MODULES.has(m.id));
    }, [cnaV2]);

    const activeModulo = useMemo(() => {
        if (!filteredModulos.length) return null;
        if (activeTab) return filteredModulos.find((m) => m.id === activeTab) || filteredModulos[0];
        return filteredModulos[0];
    }, [filteredModulos, activeTab]);

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto px-4">
                <div className="pt-6"><LoadingState /></div>
            </div>
        );
    }

    return (
        <LazyMotion features={domAnimation}>
            <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto space-y-8 pb-20 px-4">

                <DownloadOverlay loading={!!exportando} type={exportando} />

                <ModalShell
                    open={!!errorDescarga}
                    onClose={() => dispatch({ type: "SET_ERROR_DOWNLOAD", payload: null })}
                    title="Reporte no disponible"
                    maxWidth="sm"
                    footer={
                        <button
                            type="button"
                            onClick={() => dispatch({ type: "SET_ERROR_DOWNLOAD", payload: null })}
                            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-brand-dark rounded-xl hover:bg-[#004d3a] transition-colors"
                        >
                            Entendido
                        </button>
                    }
                >
                    <div className="flex flex-col items-center gap-3 py-2">
                        <div className="size-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                            <AlertCircle size={24} />
                        </div>
                        <p className="text-sm text-gray-500 text-center">{errorDescarga}</p>
                    </div>
                </ModalShell>

                {/* Filtros y exportación */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-wrap">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Fecha Inicial</label>
                        <input
                            type="date"
                            value={fechaInicio}
                            onChange={(e) => dispatch({ type: "SET_FECHAS", payload: { fechaInicio: e.target.value, fechaFin } })}
                            className="px-3 py-2 rounded-lg border border-gray-500 bg-panel-bg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-dark"
                        />
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Fecha Final</label>
                        <input
                            type="date"
                            value={fechaFin}
                            onChange={(e) => dispatch({ type: "SET_FECHAS", payload: { fechaInicio, fechaFin: e.target.value } })}
                            className="px-3 py-2 rounded-lg border border-gray-500 bg-panel-bg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-dark"
                        />
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={handleExportExcel}
                            disabled={!!exportando}
                            type="button"
                            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 border border-gray-500 hover:bg-emerald-100 hover:border-emerald-300 transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
                        >
                            <Download size={16} /> Excel
                        </button>
                        <button
                            onClick={handleExportPDF}
                            disabled={!!exportando}
                            type="button"
                            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-dark text-white border border-gray-500 hover:bg-[#002F24] hover:border-[#002F24] transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
                        >
                            <FileText size={16} /> Reporte PDF
                        </button>
                    </div>
                </div>

                {/* Seguimiento CNA con gráficas ampliables */}
                <SeguimientoCNAGraficos seguimiento={seguimiento} />

                {/* Módulos con tabs */}
                {filteredModulos.length > 0 && (
                    <div className="space-y-4">
                        {/* Tab navigation */}
                        <div className="flex gap-1 border-b border-gray-50 pb-px overflow-x-auto">
                            {filteredModulos.map((mod) => {
                                const isActive = activeModulo?.id === mod.id;
                                const camposVisibles = mod.campos.filter(
                                    (c) => c.tipo === "kpi" || c.tipo === "wordcloud" || (Array.isArray(c.datos) && c.datos.length > 0),
                                );
                                return (
                                    <button
                                        key={mod.id}
                                        type="button"
                                        onClick={() => dispatch({ type: "SET_ACTIVE_TAB", payload: mod.id })}
                                        className={`shrink-0 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-all ${
                                            isActive
                                                ? "border-brand-dark text-brand-dark bg-brand-dark/5"
                                                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                                        }`}
                                    >
                                        {mod.titulo}
                                        <span className="ml-1.5 text-[10px] opacity-60">({camposVisibles.length})</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Active module content */}
                        <AnimatePresence mode="wait">
                            <m.div
                                key={activeModulo?.id || "empty"}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.15 }}
                            >
                                {activeModulo && (
                                    <div>
                                        <div className="flex items-center justify-between gap-3 mb-4">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest">
                                                    {activeModulo.titulo}
                                                </h3>
                                                <CNAInfoButton info={getModuloInfo(activeModulo.id)} />
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleExportModuloExcel(activeModulo.id)}
                                                    disabled={loadingModulos[activeModulo.id]}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-gray-500 hover:bg-emerald-100 disabled:opacity-50"
                                                >
                                                    {loadingModulos[activeModulo.id] ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                                                    Excel
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleExportModuloPDF(activeModulo.id)}
                                                    disabled={loadingModulos[activeModulo.id]}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold rounded-lg bg-brand-dark text-white border border-gray-500 hover:bg-[#002F24] disabled:opacity-50"
                                                >
                                                    {loadingModulos[activeModulo.id] ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />}
                                                    PDF
                                                </button>
                                            </div>
                                        </div>
                                        {loadingModulos[activeModulo.id] ? (
                                            <ModuleLoadingState />
                                        ) : (
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                                {activeModulo.campos
                                                    .filter((c) => c.tipo === "kpi" || c.tipo === "wordcloud" || (Array.isArray(c.datos) && c.datos.length > 0))
                                                    .map((campo) => (
                                                        <CampoGrafico
                                                            key={campo.key}
                                                            campo={campo}
                                                            chartType={chartTypes[campo.key] ?? (campo.tipo === "kpi" ? "kpi" : campo.tipo === "wordcloud" ? "wordcloud" : "bars")}
                                                            onChartTypeChange={(t) => setChartType(campo.key, t)}
                                                        />
                                                    ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </m.div>
                        </AnimatePresence>
                    </div>
                )}

            </m.div>
        </LazyMotion>
    );
}
