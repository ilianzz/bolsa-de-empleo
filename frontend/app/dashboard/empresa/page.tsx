"use client";

import { useEffect, useState } from "react";
import EmpresaLayout from "@/components/empresa/EmpresaLayout";
import { useAuth } from "@/context/AuthContext";
import { empresaApi } from "@/lib/empresaApi";
import type { Convocatoria } from "@/lib/types";
import { StatCard } from "@/components/stat-card/StatCard";
import { Briefcase, Users, FileText, PlusCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { showEmptyDataNotification, showConnectionError } from "@/lib/api";

export default function EmpresaDashboard() {
    const { user } = useAuth();
    const [state, setState] = useState({
        stats: {
            convocatoriasActivas: 0,
            postulacionesTotal: 0,
            contratosActivos: 0,
        },
        loading: true
    });
    
    const { stats, loading } = state;

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Obtenemos solo convocatorias para contar (optimizable en backend)
                const convocatorias = await empresaApi.getConvocatorias(1);
                const totalConvocatorias = convocatorias.total;
                const totalPostulaciones = convocatorias.items.reduce((acc: number, curr: Convocatoria) => acc + (curr.total_postulaciones || 0), 0);

                setState({
                    stats: {
                        convocatoriasActivas: totalConvocatorias,
                        postulacionesTotal: totalPostulaciones,
                        contratosActivos: 0 // Placeholder por ahora
                    },
                    loading: false
                });
            } catch (error) {
                showConnectionError(error);
                setState(prev => ({ ...prev, loading: false }));
            }
        };

        if (user) {
            fetchStats();
        }
    }, [user]);

    useEffect(() => {
        if (!loading && stats.convocatoriasActivas === 0) {
            showEmptyDataNotification("Aún no tienes convocatorias activas. Crea tu primera oferta laboral.");
        }
    }, [loading, stats.convocatoriasActivas]);

    return (
        <EmpresaLayout
            title={`Bienvenido, ${user?.nombre || "Empresa"}`}
            subtitle="Gestiona tus ofertas laborales y procesos de selección."
        >
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
                <StatCard
                    label="Convocatorias Activas"
                    value={loading ? 0 : stats.convocatoriasActivas}
                    icon={<Briefcase size={22} />}
                    color="text-blue-600"
                    bg="bg-blue-50"
                />
                <StatCard
                    label="Total Postulaciones"
                    value={loading ? 0 : stats.postulacionesTotal}
                    icon={<Users size={22} />}
                    color="text-green-600"
                    bg="bg-green-50"
                />
                <StatCard
                    label="Contratos Activos"
                    value={loading ? 0 : stats.contratosActivos}
                    icon={<FileText size={22} />}
                    color="text-purple-600"
                    bg="bg-purple-50"
                />
            </div>

            {/* Quick Actions */}
            <div className="bg-panel-bg rounded-xl shadow-sm border border-gray-500 p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Acciones Rápidas</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Link
                        href="/dashboard/empresa/convocatorias/nueva"
                        className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-gray-500 hover:border-[#F5A623] hover:bg-orange-50 transition-colors group"
                    >
                        <div className="bg-orange-100 text-[#F5A623] p-3 rounded-lg group-hover:bg-[#F5A623] group-hover:text-white transition-colors">
                            <PlusCircle size={24} />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900">Nueva Convocatoria</h3>
                            <p className="text-sm text-gray-500">Publica una oferta laboral</p>
                        </div>
                    </Link>

                    <Link
                        href="/dashboard/empresa/convocatorias"
                        className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-gray-500 hover:border-brand-dark hover:bg-emerald-50 transition-colors group"
                    >
                        <div className="bg-emerald-100 text-brand-dark p-3 rounded-lg group-hover:bg-brand-dark group-hover:text-white transition-colors">
                            <Briefcase size={24} />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900">Gestionar Ofertas</h3>
                            <p className="text-sm text-gray-500">Revisar mis convocatorias</p>
                        </div>
                    </Link>
                </div>
            </div>

            {!loading && stats.convocatoriasActivas === 0 && (
                <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6 flex gap-4 items-start">
                    <AlertCircle className="text-blue-500 shrink-0 mt-1" />
                    <div>
                        <h3 className="font-semibold text-blue-900">¡Empieza a contratar!</h3>
                        <p className="text-blue-700 mt-1">
                            Aún no tienes convocatorias activas. Crea tu primera oferta laboral para atraer talento de la universidad.
                        </p>
                        <Link href="/dashboard/empresa/convocatorias/nueva" className="inline-block mt-3 text-sm font-semibold text-blue-600 hover:underline">
                            Crear convocatoria →
                        </Link>
                    </div>
                </div>
            )}
        </EmpresaLayout>
    );
}
