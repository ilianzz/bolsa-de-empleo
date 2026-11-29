"use client";

import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface Props {
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
  titulo?: string;
  className?: string;
}

export default function TarjetaKPI({ datos, estadisticas, titulo, className = "" }: Props) {
  const totalDatos = datos.reduce((s, d) => s + d.valor, 0);

  const items = titulo
    ? [{ label: titulo, valor: estadisticas.n, total: estadisticas.total_poblacion }]
    : datos.map((d) => ({
        label: d.label,
        valor: d.valor,
        total: totalDatos,
        color: d.color,
      }));

  return (
    <div className={`bg-panel-bg rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border ${className || "border-gray-200"}`}>
      {items.map((item) => {
        const pct = item.total > 0 ? ((item.valor / item.total) * 100).toFixed(1) : "0.0";
        return (
          <div key={item.label}>
            <p className="text-3xl font-bold text-gray-900 tabular-nums tracking-tight">
              {item.valor}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {item.label}
              <span className="text-gray-400 ml-1">({pct}%)</span>
            </p>
            <div className="mt-2 w-full h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(Number(pct), 100)}%`,
                  backgroundColor: "color" in item ? (item as any).color : "#2563EB",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
