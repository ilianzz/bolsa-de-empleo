"use client";

import { useEffect } from "react";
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
    TrendingUp,
    Award,
} from "lucide-react";
import { showEmptyDataNotification } from "@/lib/api";
import { sileo } from "@/lib/sileo";

import { StatCard } from "@/components/stat-card/StatCard";

export default function ConsultorHomePage() {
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

    const loading = resumenQuery.isLoading || graficasQuery.isLoading;
    const errorMsg = (resumenQuery.error || graficasQuery.error)?.message ?? null;
    const stats = resumenQuery.data && graficasQuery.data
        ? { resumen: resumenQuery.data, ...graficasQuery.data } as EstadisticasData
        : null;
    const r = resumenQuery.data;

    useEffect(() => {
        if (!loading && !errorMsg && (!stats || !r)) {
            showEmptyDataNotification("No se encontraron datos estadísticos para mostrar.");
        }
    }, [loading, errorMsg, stats, r]);

    return (
        <AdminLayout
            title="Panel del Consultor"
            subtitle="Monitor de indicadores del sistema"
        >

            {/* Tarjetas estadísticas */}
            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, skeletonIdx) => (
                        <div key={`skeleton-stat-${skeletonIdx}`} className="bg-panel-bg rounded-xl border border-gray-200 p-5 h-24 animate-pulse">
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
            ) : errorMsg ? (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                    {errorMsg}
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

            {/* Empresas top y sectores */}
            {stats && !loading && (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Sectores */}
                    <div className="bg-panel-bg rounded-xl border border-gray-200 shadow-sm p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <TrendingUp size={18} className="text-brand-dark" />
                            <h3 className="font-semibold text-gray-800 text-sm">Empleo por Sectores</h3>
                        </div>
                        {(!stats?.sectores || stats.sectores.length === 0) ? (
                            <p className="text-xs text-gray-400 text-center py-4">Sin datos aún</p>
                        ) : (
                            <div className="space-y-3">
                                {stats.sectores.slice(0, 5).map((s) => {
                                    const max = Math.max(...stats.sectores.map((x) => x.total_empleados), 1);
                                    const pct = Math.round((s.total_empleados / max) * 100);
                                    return (
                                        <div key={s.sector}>
                                            <div className="flex justify-between text-xs text-gray-600 mb-1">
                                                <span className="capitalize">{s.sector}</span>
                                                <span className="font-semibold">{s.total_empleados}</span>
                                            </div>
                                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-brand-dark to-[#F5A623] rounded-full transition-all"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Empresas top */}
                    <div className="bg-panel-bg rounded-xl border border-gray-200 shadow-sm p-5">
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
            )}
        </AdminLayout>
    );
}
