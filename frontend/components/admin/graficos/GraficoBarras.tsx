"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList, Cell } from "recharts";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface Props {
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
}

const FALLBACK_COLORS = [
  "#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444",
  "#06b6d4", "#f97316", "#6366f1", "#14b8a6", "#ec4899",
];

function CustomTooltip({ active, payload }: any) {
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

export default function GraficoBarras({ datos }: Props) {
  return (
    <div className="border border-gray-200 bg-panel-bg rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={datos} margin={{ top: 20, right: 16, left: 0, bottom: 50 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10 }}
            angle={datos.length > 4 ? -30 : 0}
            textAnchor={datos.length > 4 ? "end" : "middle"}
            height={60}
          />
          <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={48}>
            {datos.map((d, i) => (
              <Cell key={d.label} fill={d.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length]} />
            ))}
            <LabelList
              dataKey="valor"
              position="top"
              style={{ fontSize: 11, fontWeight: 600, fill: "#374151" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
