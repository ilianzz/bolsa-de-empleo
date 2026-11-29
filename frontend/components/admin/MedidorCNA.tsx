"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3, FileText, FileJson, Users, Calendar, TrendingUp, ArrowUpDown,
} from "lucide-react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { useAuthReady } from "@/lib/useAuthFetch";
import { extractErrorMessage } from "@/lib/api";
import { sileo } from "@/lib/sileo";
import { cnaApi } from "@/lib/admin/cna";
import type { CNAModuloResultado, CNAIndicadoresResponse } from "@/lib/admin/types";
import dynamic from "next/dynamic";
import type { DatoGrafico, EstadisticasCampo, ResultadoCampo } from "@/lib/admin/encuestasApi";
import TarjetaKPI from "@/components/admin/graficos/TarjetaKPI";

const GraficoBarras = dynamic(() => import("@/components/admin/graficos/GraficoBarras"), { ssr: false });
const GraficoCircular = dynamic(() => import("@/components/admin/graficos/GraficoCircular"), { ssr: false });
const GraficoLinea = dynamic(() => import("@/components/admin/graficos/GraficoLinea"), { ssr: false });
const GraficoMapa = dynamic(() => import("@/components/admin/graficos/GraficoMapa"), { ssr: false });
const NubePalabras = dynamic(() => import("@/components/admin/graficos/NubePalabras"), { ssr: false });
import TablaDetalle from "@/components/admin/graficos/TablaDetalle";
import SelectorVisualizacion from "@/components/admin/graficos/SelectorVisualizacion";
import BadgeEstadisticas from "@/components/admin/graficos/BadgeEstadisticas";

const DEFAULT_CHART: Record<string, string> = {
  kpi: "kpi",
  categorical: "bars",
  numeric: "bars",
  text: "table",
  percentage: "kpi",
};

const MODULO_LABELS: Record<string, string> = {
  empleabilidad: "Inserción Laboral",
  vinculacion: "Tipo de Vinculación",
  salarios: "Ingresos Laborales",
  geografia: "Distribución Geográfica",
  formacion: "Formación Continua",
  impacto: "Impacto Social",
  tendencias: "Tendencias del Mercado",
};

const MODULO_ICONS: Record<string, string> = {
  empleabilidad: "💼",
  vinculacion: "🔗",
  salarios: "💰",
  geografia: "📍",
  formacion: "🎓",
  impacto: "🏆",
  tendencias: "📈",
};

