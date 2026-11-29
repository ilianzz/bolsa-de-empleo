"use client";

import { useMemo } from "react";
import type { DatoGrafico, EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface Props {
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
}

export default function TablaDetalle({ datos }: Props) {
  const maxVal = useMemo(() => Math.max(...datos.map((d) => d.valor), 1), [datos]);

  return (
    <div className="border border-gray-500 bg-panel-bg rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-surface-strong border-b border-gray-200">
              <th className="text-left px-3 py-2 font-semibold text-gray-500 uppercase tracking-wider w-6" />
              <th className="text-left px-3 py-2 font-semibold text-gray-500 uppercase tracking-wider">
                Opción
              </th>
              <th className="text-right px-3 py-2 font-semibold text-gray-500 uppercase tracking-wider tabular-nums">
                n
              </th>
              <th className="text-right px-3 py-2 font-semibold text-gray-500 uppercase tracking-wider tabular-nums">
                %
              </th>
              <th className="px-3 py-2 w-32" />
            </tr>
          </thead>
          <tbody>
            {datos.map((d, i) => {
              const pct = d.porcentaje ?? 0;
              return (
                <tr
                  key={d.label}
                  className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50 transition-colors"
                >
                  <td className="px-3 py-2">
                    <span
                      className="block w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                  </td>
                  <td className="px-3 py-2 text-gray-700 font-medium truncate max-w-[180px]">
                    {d.label}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-gray-900 tabular-nums">
                    {d.valor}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-500 tabular-nums">
                    {pct}%
                  </td>
                  <td className="px-3 py-2">
                    <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(d.valor / maxVal) * 100}%`,
                          backgroundColor: d.color,
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
