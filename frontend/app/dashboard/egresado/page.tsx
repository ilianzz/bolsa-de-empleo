"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
const EncuestaPertinenciaModal = dynamic(() => import("@/components/egresado/EncuestaPertinenciaModal"), { ssr: false });
import { egresadoApi, EgresadoPerfil, Postulacion } from "@/lib/egresadoApi";
import { useAuthReady } from "@/lib/useAuthFetch";
import { showEmptyDataNotification } from "@/lib/api";
import Link from "next/link";
import {
    FileUser,
    Briefcase,
    ClipboardList,
    Megaphone,
    CheckCircle,
    Clock,
    UserCircle,
    Sparkles,
    MapPin,
    Building2,
} from "lucide-react";
import AIMentorship from "@/components/egresado/AIMentorship";

// Componente StatCard copiado/adaptado del Admin para consistencia visual
interface StatCardProps {
    label: string;
    value: number | string;
    icon: React.ReactNode;
    color: string;
    bg: string;
}

function StatCard({ label, value, icon, color, bg }: StatCardProps) {
    return (
        <div className="bg-panel-bg rounded-xl border border-gray-500 p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
            <div className={`size-12 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                <div className={color}>{icon}</div>
            </div>
            <div>
                <p className="text-xs text-gray-500 font-medium">{label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
            </div>
        </div>
    );
}

export default function EgresadoHomePage() {
    const [state, setState] = useState<{
        perfil: EgresadoPerfil | null;
        stats: { postulaciones: number; convocatorias: number; pendientes: number };
        recomendadas: any[];
        loading: boolean;
    }>({
        perfil: null,
        stats: { postulaciones: 0, convocatorias: 0, pendientes: 0 },
        recomendadas: [],
        loading: true,
    });

    const { perfil, stats, recomendadas, loading } = state;
    const isReady = useAuthReady();

    useEffect(() => {
        if (!isReady) return;
        const fetchData = async () => {
            const [perfilData, postulacionesData, convocatoriasData, recomendadasData] = await Promise.all([
                egresadoApi.obtenerPerfil().catch(() => null),
                egresadoApi.misPostulaciones().catch(() => ({ items: [], total: 0 })),
                egresadoApi.listarConvocatorias({ page: 1 }).catch(() => ({ total: 0 })),
                egresadoApi.obtenerRecomendadas(1).catch(() => ({ items: [], total: 0 })),
            ]);

            const totalPostulaciones = (postulacionesData as any).total ?? 0;
            const totalConvocatorias = (convocatoriasData as any).total ?? 0;

            setState({
                perfil: perfilData as EgresadoPerfil | null,
                stats: {
                    postulaciones: totalPostulaciones,
                    convocatorias: totalConvocatorias,
                    pendientes: ((postulacionesData as any).items ?? []).filter((x: Postulacion) => x.estado === 'PENDIENTE').length
                },
                recomendadas: ((recomendadasData as any).items ?? []).filter((x: any) => x.es_recomendada_por_carrera).slice(0, 3),
                loading: false,
            });

            if (totalPostulaciones === 0 && totalConvocatorias === 0) {
                showEmptyDataNotification("Aún no hay datos disponibles en tu panel. Explora las convocatorias para comenzar.");
            }
        };
        fetchData();
    }, [isReady]);

    // Calcular progreso
    let progress = 20;
    if (perfil?.foto_perfil) progress += 10;
    if (perfil?.resumen_profesional) progress += 20;
    if ((perfil?.educacion?.length ?? 0) > 0) progress += 20;
    if ((perfil?.experiencias?.length ?? 0) > 0) progress += 20;
    if ((perfil?.habilidades?.length ?? 0) > 0) progress += 10;

    return (
        <EgresadoLayout
            title="Panel Egresado"
            subtitle={`Bienvenido, ${perfil?.nombre || 'Usuario'}`}
        >
            <EncuestaPertinenciaModal />
            {loading ? (

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
                    {[1, 2, 3].map(id => (
                        <div key={id} className="bg-white rounded-xl border border-gray-500 p-5 h-24"></div>
                    ))}
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Tarjetas de Estadísticas (Estilo Admin) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        <StatCard
                            label="Perfil Completado"
                            value={`${progress}%`}
                            icon={<UserCircle size={22} />}
                            color="text-emerald-600"
                            bg="bg-emerald-50"
                        />
                        <StatCard
                            label="Convocatorias"
                            value={stats.convocatorias}
                            icon={<Megaphone size={22} />}
                            color="text-orange-600"
                            bg="bg-orange-50"
                        />
                        <StatCard
                            label="Mis Postulaciones"
                            value={stats.postulaciones}
                            icon={<ClipboardList size={22} />}
                            color="text-blue-600"
                            bg="bg-blue-50"
                        />
                    </div>

                    {/* Sección Principal dividida (Estilo Admin) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                        {/* Estado del Perfil */}
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <FileUser size={18} className="text-brand-dark" />
                                <h3 className="font-semibold text-gray-800 text-sm">Estado de tu Perfil</h3>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-600 flex items-center gap-2">
                                        <div className={`size-2 rounded-full ${perfil?.resumen_profesional ? 'bg-emerald-500' : 'bg-gray-300'}`}></div>
                                        Resumen Profesional
                                    </span>
                                    <span className={perfil?.resumen_profesional ? "text-emerald-600 font-medium" : "text-gray-400"}>
                                        {perfil?.resumen_profesional ? "Completado" : "Pendiente"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-600 flex items-center gap-2">
                                        <div className={`size-2 rounded-full ${perfil?.experiencias?.length ? 'bg-emerald-500' : 'bg-gray-300'}`}></div>
                                        Experiencia Laboral
                                    </span>
                                    <span className={perfil?.experiencias?.length ? "text-emerald-600 font-medium" : "text-gray-400"}>
                                        {perfil?.experiencias?.length ? `${perfil.experiencias.length} Reg.` : "Pendiente"}
                                    </span>
                                </div>

                                <div className="mt-4 pt-4 border-t border-gray-100">
                                    <Link href="/dashboard/egresado/mi-informacion" className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline">
                                        Completar mi información &rarr;
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Accesos / Avisos */}
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Briefcase size={18} className="text-[#F5A623]" />
                                <h3 className="font-semibold text-gray-800 text-sm">Actividad Reciente</h3>
                            </div>

                            {stats.postulaciones === 0 ? (
                                <div className="text-center py-6">
                                    <p className="text-xs text-gray-400 mb-2">No has realizado postulaciones aún.</p>
                                    <Link href="/dashboard/egresado/convocatorias" className="inline-block px-4 py-2 bg-brand-dark text-white text-xs font-bold rounded-lg hover:bg-[#004d3a] transition-colors">
                                        Ver Convocatorias
                                    </Link>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3 p-2 rounded-lg bg-panel-bg border border-gray-500">
                                        <div className="size-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                            <Clock size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-800">Postulaciones Pendientes</p>
                                            <p className="text-xs text-gray-500">{stats.pendientes} en revisión</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-2 rounded-lg bg-panel-bg border border-gray-500">
                                        <div className="size-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                            <CheckCircle size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-800">Aceptadas</p>
                                            <p className="text-xs text-gray-500">Revisa tu correo</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Convocatorias Recomendadas */}
                    {recomendadas.length > 0 && (
                        <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Sparkles size={18} className="text-[#F5A623]" />
                                <h3 className="font-semibold text-gray-800 text-sm">Recomendadas para ti</h3>
                            </div>
                            <div className="space-y-3">
                                {recomendadas.map((r: any) => (
                                    <Link
                                        key={r.id}
                                        href="/dashboard/egresado/convocatorias"
                                        className="block p-3 rounded-lg border border-gray-500 hover:border-brand-dark hover:bg-gray-50 transition-all"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 truncate">{r.titulo}</p>
                                                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                                    <span className="flex items-center gap-1"><Building2 size={12} />{r.empresa_nombre || "Empresa"}</span>
                                                    {r.ubicacion && <span className="flex items-center gap-1"><MapPin size={12} />{r.ubicacion}</span>}
                                                </div>
                                            </div>
                                            {r.ollama_stars && (
                                                <span className="shrink-0 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                                                    {"★".repeat(Math.round(r.ollama_stars))}
                                                </span>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                                <Link
                                    href="/dashboard/egresado/convocatorias"
                                    className="block text-center text-xs font-semibold text-blue-600 hover:text-blue-800 pt-1"
                                >
                                    Ver todas las convocatorias →
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* Mentoría IA */}
                    <AIMentorship />
                </div>
            )}
        </EgresadoLayout>
    );
}
