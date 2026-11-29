"use client";

import { DatoGrafico } from "@/lib/admin/encuestasApi";

interface NubePalabrasProps {
  datos: DatoGrafico[];
}

export default function NubePalabras({ datos }: NubePalabrasProps) {
  if (!datos.length) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
        Sin datos para mostrar
      </div>
    );
  }

  const valores = datos.map((d) => d.valor);
  const maxVal = Math.max(...valores);
  const minVal = Math.min(...valores);
  const range = maxVal - minVal || 1;

  return (
    <div className="flex flex-wrap gap-3 p-4 items-center justify-center min-h-[120px]">
      {datos.map((d) => {
        const ratio = (d.valor - minVal) / range;
        const fontSize = 0.7 + ratio * 1.8;
        const opacity = 0.5 + ratio * 0.5;

        return (
          <span
            key={d.label}
            className="inline-block cursor-default transition-all duration-200 ease-out hover:scale-110"
            style={{
              fontSize: `${fontSize}rem`,
              color: d.color,
              opacity,
            }}
            title={`${d.label}: ${d.valor} (${d.porcentaje}%)`}
          >
            {d.label}
          </span>
        );
      })}
    </div>
  );
}
