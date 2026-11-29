import api from "../api";
import { EmpresaAdminItem } from "./types";

export interface EmpresaStats {
    total: number;
    aprobadas: number;
    pendientes: number;
    suspendidas: number;
    rechazadas: number;
}

export const empresaAdminApi = {
    stats: () =>
        api.get<EmpresaStats>("/admin/empresas/stats").then((r) => r.data),

    listar: (params?: { estado?: string; page?: number; page_size?: number }) =>
        api
            .get<{ data: EmpresaAdminItem[]; pagination: { total: number; page: number; page_size: number; total_pages: number; has_next: boolean; has_prev: boolean } }>("/admin/empresas", { params })
            .then((r) => ({
                items: r.data.data,
                total: r.data.pagination.total,
                page: r.data.pagination.page,
                page_size: r.data.pagination.page_size,
                total_pages: r.data.pagination.total_pages,
                has_next: r.data.pagination.has_next,
                has_prev: r.data.pagination.has_prev,
            })),

    obtenerPorId: (id: string) =>
        api.get(`/admin/empresas/${id}`).then((r) => r.data),

    crear: (data: Record<string, unknown>) =>
        api.post("/admin/empresas", data).then((r) => r.data),

    actualizar: (id: string, data: Record<string, unknown>) =>
        api.put(`/admin/empresas/${id}`, data).then((r) => r.data),

    toggleActivo: (id: string, activo: boolean) =>
        api.patch(`/admin/empresas/${id}/activar`, {}, { params: { activo } }).then((r) => r.data),

    accion: (id: string, estado: string, motivo_rechazo?: string) =>
        api
            .put(`/admin/empresas/${id}/accion`, { estado, motivo_rechazo })
            .then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/admin/empresas/${id}`).then((r) => r.data),
};
