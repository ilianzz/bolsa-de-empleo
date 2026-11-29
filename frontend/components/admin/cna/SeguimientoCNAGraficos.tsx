"use client";

import { useMemo, useState } from "react";
import { TrendingUp, Users, Briefcase, BarChart3, ChevronDown, ChevronUp, Award, FileText, Send } from "lucide-react";
import dynamic from "next/dynamic";
import type { SeguimientoEgresadosCNA } from "@/lib/admin/types";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

const GraficoBarras = dynamic(() => import("@/components/admin/graficos/GraficoBarras"), { ssr: false });
const GraficoCircular = dynamic(() => import("@/components/admin/graficos/GraficoCircular"), { ssr: false });
import TablaDetalle from "@/components/admin/graficos/TablaDetalle";
import BadgeEstadisticas from "@/components/admin/graficos/BadgeEstadisticas";
import ModalDetallePrograma from "@/components/admin/graficos/ModalDetallePrograma";

interface Props {
    seguimiento: SeguimientoEgresadosCNA | null;
}

const CHART_COLORS = [
    "#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444",
    "#06b6d4", "#f97316", "#6366f1", "#14b8a6", "#ec4899",
];

function buildDatosFromObjects<T extends Record<string, unknown>>(
    items: T[] | undefined,
    labelKey: string,
    valueKey: string,
): DatoGrafico[] {
    if (!items || !Array.isArray(items)) return [];
    const total = items.reduce((s, d) => s + (Number(d[valueKey]) || 0), 0);
    return items
        .map((d, i) => ({
            label: String(d[labelKey] || "Sin dato"),
            valor: Number(d[valueKey]) || 0,
            porcentaje: total > 0 ? Math.round(((Number(d[valueKey]) || 0) / total) * 1000) / 10 : 0,
            color: CHART_COLORS[i % CHART_COLORS.length],
        }))
        .filter((d) => d.valor > 0)
        .sort((a, b) => b.valor - a.valor);
}

function computeEstadisticas(datos: DatoGrafico[]): EstadisticasCampo {
    const total = datos.reduce((s, d) => s + d.valor, 0);
    return {
        n: total,
        total_poblacion: total,
        tasa_respuesta: 100,
        ic_95: { inferior: 0, superior: 0 },
        chi_cuadrado_p: null,
        numerico: null,
    };
}

