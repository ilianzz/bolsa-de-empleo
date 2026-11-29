import api from "../api";
import { EstadisticasData, IndicadoresCNA } from "./types";

export const estadisticasApi = {
    obtenerResumen: () =>
        api.get<{ success: boolean; data: EstadisticasData["resumen"] }>("stats/dashboard/resumen").then((r) => r.data.data),

    obtenerGraficas: () =>
        api.get<{ success: boolean; data: Omit<EstadisticasData, "resumen"> }>("stats/dashboard/graficas").then((r) => r.data.data),

    obtenerCNA: (fecha_inicio?: string, fecha_fin?: string) =>
        api.get<{ success: boolean; data: IndicadoresCNA }>("stats/dashboard/cna", { params: { fecha_inicio, fecha_fin } }).then((r) => r.data.data),

    _formatearFecha: (fecha?: string): string => {
        if (!fecha) return '';
        try { return new Date(fecha).toISOString().split('T')[0]; } catch { return fecha; }
    },

    _generarNombreArchivo: (base: string, ext: string, fecha_inicio?: string, fecha_fin?: string): string => {
        const hoy = new Date().toISOString().split('T')[0];
        if (fecha_inicio && fecha_fin) {
            return `${base}_${fecha_inicio}_a_${fecha_fin}_${hoy}.${ext}`;
        }
        return `${base}_${hoy}.${ext}`;
    },

    _generarNombreModulo: (base: string, ext: string, moduloId?: string, fecha_inicio?: string, fecha_fin?: string): string => {
        const hoy = new Date().toISOString().split('T')[0];
        const modPart = moduloId ? `_${moduloId}` : '';
        if (fecha_inicio && fecha_fin) {
            return `${base}${modPart}_${fecha_inicio}_a_${fecha_fin}_${hoy}.${ext}`;
        }
        return `${base}${modPart}_${hoy}.${ext}`;
    },

    descargarIndicadoresCNAPDF: async (fecha_inicio?: string, fecha_fin?: string, moduloId?: string) => {
        const res = await api.get("/stats/dashboard/cna/reporte-pdf", { params: { fecha_inicio, fecha_fin, modulo: moduloId }, responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        const filename = estadisticasApi._generarNombreModulo('Indicadores_CNA', 'pdf', moduloId, fecha_inicio, fecha_fin);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
    },

    descargarIndicadoresCNAExcel: async (fecha_inicio?: string, fecha_fin?: string, moduloId?: string) => {
        const res = await api.get("/stats/dashboard/cna/reporte-excel", { params: { fecha_inicio, fecha_fin, modulo: moduloId }, responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        const filename = estadisticasApi._generarNombreModulo('Indicadores_CNA', 'xlsx', moduloId, fecha_inicio, fecha_fin);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
    },

    descargarReportePDF: async (fecha_inicio?: string, fecha_fin?: string) => {
        const res = await api.get("/stats/dashboard/reporte-pdf", { params: { fecha_inicio, fecha_fin }, responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        const filename = estadisticasApi._generarNombreArchivo('Reporte_CNA_Egresados', 'pdf', fecha_inicio, fecha_fin);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
    },
};
