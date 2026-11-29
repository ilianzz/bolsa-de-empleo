"use client";

import { Maximize2 } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import TablaDetalle from "./TablaDetalle";
import GraficoBarras from "./GraficoBarras";
import GraficoCircular from "./GraficoCircular";
import BadgeEstadisticas from "./BadgeEstadisticas";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";
import { useState } from "react";

interface Props {
    titulo: string;
    datos: DatoGrafico[];
    estadisticas: EstadisticasCampo;
}

export default function ModalDetallePrograma({ titulo, datos, estadisticas }: Props) {
    const [open, setOpen] = useState(false);
    const [activeView, setActiveView] = useState<"barras" | "tabla" | "circular">("barras");

    if (datos.length === 0) return null;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                title="Ampliar vista"
                className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
                <Maximize2 size={14} />
            </button>

            <ModalShell open={open} onClose={() => setOpen(false)} title={titulo} maxWidth="6xl">
                <div className="space-y-6">
                    {/* View selector */}
                    <div className="flex gap-2 border-b border-gray-200 pb-2">
                        {[
                            { key: "barras" as const, label: "Gráfico de Barras" },
                            { key: "circular" as const, label: "Gráfico Circular" },
                            { key: "tabla" as const, label: "Tabla Detallada" },
                        ].map((view) => (
                            <button
                                key={view.key}
                                type="button"
                                onClick={() => setActiveView(view.key)}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                    activeView === view.key
                                        ? "bg-brand-dark text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                            >
                                {view.label}
                            </button>
                        ))}
                    </div>

                    {/* Chart content */}
                    <div className="min-h-[300px]">
                        {activeView === "barras" && <GraficoBarras datos={datos} estadisticas={estadisticas} />}
                        {activeView === "circular" && <GraficoCircular datos={datos} estadisticas={estadisticas} innerRadius={30} />}
                        {activeView === "tabla" && <TablaDetalle datos={datos} estadisticas={estadisticas} />}
                    </div>

                    {/* Statistics badges */}
                    <BadgeEstadisticas estadisticas={estadisticas} />

                    {/* All records table */}
                    <div className="border-t border-gray-200 pt-4">
                        <h4 className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-3">Todos los registros</h4>
                        <div className="max-h-80 overflow-y-auto border border-gray-500 rounded-xl">
                            <table className="w-full text-xs">
                                <thead className="sticky top-0 bg-gray-50">
                                    <tr className="border-b border-gray-200">
                                        <th className="text-left px-3 py-2 font-semibold text-gray-500 uppercase">#</th>
                                        <th className="text-left px-3 py-2 font-semibold text-gray-500 uppercase">Programa / Opción</th>
                                        <th className="text-right px-3 py-2 font-semibold text-gray-500 uppercase">Cantidad</th>
                                        <th className="text-right px-3 py-2 font-semibold text-gray-500 uppercase">Porcentaje</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {datos.map((d, i) => (
                                        <tr key={d.label} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                            <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                                            <td className="px-3 py-2 font-medium text-gray-800">{d.label}</td>
                                            <td className="px-3 py-2 text-right font-semibold text-gray-900 tabular-nums">{d.valor}</td>
                                            <td className="px-3 py-2 text-right text-gray-500 tabular-nums">{d.porcentaje}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </ModalShell>
        </>
    );
}