function GraficaSeguimiento({
    titulo,
    icon: Icon,
    datos,
}: {
    titulo: string;
    icon: React.ElementType;
    datos: DatoGrafico[];
}) {
    const [expanded, setExpanded] = useState(false);
    const estadisticas = useMemo(() => computeEstadisticas(datos), [datos]);

    if (!datos.length) return null;

    return (
        <section className="bg-panel-bg rounded-2xl border border-gray-500 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-50 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Icon size={14} className="text-emerald-600" />
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest">{titulo}</h4>
                </div>
                <div className="flex items-center gap-1">
                    <ModalDetallePrograma
                        titulo={`${titulo} — Vista completa`}
                        datos={datos}
                        estadisticas={estadisticas}
                    />
                    <button
                        type="button"
                        onClick={() => setExpanded(!expanded)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
                        title={expanded ? "Colapsar" : "Expandir"}
                    >
                        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                </div>
            </div>
            <div className="p-4">
                <GraficoBarras datos={datos} estadisticas={estadisticas} />
                {expanded && (
                    <div className="mt-4 border-t border-gray-100 pt-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div>
                                <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Tabla Detallada</h5>
                                <TablaDetalle datos={datos} estadisticas={estadisticas} />
                            </div>
                            <div>
                                <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Distribución porcentual</h5>
                                <GraficoCircular datos={datos} estadisticas={estadisticas} innerRadius={30} />
                            </div>
                        </div>
                        <div className="mt-4">
                            <BadgeEstadisticas estadisticas={estadisticas} />
                        </div>
                    </div>
                )}
                <div className="mt-2">
                    <BadgeEstadisticas estadisticas={estadisticas} />
                </div>
            </div>
        </section>
    );
}

export default function SeguimientoCNAGraficos({ seguimiento }: Props) {
    const datosVinculacion = useMemo(
        () => buildDatosFromObjects(seguimiento?.distribucion_tipos_vinculacion, "tipo", "total"),
        [seguimiento],
    );
    const datosNivelesCargo = useMemo(
        () => buildDatosFromObjects(seguimiento?.distribucion_niveles_cargo, "nivel", "total"),
        [seguimiento],
    );
    const datosSectores = useMemo(
        () => buildDatosFromObjects(seguimiento?.distribucion_sectores, "sector", "total"),
        [seguimiento],
    );
    const datosGeografia = useMemo(
        () => buildDatosFromObjects(seguimiento?.distribucion_geografica, "ciudad", "total"),
        [seguimiento],
    );
    const datosSalarios = useMemo(
        () => buildDatosFromObjects(seguimiento?.distribucion_salarios, "rango", "cantidad"),
        [seguimiento],
    );

    const multiplesTitulaciones = useMemo(() => {
        if (!seguimiento) return 0;
        return seguimiento.con_movilidad_laboral ?? 0;
    }, [seguimiento]);

    const datosFormacion = useMemo((): DatoGrafico[] => {
        if (!seguimiento) return [];
        const total = seguimiento.total_egresados ?? 0;
        const con1 = total - multiplesTitulaciones;
        const con2 = multiplesTitulaciones;
        if (total === 0) return [];
        return [
            { label: "Con 1 titulación", valor: con1, porcentaje: total > 0 ? Math.round((con1 / total) * 1000) / 10 : 0, color: CHART_COLORS[0] },
            { label: "Con 2+ titulaciones", valor: con2, porcentaje: total > 0 ? Math.round((con2 / total) * 1000) / 10 : 0, color: CHART_COLORS[1] },
        ].filter((d) => d.valor > 0);
    }, [seguimiento, multiplesTitulaciones]);

    if (!seguimiento) return null;

    return (
        <div className="space-y-6">
            {/* KPIs principales - solo métricas medibles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                <div className="bg-panel-bg rounded-xl border border-gray-500 p-3">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Egresados</p>
                    <p className="text-lg font-black text-slate-800 tabular-nums">{seguimiento.total_egresados}</p>
                </div>
                <div className="bg-panel-bg rounded-xl border border-gray-500 p-3">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Con Vinculación</p>
                    <p className="text-lg font-black text-emerald-600 tabular-nums">{seguimiento.con_vinculacion_registrada}</p>
                    <p className="text-[10px] text-slate-500">{seguimiento.porcentaje_vinculacion}% del total</p>
                </div>
                <div className="bg-panel-bg rounded-xl border border-gray-500 p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                        <Send size={10} className="text-blue-500" />
                        <p className="text-[10px] text-slate-400 uppercase font-semibold">Participación</p>
                    </div>
                    <p className="text-lg font-black text-blue-600 tabular-nums">{seguimiento.egresados_con_postulacion ?? 0}</p>
                    <p className="text-[10px] text-slate-500">{seguimiento.porcentaje_postulacion ?? 0}% postularon al menos 1 vez</p>
                </div>
                <div className="bg-panel-bg rounded-xl border border-gray-500 p-3">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Movilidad Laboral</p>
                    <p className="text-lg font-black text-purple-600 tabular-nums">{seguimiento.porcentaje_movilidad}%</p>
                    <p className="text-[10px] text-slate-500">Cambios de empleo</p>
                </div>
            </div>

            {/* Gráficas de distribución laboral */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <GraficaSeguimiento
                    titulo="Tipo de Vinculación Laboral"
                    icon={Briefcase}
                    datos={datosVinculacion}
                />
                <GraficaSeguimiento
                    titulo="Nivel de Cargo"
                    icon={TrendingUp}
                    datos={datosNivelesCargo}
                />
                <GraficaSeguimiento
                    titulo="Sector Económico con Empleabilidad"
                    icon={BarChart3}
                    datos={datosSectores}
                />
                <GraficaSeguimiento
                    titulo="Ubicación Geográfica del Empleo"
                    icon={Users}
                    datos={datosGeografia}
                />
                {datosSalarios.length > 0 && (
                    <GraficaSeguimiento
                        titulo="Distribución Salarial"
                        icon={Award}
                        datos={datosSalarios}
                    />
                )}
            </div>

            {/* Formación y Titulaciones - gráfica dinámica */}
            {datosFormacion.length > 0 && (
                <section className="bg-panel-bg rounded-2xl border border-gray-500 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <FileText size={14} className="text-blue-600" />
                            <div>
                                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest">Formación y Titulaciones</h4>
                                <p className="text-[10px] text-slate-400 mt-0.5">Distribución de titulaciones entre egresados</p>
                            </div>
                        </div>
                        <ModalDetallePrograma
                            titulo="Formación y Titulaciones — Vista completa"
                            datos={datosFormacion}
                            estadisticas={computeEstadisticas(datosFormacion)}
                        />
                    </div>
                    <div className="p-4">
                        <GraficaSeguimientoInner datos={datosFormacion} />
                    </div>
                </section>
            )}

        </div>
    );
}

function GraficaSeguimientoInner({ datos }: { datos: DatoGrafico[] }) {
    const [expanded, setExpanded] = useState(false);
    const estadisticas = useMemo(() => computeEstadisticas(datos), [datos]);

    return (
        <div>
            <div className="flex items-center justify-end mb-2">
                <button
                    type="button"
                    onClick={() => setExpanded(!expanded)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
                    title={expanded ? "Colapsar" : "Expandir"}
                >
                    {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
            </div>
            <GraficoBarras datos={datos} estadisticas={estadisticas} />
            {expanded && (
                <div className="mt-4 border-t border-gray-100 pt-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                            <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Tabla Detallada</h5>
                            <TablaDetalle datos={datos} estadisticas={estadisticas} />
                        </div>
                        <div>
                            <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Distribución porcentual</h5>
                            <GraficoCircular datos={datos} estadisticas={estadisticas} innerRadius={30} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <BadgeEstadisticas estadisticas={estadisticas} />
                    </div>
                </div>
            )}
            <div className="mt-2">
                <BadgeEstadisticas estadisticas={estadisticas} />
            </div>
        </div>
    );
}
