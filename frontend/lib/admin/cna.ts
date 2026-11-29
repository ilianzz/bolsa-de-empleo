import api from "../api";
import { TendenciasLaboralesCNA, SeguimientoEgresadosCNA, CNAIndicadoresResponse, CNAIndicadoresResponseV2 } from "./types";

export const cnaApi = {
    obtenerTendencias: (fecha_inicio?: string, fecha_fin?: string): Promise<{ success: boolean; data: TendenciasLaboralesCNA }> =>
        api.get("/admin/cna/tendencias-laborales", { params: { fecha_inicio, fecha_fin } }).then((r) => r.data),

    obtenerSeguimiento: (fecha_inicio?: string, fecha_fin?: string): Promise<{ success: boolean; data: SeguimientoEgresadosCNA }> =>
        api.get("/admin/cna/seguimiento-egresados", { params: { fecha_inicio, fecha_fin } }).then((r) => r.data),

    obtenerIndicadores: (modulo?: string, fecha_inicio?: string, fecha_fin?: string): Promise<{ success: boolean; data: CNAIndicadoresResponse }> =>
        api.get("/admin/cna/resultados", { params: { modulo, fecha_inicio, fecha_fin } }).then((r) => r.data),

    obtenerIndicadoresV2: (modulo?: string, fecha_inicio?: string, fecha_fin?: string): Promise<{ success: boolean; data: CNAIndicadoresResponseV2 }> =>
        api.get("/admin/cna/resultados", { params: { modulo, fecha_inicio, fecha_fin } }).then((r) => r.data),

    crosstab: (filtro: string, valor: string, target: string, fecha_inicio?: string, fecha_fin?: string): Promise<{ success: boolean; data: any }> =>
        api.get("/admin/cna/crosstab", { params: { filtro, valor, target, fecha_inicio, fecha_fin } }).then((r) => r.data),
};
