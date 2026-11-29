"use client";

import { FileText, Star, CheckCircle, XCircle, X, Ban, Clock, Send, Hourglass } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface PostulacionStatsProps {
    total: number;
    postuladas: number;
    consideradas: number;
    ofertadas: number;
    rechazadas: number;
    contratadas: number;
    noContratadas: number;
    contratoPendiente: number;
    contratoAceptado: number;
    contratoRechazado: number;
    canceladas: number;
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
    return (
        <div className={`flex items-center gap-3 bg-panel-bg rounded-xl border px-4 py-3 shadow-sm ${color}`} title={`${value} ${label.toLowerCase()}`}>
            <div className="p-2 rounded-lg bg-current/10">
                <Icon size={16} className="shrink-0" />
            </div>
            <div>
                <p className="text-lg font-black leading-tight">{value}</p>
                <p className="text-[10px] text-gray-500 font-medium">{label}</p>
            </div>
        </div>
    );
}

export default function PostulacionStats({
    total, postuladas, consideradas, ofertadas,
    rechazadas, contratadas, noContratadas,
    contratoPendiente, contratoAceptado, contratoRechazado, canceladas
}: PostulacionStatsProps) {
    const allCards = [
        { label: "Total", value: total, icon: FileText, color: "text-brand-dark border-gray-500" },
        { label: "Activas", value: postuladas, icon: Clock, color: "text-blue-600 border-gray-500" },
        { label: "En consideración", value: consideradas, icon: Star, color: "text-emerald-600 border-gray-500" },
        { label: "Ofertadas", value: ofertadas, icon: Send, color: "text-amber-600 border-gray-500" },
        { label: "Contrato pendiente", value: contratoPendiente, icon: Hourglass, color: "text-amber-600 border-gray-500" },
        { label: "Contrato aceptado", value: contratoAceptado, icon: CheckCircle, color: "text-emerald-600 border-gray-500" },
        { label: "Contratadas", value: contratadas, icon: FileText, color: "text-brand-dark border-gray-500" },
        { label: "Contrato rechazado", value: contratoRechazado, icon: Ban, color: "text-red-600 border-gray-500" },
        { label: "No contratadas", value: noContratadas, icon: XCircle, color: "text-orange-600 border-gray-500" },
        { label: "Rechazadas", value: rechazadas, icon: X, color: "text-red-600 border-gray-500" },
        { label: "Canceladas", value: canceladas, icon: XCircle, color: "text-gray-500 border-gray-500" },
    ].filter(c => c.value > 0);

    const chartData = [
        { name: "Activas", value: postuladas, color: "#2563EB" },
        { name: "Consideradas", value: consideradas, color: "#059669" },
        { name: "Ofertadas", value: ofertadas, color: "#D97706" },
        { name: "Contrato pend.", value: contratoPendiente, color: "#D97706" },
        { name: "Contrato acept.", value: contratoAceptado, color: "#059669" },
        { name: "Contratadas", value: contratadas, color: "#1e3a8a" },
        { name: "Contrato rech.", value: contratoRechazado, color: "#DC2626" },
        { name: "No contratadas", value: noContratadas, color: "#EA580C" },
        { name: "Rechazadas", value: rechazadas, color: "#DC2626" },
        { name: "Canceladas", value: canceladas, color: "#6B7280" },
    ].filter(d => d.value > 0);

    if (allCards.length === 0) {
        return (
            <div className="mb-6 text-sm text-gray-500 bg-panel-bg rounded-xl border border-gray-500 px-4 py-3">
                Sin postulaciones
            </div>
        );
    }

    const chartTotal = chartData.reduce((s, d) => s + d.value, 0);

    return (
        <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
                {allCards.map(c => (
                    <StatCard key={c.label} {...c} />
                ))}
            </div>

            {chartData.length > 1 && (
                <div className="flex flex-col sm:flex-row items-center gap-4 mb-6 bg-panel-bg rounded-xl border border-gray-500 p-4">
                    <div className="w-36 h-36 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={30}
                                    outerRadius={60}
                                    paddingAngle={1}
                                >
                                    {chartData.map((entry) => (
                                        <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-x-5 gap-y-1 text-xs">
                        {chartData.map(d => {
                            const pct = chartTotal > 0 ? ((d.value / chartTotal) * 100).toFixed(0) : "0";
                            return (
                                <div key={d.name} className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                                    <span className="text-gray-500">{d.name}</span>
                                    <span className="font-semibold text-gray-800 tabular-nums">{d.value}</span>
                                    <span className="text-gray-400">({pct}%)</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </>
    );
}
