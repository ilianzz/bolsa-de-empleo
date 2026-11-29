"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface Props {
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as DatoGrafico;
  return (
    <div className="bg-panel-bg border border-gray-200 rounded-lg shadow-sm px-3 py-2 text-xs">
      <p className="font-semibold text-gray-800">{d.label}</p>
      <p className="text-gray-500 tabular-nums">{d.valor} ({d.porcentaje}%)</p>
      {d.ci_lower != null && d.ci_upper != null && (
        <p className="text-gray-400 tabular-nums">IC 95%: [{d.ci_lower}% – {d.ci_upper}%]</p>
      )}
    </div>
  );
}

export default function GraficoLinea({ datos }: Props) {
  return (
    <div className="border border-gray-200 bg-panel-bg rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={datos} margin={{ top: 20, right: 16, left: 0, bottom: 50 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10 }}
            angle={datos.length > 6 ? -30 : 0}
            textAnchor={datos.length > 6 ? "end" : "middle"}
            height={60}
          />
          <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Line
            type="monotone"
            dataKey="valor"
            stroke="#2563EB"
            strokeWidth={2}
            dot={{ fill: "#2563EB", r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
