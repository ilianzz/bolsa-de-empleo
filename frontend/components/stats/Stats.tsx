
"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import api from "@/lib/api";

interface StatData {
    egresados: number;
    vacantes: number;
    empresas: number;
    vinculacion: number;
    convocatorias: number;
}

export default function Stats() {

    const [data, setData] = useState<StatData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();
        const fetchStats = async () => {
            try {
                const response = await api.get("stats/", { signal: controller.signal });
                if (response.data.success) {
                    const d = response.data.data || {};
                    setData({
                        egresados: d.total_egresados ?? d.egresados ?? 0,
                        vacantes: d.total_vacantes ?? d.vacantes ?? 0,
                        empresas: d.total_empresas ?? d.empresas ?? 0,
                        vinculacion: Math.round(d.tasa_empleabilidad ?? d.vinculacion ?? 0),
                        convocatorias: d.total_convocatorias ?? d.convocatorias ?? 0,
                    });
                }
            } catch (error) {
                if (axios.isCancel(error) || (error as Error).name === 'AbortError') return;
                console.error("Error fetching stats:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
        return () => controller.abort();
    }, []);

    const formatNumber = (num: number) => {
        if (num >= 1000) {
            return `+${(num / 1000).toFixed(1)}k`;
        }
        return `+${num}`;
    };

    const stats = [
        {
            value: loading ? "..." : formatNumber(data?.egresados || 0),
            label: "EGRESADOS",
            color: "text-gray-900"
        },
        {
            value: loading ? "..." : formatNumber(data?.convocatorias || 0),
            label: "CONVOCATORIAS",
            color: "text-gray-900"
        },
        {
            value: loading ? "..." : formatNumber(data?.vacantes || 0),
            label: "VACANTES",
            color: "text-gray-900"
        },
        {
            value: loading ? "..." : (data?.empresas || 0).toString(),
            label: "EMPRESAS",
            color: "text-gray-900"
        },
        {
            value: loading ? "..." : `${data?.vinculacion || 0}%`,
            label: "VINCULACIÓN",
            color: "text-gray-900"
        },
    ];

    return (
        <div className="bg-background py-16 border border-gay-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 text-center">
                    {stats.map((stat) => (
                        <div key={stat.label} className="flex flex-col items-center">
                            <span className={`text-3xl md:text-4xl lg:text-5xl font-bold mb-2 ${stat.color}`}>
                                {stat.value}
                            </span>
                            <span className="text-[10px] md:text-xs font-bold text-primary-blue tracking-widest uppercase">
                                {stat.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
