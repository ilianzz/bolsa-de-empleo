"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  ChevronLeft, ChevronRight, BarChart3, FileText, FileJson, Eye,
  Users, Calendar, TrendingUp, ArrowUpDown,
} from "lucide-react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { useAuthReady } from "@/lib/useAuthFetch";
import { extractErrorMessage } from "@/lib/api";
import { sileo } from "@/lib/sileo";
import { encuestaAdminApi } from "@/lib/adminApi";
import type { EncuestaDefinicionItem } from "@/lib/adminApi";
import { encuestasResultadosApi } from "@/lib/admin/encuestasApi";
import dynamic from "next/dynamic";
import type {
  ResultadoEncuesta, ResultadoCampo, SeccionResultado,
  DatoGrafico, EstadisticasCampo,
} from "@/lib/admin/encuestasApi";
import TarjetaKPI from "@/components/admin/graficos/TarjetaKPI";

const GraficoBarras = dynamic(() => import("@/components/admin/graficos/GraficoBarras"), { ssr: false });
const GraficoCircular = dynamic(() => import("@/components/admin/graficos/GraficoCircular"), { ssr: false });
import TablaDetalle from "@/components/admin/graficos/TablaDetalle";
import NubePalabras from "@/components/admin/graficos/NubePalabras";
import SelectorVisualizacion from "@/components/admin/graficos/SelectorVisualizacion";
import BadgeEstadisticas from "@/components/admin/graficos/BadgeEstadisticas";

// ─── Helper: default chart type per field type ─────────────────────────────

const DEFAULT_CHART: Record<string, string> = {
  radio: "bars",
  select: "bars",
  checkbox: "bars",
  number: "bars",
  date: "bars",
  text: "table",
  textarea: "table",
  email: "kpi",
  tel: "kpi",
};

// ─── Crosstab ───────────────────────────────────────────────────────────────

