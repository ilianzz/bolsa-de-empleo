"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/AdminLayout";
import { estadisticasApi, EstadisticasData } from "@/lib/adminApi";
import { useAuthReady } from "@/lib/useAuthFetch";
import {
    GraduationCap,
    Building2,
    Megaphone,
    ClipboardList,
    Briefcase,
    Clock,
    Award,
    BarChart2,
    Calendar,
} from "lucide-react";
import { showEmptyDataNotification } from "@/lib/api";

import { StatCard } from "@/components/stat-card/StatCard";
import TarjetaKPI from "@/components/admin/graficos/TarjetaKPI";
import { getColor } from "@/lib/admin/encuestasApi";
import type { DatoGrafico } from "@/lib/admin/encuestasApi";
import type { IndicadoresCNA } from "@/lib/admin/types";

const GraficoBarras = dynamic(() => import("@/components/admin/graficos/GraficoBarras"), { ssr: false });
const GraficoCircular = dynamic(() => import("@/components/admin/graficos/GraficoCircular"), { ssr: false });

export default function AdminHomePage() {
    const isReady = useAuthReady();

    const resumenQuery = useQuery({
        queryKey: ["admin-resumen"],
        queryFn: () => estadisticasApi.obtenerResumen().catch(() => null),
        staleTime: 30000,
        retry: false,
        refetchOnWindowFocus: false,
        enabled: isReady,
    });

    const graficasQuery = useQuery({
        queryKey: ["admin-graficas"],
        queryFn: () => estadisticasApi.obtenerGraficas().catch(() => null),
        staleTime: 30000,
        retry: false,
        refetchOnWindowFocus: false,
        enabled: isReady,
    });

    const cnaQuery = useQuery({
        queryKey: ["admin-cna"],
        queryFn: () => estadisticasApi.obtenerCNA().catch(() => null),
        staleTime: 30000,
        retry: false,
        refetchOnWindowFocus: false,
        enabled: isReady,
    });

    const loading = resumenQuery.isLoading || graficasQuery.isLoading || cnaQuery.isLoading;
    const error = resumenQuery.error || graficasQuery.error || cnaQuery.error;
    const stats = resumenQuery.data && graficasQuery.data
        ? { resumen: resumenQuery.data, ...graficasQuery.data } as EstadisticasData
        : null;
    const cnaData = cnaQuery.data ?? null;

    const r = stats?.resumen;
    const empleabilidad = cnaData?.empleabilidad_por_programa || [];
    const contrataciones = stats?.contrataciones_mensuales || [];
    const modalidad = stats?.modalidad_contrato || [];

    useEffect(() => {
        if (!loading && !error && (!stats || !cnaData)) {
            showEmptyDataNotification("No se encontraron datos estadísticos para mostrar.");
        }
    }, [loading, error, stats, cnaData]);

    return (
        <AdminLayout
            title="Panel del Administrador"
            subtitle="Resumen institucional del sistema de egresados"
        >

            {/* Tarjetas estadísticas */}
            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, skeletonIdx) => (
                        <div key={`skeleton-stat-${skeletonIdx}`} className="bg-panel-bg rounded-xl border border-gray-500 p-5 h-24 animate-pulse">
                            <div className="flex items-center gap-4">
                                <div className="size-12 rounded-xl bg-gray-100" />
                                <div className="space-y-2 flex-1">
                                    <div className="h-3 bg-gray-100 rounded w-3/4" />
                                    <div className="h-6 bg-gray-100 rounded w-1/2" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                    {error?.message || "No se pudieron cargar las estadísticas."}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    <StatCard
                        label="Total Egresados"
                        value={r?.total_egresados ?? 0}
                        icon={<GraduationCap size={22} />}
                        color="text-blue-600"
                        bg="bg-blue-50"
                    />
                    <StatCard
                        label="Egresados Empleados"
                        value={r?.egresados_empleados ?? 0}
                        icon={<Briefcase size={22} />}
                        color="text-emerald-600"
                        bg="bg-emerald-50"
                    />
                    <StatCard
                        label="Empresas Registradas"
                        value={r?.total_empresas ?? 0}
                        icon={<Building2 size={22} />}
                        color="text-violet-600"
                        bg="bg-violet-50"
                    />
                    <StatCard
                        label="Convocatorias"
                        value={r?.total_convocatorias ?? 0}
                        icon={<Megaphone size={22} />}
                        color="text-orange-600"
                        bg="bg-orange-50"
                    />
                    <StatCard
                        label="Postulaciones"
                        value={r?.total_postulaciones ?? 0}
                        icon={<ClipboardList size={22} />}
                        color="text-cyan-600"
                        bg="bg-cyan-50"
                    />
                    <StatCard
                        label="Conv. Pendientes"
                        value={r?.convocatorias_pendientes ?? 0}
                        icon={<Clock size={22} />}
                        color="text-amber-600"
                        bg="bg-amber-50"
                    />
                </div>
            )}

            {/* Indicadores CNA */}
            {stats && cnaData && !loading && (
                <>
                    {/* Fila 1: Empleabilidad por Programa + Empresas Top */}
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Empleabilidad por Programa */}
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <BarChart2 size={18} className="text-brand-dark" />
                                <h3 className="font-semibold text-gray-800 text-sm">Empleabilidad por Programa Académico</h3>
                            </div>
                            {empleabilidad.length === 0 ? (
                                <p className="text-xs text-gray-400 text-center py-4">Sin datos aún</p>
                            ) : (
                                <div className="space-y-4">
                                    <TarjetaKPI
                                        datos={[]}
                                        estadisticas={{
                                            n: cnaData.total_egresados,
                                            total_poblacion: cnaData.total_egresados,
                                            tasa_respuesta: 100,
                                            ic_95: { inferior: 0, superior: 0 },
                                            chi_cuadrado_p: null,
                                            numerico: null,
                                        }}
                                        titulo={`Total: ${empleabilidad.length} programas | Tasa global: ${(empleabilidad.reduce((s, p) => s + p.empleados, 0) / (cnaData.total_egresados || 1) * 100).toFixed(1)}%`}
                                    />
                                    <GraficoBarras
                                        datos={empleabilidad.map((p) => ({
                                            label: p.programa,
                                            valor: p.empleados,
                                            porcentaje: p.tasa,
                                            color: getColor(p.programa),
                                        })) as DatoGrafico[]}
                                        estadisticas={{
                                            n: empleabilidad.length,
                                            total_poblacion: cnaData.total_egresados,
                                            tasa_respuesta: 100,
                                            ic_95: { inferior: 0, superior: 0 },
                                            chi_cuadrado_p: null,
                                            numerico: null,
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Empresas top */}
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Award size={18} className="text-[#F5A623]" />
                                <h3 className="font-semibold text-gray-800 text-sm">Empresas con más Contrataciones</h3>
                            </div>
                            {stats.empresas_aliadas.length === 0 ? (
                                <p className="text-xs text-gray-400 text-center py-4">Sin datos aún</p>
                            ) : (
                                <ol className="space-y-2">
                                    {stats.empresas_aliadas.slice(0, 5).map((e, i) => (
                                        <li key={e.empresa} className="flex items-center gap-3">
                                            <span
                                                className={`size-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0
                            ${i === 0 ? "bg-[#F5A623] text-white" : "bg-gray-100 text-gray-600"}`}
                                            >
                                                {i + 1}
                                            </span>
                                            <span className="flex-1 text-sm text-gray-700 truncate">{e.empresa}</span>
                                            <span className="text-xs font-semibold text-gray-500">
                                                {e.total_contratados}
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </div>
                    </div>

                    {/* Fila 2: Contrataciones por Mes + Modalidad */}
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Contrataciones por Mes */}
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Calendar size={18} className="text-brand-dark" />
                                <h3 className="font-semibold text-gray-800 text-sm">Evolución de Contrataciones</h3>
                            </div>
                            {contrataciones.length === 0 ? (
                                <p className="text-xs text-gray-400 text-center py-4">Sin datos aún</p>
                            ) : (
                                <GraficoBarras
                                    datos={contrataciones.map((c) => ({
                                        label: c.mes,
                                        valor: c.total,
                                        porcentaje: Math.round((c.total / Math.max(...contrataciones.map(x => x.total))) * 100),
                                        color: getColor(c.mes),
                                    })) as DatoGrafico[]}
                                    estadisticas={{
                                        n: contrataciones.length,
                                        total_poblacion: contrataciones.reduce((s, c) => s + c.total, 0),
                                        tasa_respuesta: 100,
                                        ic_95: { inferior: 0, superior: 0 },
                                        chi_cuadrado_p: null,
                                        numerico: null,
                                    }}
                                />
                            )}
                        </div>

                        {/* Distribución por Modalidad */}
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Briefcase size={18} className="text-brand-dark" />
                                <h3 className="font-semibold text-gray-800 text-sm">Contratos por Modalidad</h3>
                            </div>
                            {modalidad.length === 0 ? (
                                <p className="text-xs text-gray-400 text-center py-4">Sin datos aún</p>
                            ) : (
                                <div className="space-y-4">
                                    <TarjetaKPI
                                        datos={[]}
                                        estadisticas={{
                                            n: modalidad.reduce((s, m) => s + m.total, 0),
                                            total_poblacion: modalidad.reduce((s, m) => s + m.total, 0),
                                            tasa_respuesta: 100,
                                            ic_95: { inferior: 0, superior: 0 },
                                            chi_cuadrado_p: null,
                                            numerico: null,
                                        }}
                                        titulo="Total Contratos con Modalidad"
                                    />
                                    <GraficoCircular
                                        datos={modalidad.map((m) => ({
                                            label: m.modalidad.charAt(0).toUpperCase() + m.modalidad.slice(1),
                                            valor: m.total,
                                            porcentaje: m.porcentaje,
                                            color: getColor(m.modalidad),
                                        })) as DatoGrafico[]}
                                        estadisticas={{
                                            n: modalidad.length,
                                            total_poblacion: modalidad.reduce((s, m) => s + m.total, 0),
                                            tasa_respuesta: 100,
                                            ic_95: { inferior: 0, superior: 0 },
                                            chi_cuadrado_p: null,
                                            numerico: null,
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </AdminLayout>
    );
}
