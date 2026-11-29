"use client";

import { useMemo } from "react";
import { MapPin } from "lucide-react";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface Props {
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
}

export default function GraficoMapa({ datos }: Props) {
  const maxVal = useMemo(() => Math.max(...datos.map((d) => d.valor), 1), [datos]);
  const total = useMemo(() => datos.reduce((s, d) => s + d.valor, 0), [datos]);

  if (!datos.length) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
        Sin datos geográficos
      </div>
    );
  }

  return (
    <div className="border border-gray-200 bg-panel-bg rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-3">
        <MapPin size={14} className="text-blue-500" />
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Distribución geográfica</span>
      </div>
      <div className="space-y-2">
        {datos.map((d) => {
          const pct = total > 0 ? ((d.valor / total) * 100).toFixed(1) : "0.0";
          return (
            <div key={d.label} className="flex items-center gap-3">
              <span className="w-24 text-xs font-medium text-gray-700 truncate shrink-0">{d.label}</span>
              <div className="flex-1 h-5 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full rounded-full flex items-center justify-end pr-2 text-[10px] font-bold text-white transition-all"
                  style={{
                    width: `${(d.valor / maxVal) * 100}%`,
                    minWidth: d.valor / maxVal > 0.1 ? "3rem" : "0",
                    backgroundColor: d.color || "#2563EB",
                  }}
                >
                  {d.valor / maxVal > 0.1 ? d.valor : null}
                </div>
              </div>
              <span className="w-14 text-right text-xs text-gray-500 tabular-nums shrink-0">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