function CrosstabSelector({
  campos, encuestaId, onResult,
}: {
  campos: ResultadoCampo[];
  encuestaId: string;
  onResult: (data: { datos: DatoGrafico[]; estadisticas: EstadisticasCampo; filterMatches: number } | null) => void;
}) {
  const [filterCampo, setFilterCampo] = useState("");
  const [filterValor, setFilterValor] = useState("");
  const [targetCampo, setTargetCampo] = useState("");
  const [loading, setLoading] = useState(false);

  const filterCampoDef = campos.find((c) => c.key === filterCampo);
  const filterValues = filterCampoDef?.datos || [];

  const handleRun = async () => {
    if (!filterCampo || !filterValor || !targetCampo) return;
    setLoading(true);
    try {
      const result = await encuestasResultadosApi.crosstab(encuestaId, filterCampo, filterValor, targetCampo);
      onResult({ datos: result.datos, estadisticas: result.estadisticas, filterMatches: result.filter_matches });
    } catch {
      sileo.error({ description: "Error al cruzar variables." });
      onResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Filtrar por</label>
        <select
          value={filterCampo}
          onChange={(e) => { setFilterCampo(e.target.value); setFilterValor(""); }}
          className="w-full text-xs rounded-lg border border-gray-200 bg-panel-bg px-2.5 py-1.5 text-gray-700"
        >
          <option value="">Seleccionar campo</option>
          {campos.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Valor</label>
        <select
          value={filterValor}
          onChange={(e) => setFilterValor(e.target.value)}
          disabled={!filterCampo}
          className="w-full text-xs rounded-lg border border-gray-200 bg-panel-bg px-2.5 py-1.5 text-gray-700 disabled:opacity-40"
        >
          <option value="">Seleccionar valor</option>
          {filterValues.map((d) => (
            <option key={d.label} value={d.label}>{d.label}</option>
          ))}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">Resultado</label>
        <select
          value={targetCampo}
          onChange={(e) => setTargetCampo(e.target.value)}
          className="w-full text-xs rounded-lg border border-gray-200 bg-panel-bg px-2.5 py-1.5 text-gray-700"
        >
          <option value="">Seleccionar campo</option>
          {campos.filter((c) => c.key !== filterCampo).map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>
      </div>
      <button
          type="button"
        onClick={handleRun}
        disabled={!filterCampo || !filterValor || !targetCampo || loading}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition-colors"
      >
        {loading ? "…" : <ArrowUpDown size={12} />}
        Cruzar
      </button>
    </div>
  );
}

// ─── CampoChart principal ───────────────────────────────────────────────────

function CampoChart({ campo, encuestaId }: { campo: ResultadoCampo; encuestaId?: string }) {
  const defaultChart = DEFAULT_CHART[campo.tipo] || "table";
  const [chartType, setChartType] = useState(defaultChart);
  const [crosstabActivo, setCrosstabActivo] = useState(false);
  const [crosstabResult, setCrosstabResult] = useState<{
    datos: DatoGrafico[];
    estadisticas: EstadisticasCampo;
    filterMatches: number;
  } | null>(null);

  const datos = crosstabActivo && crosstabResult ? crosstabResult.datos : campo.datos;
  const estadisticas = crosstabActivo && crosstabResult ? crosstabResult.estadisticas : campo.estadisticas;

  if (!datos || datos.length === 0) {
    return (
      <div>
        <p className="text-xs text-gray-400 py-6 text-center">Sin respuestas</p>
        <BadgeEstadisticas estadisticas={estadisticas} />
      </div>
    );
  }

  const renderChart = () => {
    const isCloudType = campo.tipo === "text" || campo.tipo === "textarea";
    if (isCloudType && chartType === "table") {
      return <NubePalabras datos={datos} />;
    }
    switch (chartType) {
      case "bars":
        return <GraficoBarras datos={datos} estadisticas={estadisticas} />;
      case "pie":
        return <GraficoCircular datos={datos} estadisticas={estadisticas} innerRadius={0} />;
      case "kpi":
        return <TarjetaKPI datos={datos} estadisticas={estadisticas} />;
      case "table":
        return <TablaDetalle datos={datos} estadisticas={estadisticas} />;
      default:
        return <GraficoBarras datos={datos} estadisticas={estadisticas} />;
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2">
        <SelectorVisualizacion
          tipo={campo.tipo}
          chartType={chartType}
          onChange={setChartType}
        />
        {encuestaId && (
          <button
              type="button"
            onClick={() => { setCrosstabActivo(!crosstabActivo); if (crosstabActivo) setCrosstabResult(null); }}
            className={`shrink-0 px-1.5 py-0.5 text-[10px] font-medium rounded-full transition-all ${
              crosstabActivo ? "bg-violet-100 text-violet-700" : "bg-gray-50 text-gray-400 hover:bg-gray-100"
            }`}
            title="Cruzamiento de variables"
          >
            Crosstab
          </button>
        )}
      </div>

      {crosstabActivo && encuestaId && (
        <div className="mb-3 p-2 rounded-lg bg-violet-50 border border-violet-100">
          <CrosstabSelector
            campos={[campo]}
            encuestaId={encuestaId}
            onResult={(r) => setCrosstabResult(r)}
          />
          {crosstabResult && (
            <p className="text-[10px] text-violet-600 mt-1">
              {crosstabResult.filterMatches} respuesta(s) coinciden con el filtro
            </p>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        <m.div
          key={chartType + (crosstabActivo ? "-crosstab" : "")}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {renderChart()}
        </m.div>
      </AnimatePresence>

      <div className="mt-2">
        <BadgeEstadisticas estadisticas={estadisticas} />
      </div>
    </div>
  );
}

// ─── Sección ────────────────────────────────────────────────────────────────

function SeccionView({ seccion, encuestaId }: { seccion: SeccionResultado; encuestaId?: string }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <h4 className="text-sm font-semibold text-gray-700">{seccion.titulo}</h4>
        <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
          Paso {seccion.paso} &middot; {seccion.campos.length} campo(s)
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {seccion.campos.map((campo) => (
          <div
            key={campo.key}
            className="rounded-xl border border-gray-200 bg-panel-bg p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <h5 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3 truncate">
              {campo.label}
            </h5>
            <CampoChart campo={campo} encuestaId={encuestaId} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Componente principal ───────────────────────────────────────────────────

interface Props {
  userRole: "admin" | "consultor";
  tipoEncuesta: "egresado" | "empresa";
}

export default function MedidorEncuestas({ userRole: role, tipoEncuesta }: Props) {
  const isReady = useAuthReady();
  const [encuestas, setEncuestas] = useState<EncuestaDefinicionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resultados, setResultados] = useState<ResultadoEncuesta | null>(null);
  const [loadingResultados, setLoadingResultados] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [seccionActiva, setSeccionActiva] = useState<string | null>(null);

  const ITEMS_PER_PAGE = 6;

  const loadEncuestas = useCallback(async () => {
    setLoading(true);
    try {
      const data = await encuestaAdminApi.listar(tipoEncuesta);
      setEncuestas(data);
    } catch (error) {
      sileo.error({ description: extractErrorMessage(error) || "No se pudieron cargar las encuestas." });
    } finally {
      setLoading(false);
    }
  }, [tipoEncuesta]);

  useEffect(() => {
    if (!isReady) return;
    loadEncuestas();
  }, [isReady, loadEncuestas]);

  const handleSelect = async (id: string) => {
    setSelectedId(id);
    setLoadingResultados(true);
    setResultados(null);
    setSeccionActiva(null);
    try {
      const data = await encuestasResultadosApi.obtener(id);
      setResultados(data);
    } catch (error) {
      sileo.error({ description: extractErrorMessage(error) || "No se pudieron cargar los resultados." });
    } finally {
      setLoadingResultados(false);
    }
  };

  const totalPages = Math.ceil(encuestas.length / ITEMS_PER_PAGE);
  const paginated = encuestas.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);

  const handleExportCSV = () => {
    if (!resultados) return;
    const rows: string[] = ["Seccion,Campo,Tipo,Respuesta,Conteo,Porcentaje,IC_Inferior,IC_Superior"];
    for (const sec of resultados.secciones) {
      for (const campo of sec.campos) {
        if (campo.datos && campo.datos.length > 0) {
          for (const d of campo.datos) {
            const pct = d.porcentaje ?? 0;
            const ciL = d.ci_lower ?? "";
            const ciU = d.ci_upper ?? "";
            rows.push(`"${sec.titulo}","${campo.label}","${campo.tipo}","${d.label}",${d.valor},${pct},${ciL},${ciU}`);
          }
        } else {
          rows.push(`"${sec.titulo}","${campo.label}","${campo.tipo}","(sin datos)",0,0,,`);
        }
      }
    }
    const csv = rows.join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${resultados.nombre.replace(/\s+/g, "_")}_resultados.csv`;
    a.click();
    URL.revokeObjectURL(url);
    sileo.success({ description: "CSV exportado con IC 95%." });
  };

  const handleExportJSON = () => {
    if (!resultados) return;
    const jsonStr = JSON.stringify(resultados, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${resultados.nombre.replace(/\s+/g, "_")}_resultados.json`;
    a.click();
    URL.revokeObjectURL(url);
    sileo.success({ description: "JSON exportado correctamente." });
  };

  // ─── Secciones activa ────────────────────────────────────────────────────

  const secciones = resultados?.secciones || [];
  const seccionesMap = useMemo(() => new Map(secciones.map((s, i) => [s, i])), [secciones]);
  const seccionActual = seccionActiva
    ? secciones.find((s) => s.seccion_id === seccionActiva) || secciones[0]
    : secciones[0];

  // ─── Vista de resultados de una encuesta ─────────────────────────────────

  if (selectedId && (resultados || loadingResultados)) {
    return (
      <div className="space-y-6">
        <button
            type="button"
          onClick={() => { setSelectedId(null); setResultados(null); }}
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ChevronLeft size={16} /> Volver a encuestas
        </button>

        {loadingResultados ? (
          <div className="flex items-center justify-center py-12">
            <div className="size-6 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : resultados ? (
          <>
            {/* 3a. Encabezado */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl font-bold text-gray-900">{resultados.nombre}</h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  <Users size={12} />
                  {resultados.total_respuestas} / {resultados.total_poblacion} encuestados
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  <TrendingUp size={12} />
                  {resultados.total_poblacion > 0
                    ? ((resultados.total_respuestas / resultados.total_poblacion) * 100).toFixed(1)
                    : "0"}% tasa respuesta
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-panel-bg border border-gray-200 rounded-lg hover:bg-gray-50" title="Exportar CSV con IC 95%">
                  <FileText size={14} /> CSV
                </button>
                <button type="button" onClick={handleExportJSON} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-panel-bg border border-gray-200 rounded-lg hover:bg-gray-50" title="Exportar JSON">
                  <FileJson size={14} /> JSON
                </button>
              </div>
            </div>

            {/* 3b. Compendio KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <TarjetaKPI
                datos={[]}
                estadisticas={{
                  n: resultados.total_respuestas,
                  total_poblacion: resultados.total_poblacion,
                  tasa_respuesta: resultados.total_poblacion > 0
                    ? (resultados.total_respuestas / resultados.total_poblacion) * 100 : 0,
                  ic_95: { inferior: 0, superior: 0 },
                  chi_cuadrado_p: null,
                  numerico: null,
                }}
                titulo="Total respuestas"
              />
              <TarjetaKPI
                datos={[]}
                estadisticas={{
                  n: resultados.total_respuestas,
                  total_poblacion: resultados.total_poblacion,
                  tasa_respuesta: resultados.total_poblacion > 0
                    ? (resultados.total_respuestas / resultados.total_poblacion) * 100 : 0,
                  ic_95: { inferior: 0, superior: 0 },
                  chi_cuadrado_p: null,
                  numerico: null,
                }}
                titulo="Tasa de respuesta"
              />
              <TarjetaKPI
                datos={[]}
                estadisticas={{
                  n: resultados.secciones.reduce((acc, sec) => acc + sec.campos.length, 0),
                  total_poblacion: 0,
                  tasa_respuesta: 0,
                  ic_95: { inferior: 0, superior: 0 },
                  chi_cuadrado_p: null,
                  numerico: null,
                }}
                titulo="Campos totales"
              />
              <div className="rounded-xl border border-gray-200 bg-panel-bg p-4 shadow-sm flex flex-col justify-center">
                <Calendar size={20} className="text-gray-300 mb-1" />
                <p className="text-xs text-gray-500">Última respuesta</p>
                <p className="text-sm font-semibold text-gray-800 tabular-nums mt-0.5">
                  {new Date().toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* 3c. Navegación por secciones */}
            {secciones.length > 1 && (
              <div className="flex gap-1 border-b border-gray-200 pb-px overflow-x-auto">
                {secciones.map((sec) => {
                  const isActive = seccionActual?.seccion_id === sec.seccion_id
                    || (!seccionActiva && seccionesMap.get(sec) === 0);
                  return (
                    <button
                        type="button"
                      key={sec.seccion_id}
                      onClick={() => setSeccionActiva(sec.seccion_id || "")}
                      className={`shrink-0 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-all ${
                        isActive
                          ? "border-blue-600 text-blue-700 bg-blue-50/50"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {sec.titulo}
                      <span className="ml-1.5 text-[10px] opacity-60">({sec.campos.length})</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3d. Grilla de campos */}
            <AnimatePresence mode="wait">
              <m.div
                key={seccionActual?.seccion_id || "default"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
              >
                {seccionActual && (
                  <SeccionView seccion={seccionActual} encuestaId={selectedId} />
                )}
              </m.div>
            </AnimatePresence>
          </>
        ) : null}
      </div>
    );
  }

  // ─── Lista de encuestas ──────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {encuestas.length > 0 && (
        <div className="flex justify-end">
          <span className="text-xs text-gray-400">{encuestas.length} encuesta(s)</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : encuestas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-500 bg-gray-50 p-10 text-center">
          <BarChart3 size={36} className="mx-auto mb-3 text-gray-300" />
          <p className="text-sm text-gray-400">
            No hay encuestas para {tipoEncuesta === "egresado" ? "egresados" : "empresas"}.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.map((enc) => (
              <button
                  type="button"
                key={enc.id}
                onClick={() => handleSelect(enc.id)}
                className="text-left rounded-2xl border border-gray-200 bg-panel-bg p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-gray-900">{enc.nombre}</h3>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    enc.activa ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
                  }`}>
                    {enc.activa ? "Activa" : "Inactiva"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-500 line-clamp-2">{enc.descripcion || "Sin descripción."}</p>
                <p className="mt-3 text-xs text-gray-400">{enc.campos.length} campo(s)</p>
              </button>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                  type="button"
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                disabled={currentPage === 0}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs text-gray-400">P&aacute;g. {currentPage + 1} de {totalPages}</span>
              <button
                  type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={currentPage >= totalPages - 1}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