function CrosstabSelector({
  modulos, onResult,
}: {
  modulos: CNAModuloResultado[];
  onResult: (data: { datos: DatoGrafico[]; estadisticas: EstadisticasCampo; filterMatches: number } | null) => void;
}) {
  const [filterModulo, setFilterModulo] = useState("");
  const [filterCampo, setFilterCampo] = useState("");
  const [filterValor, setFilterValor] = useState("");
  const [targetModulo, setTargetModulo] = useState("");
  const [targetCampo, setTargetCampo] = useState("");
  const [loading, setLoading] = useState(false);

  const filterModuloObj = modulos.find((m) => m.id === filterModulo);
  const filterCampoDef = filterModuloObj?.campos.find((c) => c.key === filterCampo);
  const filterValues = filterCampoDef?.datos || [];

  const targetModuloObj = modulos.find((m) => m.id === targetModulo);
  const targetCampos = targetModuloObj?.campos || [];

  const handleRun = async () => {
    if (!filterCampo || !filterValor || !targetCampo) return;
    setLoading(true);
    try {
      const result = await cnaApi.crosstab(filterCampo, filterValor, targetCampo);
      onResult({ datos: result.data.datos, estadisticas: result.data.estadisticas, filterMatches: result.data.filter_matches });
    } catch {
      sileo.error({ description: "Error al cruzar variables CNA." });
      onResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Módulo filtro</label>
        <select value={filterModulo} onChange={(e) => { setFilterModulo(e.target.value); setFilterCampo(""); setFilterValor(""); }}
          className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700">
          <option value="">Seleccionar</option>
          {modulos.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Campo filtro</label>
        <select value={filterCampo} onChange={(e) => { setFilterCampo(e.target.value); setFilterValor(""); }}
          disabled={!filterModulo}
          className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700 disabled:opacity-40">
          <option value="">Seleccionar</option>
          {(filterModuloObj?.campos || []).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Valor</label>
        <select value={filterValor} onChange={(e) => setFilterValor(e.target.value)}
          disabled={!filterCampo}
          className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700 disabled:opacity-40">
          <option value="">Seleccionar</option>
          {filterValues.map((d) => <option key={d.label} value={d.label}>{d.label}</option>)}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Módulo resultado</label>
        <select value={targetModulo} onChange={(e) => { setTargetModulo(e.target.value); setTargetCampo(""); }}
          className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700">
          <option value="">Seleccionar</option>
          {modulos.filter((m) => m.id !== filterModulo).map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Campo resultado</label>
        <select value={targetCampo} onChange={(e) => setTargetCampo(e.target.value)}
          disabled={!targetModulo}
          className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700 disabled:opacity-40">
          <option value="">Seleccionar</option>
          {targetCampos.filter((c) => c.key !== filterCampo).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
      </div>
      <button onClick={handleRun} disabled={!filterCampo || !filterValor || !targetCampo || loading}
          type="button"
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition-colors">
        {loading ? "…" : <ArrowUpDown size={12} />} Cruzar
      </button>
    </div>
  );
}

function CampoChart({ campo, crosstabEnabled }: { campo: ResultadoCampo; crosstabEnabled?: boolean }) {
  const defaultChart = DEFAULT_CHART[campo.tipo] || "table";
  const [chartType, setChartType] = useState(defaultChart);
  const [crosstabActivo, setCrosstabActivo] = useState(false);
  const [crosstabResult, setCrosstabResult] = useState<{
    datos: DatoGrafico[]; estadisticas: EstadisticasCampo; filterMatches: number;
  } | null>(null);

  const datos = crosstabActivo && crosstabResult ? crosstabResult.datos : campo.datos;
  const estadisticas = crosstabActivo && crosstabResult ? crosstabResult.estadisticas : campo.estadisticas;

  if ((!datos || datos.length === 0) && campo.tipo !== "wordcloud") {
    return (
      <div>
        <p className="text-xs text-gray-400 py-6 text-center">Sin datos</p>
        <BadgeEstadisticas estadisticas={estadisticas} />
      </div>
    );
  }

  const renderChart = () => {
    if (campo.tipo === "wordcloud") return <NubePalabras datos={datos} />;
    switch (chartType) {
      case "bars": return <GraficoBarras datos={datos} estadisticas={estadisticas} />;
      case "line": return <GraficoLinea datos={datos} estadisticas={estadisticas} />;
      case "pie": return <GraficoCircular datos={datos} estadisticas={estadisticas} innerRadius={0} />;
      case "map": return <GraficoMapa datos={datos} estadisticas={estadisticas} />;
      case "kpi": return <TarjetaKPI datos={datos} estadisticas={estadisticas} />;
      case "table": return <TablaDetalle datos={datos} estadisticas={estadisticas} />;
      default: return <GraficoBarras datos={datos} estadisticas={estadisticas} />;
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2">
        {campo.tipo !== "wordcloud" && campo.tipo !== "geo" && (
          <SelectorVisualizacion tipo={campo.tipo} chartType={chartType} onChange={setChartType} />
        )}
        {crosstabEnabled && (
          <button onClick={() => { setCrosstabActivo(!crosstabActivo); if (crosstabActivo) setCrosstabResult(null); }}
              type="button"
            className={`shrink-0 px-1.5 py-0.5 text-[10px] font-medium rounded-full transition-all ${
              crosstabActivo ? "bg-violet-100 text-violet-700" : "bg-gray-50 text-gray-400 hover:bg-gray-100"
            }`} title="Cruzamiento de variables">Crosstab</button>
        )}
      </div>
      <AnimatePresence mode="wait">
        <m.div key={chartType + (crosstabActivo ? "-crosstab" : "")}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
          {renderChart()}
        </m.div>
      </AnimatePresence>
      <div className="mt-2"><BadgeEstadisticas estadisticas={estadisticas} /></div>
    </div>
  );
}

function ModuloView({ modulo }: { modulo: CNAModuloResultado }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <h4 className="text-sm font-semibold text-gray-700">{modulo.titulo}</h4>
        <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
          {modulo.campos.length} campo(s)
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modulo.campos.map((campo) => (
          <div key={campo.key} className="rounded-xl border border-gray-200 bg-panel-bg p-4 shadow-sm hover:shadow-md transition-shadow">
            <h5 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3 truncate">{campo.label}</h5>
            <CampoChart campo={campo} crosstabEnabled />
          </div>
        ))}
      </div>
    </div>
  );
}

interface Props {
  userRole: "admin" | "consultor";
}

export default function MedidorCNA({ userRole: role }: Props) {
  const isReady = useAuthReady();
  const [data, setData] = useState<CNAIndicadoresResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [moduloActivo, setModuloActivo] = useState<string | null>(null);
  const [scope, setScope] = useState<"todo" | "con_usuario">("todo");

  const loadIndicadores = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cnaApi.obtenerIndicadores();
      setData(res.data);
    } catch (error) {
      sileo.error({ description: extractErrorMessage(error) || "No se pudieron cargar los indicadores CNA." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isReady) return;
    loadIndicadores();
  }, [isReady, loadIndicadores]);

  const modulos = data?.modulos || [];
  const modulosMap = useMemo(() => new Map(modulos.map((mod, i) => [mod, i])), [modulos]);
  const moduloActual = moduloActivo ? modulos.find((m) => m.id === moduloActivo) || modulos[0] : modulos[0];

  const handleExportCSV = () => {
    if (!data) return;
    const rows: string[] = ["Modulo,Campo,Tipo,Respuesta,Conteo,Porcentaje,IC_Inferior,IC_Superior"];
    for (const mod of data.modulos) {
      for (const campo of mod.campos) {
        if (campo.datos && campo.datos.length > 0) {
          for (const d of campo.datos) {
            const pct = d.porcentaje ?? 0;
            const ciL = d.ci_lower ?? "";
            const ciU = d.ci_upper ?? "";
            rows.push(`"${mod.titulo}","${campo.label}","${campo.tipo}","${d.label}",${d.valor},${pct},${ciL},${ciU}`);
          }
        } else {
          rows.push(`"${mod.titulo}","${campo.label}","${campo.tipo}","(sin datos)",0,0,,`);
        }
      }
    }
    const csv = rows.join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `indicadores_cna.csv`;
    a.click();
    URL.revokeObjectURL(url);
    sileo.success({ description: "CSV exportado con IC 95%." });
  };

  const handleExportJSON = () => {
    if (!data) return;
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "indicadores_cna.json";
    a.click();
    URL.revokeObjectURL(url);
    sileo.success({ description: "JSON exportado correctamente." });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="size-6 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-500 bg-gray-50 p-10 text-center">
        <BarChart3 size={36} className="mx-auto mb-3 text-gray-300" />
        <p className="text-sm text-gray-400">No hay datos CNA disponibles.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-gray-900">Indicadores CNA</h2>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
            <Users size={12} /> {data.total_egresados} egresados
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
            <TrendingUp size={12} /> {data.modulos.length} módulos
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}
            className="text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700">
            <option value="todo">Todos los egresados</option>
            <option value="con_usuario">Solo con usuario</option>
          </select>
          <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50" title="Exportar CSV con IC 95%">
            <FileText size={14} /> CSV
          </button>
          <button type="button" onClick={handleExportJSON} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50" title="Exportar JSON">
            <FileJson size={14} /> JSON
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <TarjetaKPI datos={[]} estadisticas={{
          n: data.total_egresados, total_poblacion: data.total_egresados,
          tasa_respuesta: 100, ic_95: { inferior: 0, superior: 0 },
          chi_cuadrado_p: null, numerico: null,
        }} titulo="Total egresados" />
        <TarjetaKPI datos={[]} estadisticas={{
          n: data.modulos.length, total_poblacion: Object.keys(MODULO_LABELS).length,
          tasa_respuesta: Object.keys(MODULO_LABELS).length > 0 ? (data.modulos.length / Object.keys(MODULO_LABELS).length) * 100 : 0, ic_95: { inferior: 0, superior: 0 },
          chi_cuadrado_p: null, numerico: null,
        }} titulo="Módulos disponibles" />
        <TarjetaKPI datos={[]} estadisticas={{
          n: data.modulos.reduce((acc, m) => acc + m.campos.length, 0), total_poblacion: 0,
          tasa_respuesta: 0, ic_95: { inferior: 0, superior: 0 },
          chi_cuadrado_p: null, numerico: null,
        }} titulo="Campos totales" />
        <div className="rounded-xl border border-gray-200 bg-panel-bg p-4 shadow-sm flex flex-col justify-center">
          <Calendar size={20} className="text-gray-300 mb-1" />
          <p className="text-xs text-gray-500">Alcance</p>
          <p className="text-sm font-semibold text-gray-800 tabular-nums mt-0.5 capitalize">{data.scope}</p>
        </div>
      </div>

      {/* Module tabs */}
      {modulos.length > 1 && (
        <div className="flex gap-1 border-b border-gray-200 pb-px overflow-x-auto">
          {modulos.map((mod) => {
            const isActive = moduloActual?.id === mod.id || (!moduloActivo && modulosMap.get(mod) === 0);
            return (
              <button key={mod.id} onClick={() => setModuloActivo(mod.id)}
                  type="button"
                className={`shrink-0 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-all ${
                  isActive ? "border-blue-600 text-blue-700 bg-blue-50/50" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}>
                {MODULO_ICONS[mod.id] || "📊"} {mod.titulo}
                <span className="ml-1.5 text-[10px] opacity-60">({mod.campos.length})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Fields grid */}
      <AnimatePresence mode="wait">
        <m.div key={moduloActual?.id || "default"}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
          {moduloActual && <ModuloView modulo={moduloActual} />}
        </m.div>
      </AnimatePresence>
    </div>
  );
}
