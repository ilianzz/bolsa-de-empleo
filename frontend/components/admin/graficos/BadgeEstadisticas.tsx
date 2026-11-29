"use client";

import { EstadisticasCampo } from "@/lib/admin/encuestasApi";

interface BadgeEstadisticasProps {
  estadisticas: EstadisticasCampo;
}

const BADGE_COLORS = {
  default:
    "bg-muted text-muted-foreground border-gray-500",
  green:
    "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700",
  gray:
    "bg-gray-100 text-gray-600 border-gray-300 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600",
};

export default function BadgeEstadisticas({ estadisticas }: BadgeEstadisticasProps) {
  const { n, total_poblacion, tasa_respuesta, ic_95, chi_cuadrado_p, numerico } =
    estadisticas;

  return (
    <div className="flex gap-1.5 flex-wrap">
      <Badge label="n" value={n.toString()} />

      <Badge
        label="Tasa"
        value={`${tasa_respuesta.toFixed(1)}%`}
        title={`${n} / ${total_poblacion}`}
      />

      <Badge
        label="IC 95%"
        value={`±${((ic_95.superior - ic_95.inferior) / 2).toFixed(1)}%`}
        title={`[${ic_95.inferior.toFixed(1)}% – ${ic_95.superior.toFixed(1)}%]`}
      />

      {chi_cuadrado_p !== null && chi_cuadrado_p !== undefined && (
        <Badge
          label="χ² p"
          value={chi_cuadrado_p < 0.001 ? "<0.001" : chi_cuadrado_p.toFixed(4)}
          variant={chi_cuadrado_p < 0.05 ? "green" : "gray"}
        />
      )}

      {numerico && (
        <>
          <Badge label="Media" value={numerico.media.toFixed(1)} />
          <Badge label="Mediana" value={numerico.mediana.toFixed(1)} />
          <Badge label="DE" value={numerico.std.toFixed(2)} />
        </>
      )}
    </div>
  );
}

function Badge({
  label,
  value,
  variant = "default",
  title,
}: {
  label: string;
  value: string;
  variant?: "default" | "green" | "gray";
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md border ${BADGE_COLORS[variant]}`}
    >
      <span className="opacity-70">{label}:</span>
      <span className="tabular-nums">{value}</span>
    </span>
  );
}
