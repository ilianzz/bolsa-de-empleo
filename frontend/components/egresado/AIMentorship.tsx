"use client";

import { useState, useEffect } from "react";
import { Sparkles, Target, BookOpen, TrendingUp, Loader2, AlertCircle, ExternalLink } from "lucide-react";
import { egresadoApi } from "@/lib/egresadoApi";
import Link from "next/link";

interface ConvocatoriaRec {
    id: string;
    titulo: string;
}

interface AISuggestions {
    areas_fortalecer: string[];
    cursos_recomendados: string[];
    tendencias_mercado: string[];
    analisis_perfil: string;
    convocatorias_recomendadas?: ConvocatoriaRec[];
}

export default function AIMentorship() {
    const [suggestions, setSuggestions] = useState<AISuggestions | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [vacantesRecomendadas, setVacantesRecomendadas] = useState<any[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [sugRes, recRes] = await Promise.allSettled([
                    egresadoApi.obtenerSugerenciasIA(),
                    egresadoApi.obtenerRecomendadas(1),
                ]);

                if (sugRes.status === "fulfilled" && sugRes.value.success) {
                    setSuggestions(sugRes.value.data);
                }

                if (recRes.status === "fulfilled") {
                    const filtradas = (recRes.value.items || []).filter(
                        (x: any) => x.es_recomendada_por_carrera
                    );
                    setVacantesRecomendadas(filtradas.slice(0, 3));
                }
            } catch (err) {
                console.error("Error cargando sugerencias de IA:", err);
                setError("No pudimos generar tus sugerencias en este momento. Inténtalo más tarde.");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="bg-panel-bg rounded-2xl border border-gray-500 p-8 flex flex-col items-center justify-center min-h-[300px]">
                <div className="relative">
                    <Loader2 className="size-12 text-[#18668F] animate-spin" />
                    <Sparkles className="size-6 text-[#F5A623] absolute -top-2 -right-2 animate-pulse" />
                </div>
                <p className="mt-4 text-muted-foreground font-medium animate-pulse">
                    Analizando tu perfil y el mercado actual...
                </p>
            </div>
        );
    }

    if (error || !suggestions) {
        return (
            <div className="bg-danger-bg rounded-2xl border border-danger/20 p-6 flex items-start gap-4">
                <AlertCircle className="text-danger shrink-0" size={24} />
                <p className="text-danger text-sm font-medium">{error || "Error al cargar la mentoría."}</p>
            </div>
        );
    }

    return (
        <div className="bg-panel-bg rounded-2xl border border-gray-500 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="bg-[#f4f2ee] dark:bg-surface-muted px-6 py-4 flex items-center justify-between border-b border-gray-500">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-brand-dark/10 dark:bg-brand-dark/20 rounded-lg">
                        <Sparkles className="text-brand-dark dark:text-[#F5A623]" size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-foreground">Mentoría de Carrera IA</h3>
                        <p className="text-muted-foreground text-xs">Potenciado por IA</p>
                    </div>
                </div>
            </div>

            <div className="p-6 space-y-6">
                {/* Análisis General */}
                <div className="bg-panel-bg rounded-xl p-4 border border-gray-500">
                    <p className="text-foreground text-sm leading-relaxed italic">
                        "{suggestions.analisis_perfil}"
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Áreas a fortalecer */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-[#18668F]">
                            <Target size={18} />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Por fortalecer</h4>
                        </div>
                        <ul className="space-y-2">
                            {suggestions.areas_fortalecer.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#18668F] mt-1.5 shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Cursos Recomendados */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-brand-dark">
                            <BookOpen size={18} />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Recomendaciones</h4>
                        </div>
                        <ul className="space-y-2">
                            {suggestions.cursos_recomendados?.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                    <span className="w-1.5 h-1.5 rounded-full bg-brand-dark mt-1.5 shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Tendencias del Mercado */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-[#F5A623]">
                            <TrendingUp size={18} />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Tendencias</h4>
                        </div>
                        <ul className="space-y-2">
                            {suggestions.tendencias_mercado.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623] mt-1.5 shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {vacantesRecomendadas.length > 0 && (
                    <div className="bg-panel-bg rounded-xl p-4 border border-gray-500">
                        <div className="flex items-center gap-2 text-[#18668F] mb-3">
                            <ExternalLink size={18} />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Vacantes recomendadas</h4>
                        </div>
                        <div className="space-y-2">
                            {vacantesRecomendadas.map((c: any) => (
                                <Link
                                    key={c.id}
                                    href={`/dashboard/egresado/convocatorias?id=${c.id}`}
                                    className="block p-3 rounded-lg border border-gray-500 hover:border-brand-dark hover:bg-gray-50 transition-all"
                                >
                                    <p className="text-sm font-semibold text-gray-900 truncate">{c.titulo}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{c.empresa_nombre || "Empresa"}</p>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
