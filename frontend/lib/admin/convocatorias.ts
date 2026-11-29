import api from "../api";
import { AnalisisConvocatoriaResult, ConvocatoriaAdminItem } from "./types";

export interface ConvocatoriaStats {
    total: number;
    pendientes: number;
    aprobadas: number;
    rechazadas: number;
    cerradas: number;
    pausadas: number;
    canceladas: number;
}

export const convocatoriaAdminApi = {
    stats: () =>
        api.get<ConvocatoriaStats>("/admin/convocatorias/stats").then((r) => r.data),

    listar: (params?: { estado?: string; page?: number; page_size?: number; salario_min?: number; salario_max?: number }) =>
        api
            .get<{ data: ConvocatoriaAdminItem[]; pagination: { total: number; page: number; page_size: number; total_pages: number; has_next: boolean; has_prev: boolean } }>("/admin/convocatorias", { params })
            .then((r) => ({
                items: r.data.data,
                total: r.data.pagination.total,
                page: r.data.pagination.page,
                page_size: r.data.pagination.page_size,
                total_pages: r.data.pagination.total_pages,
                has_next: r.data.pagination.has_next,
                has_prev: r.data.pagination.has_prev,
            })),

    detalle: (id: string) =>
        api
            .get(`/admin/convocatorias/${id}`)
            .then((r) => r.data),

    accion: (id: string, estado: string, motivo_rechazo?: string, observaciones_admin?: string, categorias_ids?: string[]) =>
        api
            .put(`core/admin/convocatorias/${id}/accion`, { estado, motivo_rechazo, observaciones_admin, categorias_ids })
            .then((r) => r.data),

    actualizar: (id: string, data: Record<string, unknown>) =>
        api.put(`/admin/convocatorias/${id}`, data).then((r) => r.data),

    pausar: (id: string, pausada: boolean) =>
        api.patch(`/admin/convocatorias/${id}/pausar`, { pausada }).then((r) => r.data),

    cancelar: (id: string, motivo: string) =>
        api.patch(`/admin/convocatorias/${id}/cancelar`, { motivo }).then((r) => r.data),

    cerrar: (id: string) =>
        api.patch(`/admin/convocatorias/${id}/cerrar`).then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/admin/convocatorias/${id}`).then((r) => r.data),

    analizar: (data: { titulo: string; descripcion: string; requisitos?: string; funciones?: string }) =>
        api
            .post<AnalisisConvocatoriaResult>("/admin/convocatorias/analizar", data)
            .then((r) => r.data),

    crear: (empresaId: string, data: Record<string, unknown>) =>
        api.post("/admin/convocatorias", data, { params: { empresa_id: empresaId } }).then((r) => r.data),

    uploadFlyer: async (id: string, file: File) => {
        const formData = new FormData();
        formData.append("flyer", file);
        const res = await api.post(`/admin/convocatorias/${id}/flyer`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return res.data;
    },
};
