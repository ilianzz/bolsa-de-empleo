"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface Props {
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
  innerRadius?: number;
}

const FALLBACK_COLORS = [
  "#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444",
  "#06b6d4", "#f97316", "#6366f1", "#14b8a6", "#ec4899",
];

function CustomTooltipCircular({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as DatoGrafico;
  return (
    <div className="bg-panel-bg border border-gray-200 rounded-lg shadow-sm px-3 py-2 text-xs">
      <p className="font-semibold text-gray-800">{d.label}</p>
      <p className="text-gray-500 tabular-nums">{d.valor} respuestas ({d.porcentaje}%)</p>
      {d.ci_lower != null && d.ci_upper != null && (
        <p className="text-gray-400 tabular-nums">IC 95%: [{d.ci_lower}% – {d.ci_upper}%]</p>
      )}
    </div>
  );
}

export default function GraficoCircular({ datos, innerRadius = 0 }: Props) {
  const total = useMemo(() => datos.reduce((s, d) => s + d.valor, 0), [datos]);

  return (
    <div className="border border-gray-200 bg-panel-bg rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={datos}
            dataKey="valor"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={85}
            paddingAngle={1}
            label={({ label, valor }: any) => {
              const pct = total > 0 ? ((valor / total) * 100).toFixed(1) : "0.0";
              return `${pct}%`;
            }}
            labelLine
          >
            {datos.map((d, i) => (
              <Cell key={d.label} fill={d.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length]} stroke="transparent" />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltipCircular />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2">
        {datos.map((d, i) => {
          const pct = total > 0 ? ((d.valor / total) * 100).toFixed(1) : "0.0";
          const bgColor = d.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
          return (
            <div key={d.label} className="flex items-center gap-1.5 text-xs">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: bgColor }} />
              <span className="text-gray-600">{d.label}</span>
              <span className="font-semibold text-gray-800 tabular-nums">{d.valor}</span>
              <span className="text-gray-400 tabular-nums">({pct}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
