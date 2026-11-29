import api from "../api";

const COLOR_PALETTE = [
  "#2563EB", "#059669", "#DC2626", "#D97706", "#7C3AED",
  "#0891B2", "#DB2777", "#65A30D", "#0D9488", "#4F46E5",
  "#EA580C", "#9333EA", "#0284C7", "#16A34A", "#E11D48",
  "#CA8A04", "#6366F1", "#EC4899", "#14B8A6", "#F97316",
];

export function getColor(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = ((hash << 5) - hash + label.charCodeAt(i)) | 0;
  }
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length];
}

export interface DatoGrafico {
  label: string;
  valor: number;
  porcentaje: number;
  color: string;
  ci_lower?: number;
  ci_upper?: number;
}

export interface Ic95 {
  inferior: number;
  superior: number;
}

export interface NumericStats {
  n: number;
  media: number;
  mediana: number;
  std: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
}

export interface EstadisticasCampo {
  n: number;
  total_poblacion: number;
  tasa_respuesta: number;
  ic_95: Ic95;
  chi_cuadrado_p: number | null;
  numerico: NumericStats | null;
}

export interface ResultadoCampo {
  key: string;
  label: string;
  tipo: string;
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
}

export interface SeccionResultado {
  seccion_id?: string;
  titulo: string;
  paso: number;
  campos: ResultadoCampo[];
}

export interface ResultadoEncuesta {
  encuesta_id: string;
  nombre: string;
  total_respuestas: number;
  total_poblacion: number;
  secciones: SeccionResultado[];
}

export interface CrosstabResult {
  filtro_campo: string;
  filtro_valor: string;
  target_campo: string;
  target_label: string;
  filter_matches: number;
  datos: DatoGrafico[];
  estadisticas: EstadisticasCampo;
}

export const encuestasResultadosApi = {
  obtener: (encuestaId: string) =>
    api
      .get<{ success: boolean; data: ResultadoEncuesta }>(
        `/admin/encuestas/${encuestaId}/resultados`,
      )
      .then((r) => r.data.data),

  crosstab: (
    encuestaId: string,
    filtroCampo: string,
    filtroValor: string,
    targetCampo: string,
  ) =>
    api
      .get<{ success: boolean; data: CrosstabResult }>(
        `/admin/encuestas/${encuestaId}/crosstab`,
        {
          params: {
            filtro_campo: filtroCampo,
            filtro_valor: filtroValor,
            target_campo: targetCampo,
          },
        },
      )
      .then((r) => r.data.data),
};
