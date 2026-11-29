import api from "../api";
import {
    EgresadoBusquedaResult,
    EgresadoCatalogosResponse,
    EgresadoDetalleResponse,
    EgresadoPerfilCompletoResponse,
    EgresadoResumenConteo,
    EgresadoAdminItem,
    GrupoDuplicadosResponse,
} from "./types";

export const egresadoAdminApi = {
    listar: (params?: Record<string, unknown>) =>
        api
            .get<{ data: EgresadoAdminItem[]; pagination: { total: number; total_unicos: number; page: number; page_size: number; total_pages: number; has_next: boolean; has_prev: boolean } }>("/admin/egresados", { params })
            .then((r) => ({
                items: r.data.data,
                total: r.data.pagination.total,
                total_unicos: r.data.pagination.total_unicos,
                page: r.data.pagination.page,
                page_size: r.data.pagination.page_size,
                total_pages: r.data.pagination.total_pages,
                has_next: r.data.pagination.has_next,
                has_prev: r.data.pagination.has_prev,
            })),

    toggle: (id: string, activo: boolean) =>
        api
            .put(`/admin/egresados/${id}/activar`, null, { params: { activo } })
            .then((r) => r.data),

    buscarPorDocumento: (tipo_documento: string, numero_documento: string) =>
        api
            .get<EgresadoBusquedaResult>("/admin/egresados/buscar-documento", {
                params: { tipo_documento, numero_documento },
            })
            .then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/admin/egresados/${id}`).then((r) => r.data),

    eliminarPorDocumento: (id: string, numero_documento: string, motivo?: string) =>
        api.post(`/admin/egresados/${id}/eliminar`, { numero_documento, motivo }).then((r) => r.data),

    listarRegistrados: (params?: Record<string, unknown>) =>
        api
            .get<{ data: unknown[]; pagination: { total: number; page: number; page_size: number; total_pages: number; has_next: boolean; has_prev: boolean } }>("/admin/egresados/registrados", { params })
            .then((r) => ({
                items: r.data.data,
                total: r.data.pagination.total,
                page: r.data.pagination.page,
                page_size: r.data.pagination.page_size,
                total_pages: r.data.pagination.total_pages,
                has_next: r.data.pagination.has_next,
                has_prev: r.data.pagination.has_prev,
            })),

    crear: (data: Record<string, unknown>) =>
        api.post("/admin/egresados", data).then((r) => r.data),

    obtenerCatalogos: (params?: { nivel?: string }) =>
        api
            .get<EgresadoCatalogosResponse>("/admin/egresados/catalogos", { params })
            .then((r) => r.data),

    obtenerDetalle: (id: string) =>
        api
            .get<EgresadoDetalleResponse>(`/admin/egresados/${id}`)
            .then((r) => r.data),

    obtenerPerfilCompleto: (id: string) =>
        api
            .get<EgresadoPerfilCompletoResponse>(`/admin/egresados/${id}/perfil`)
            .then((r) => r.data),

    obtenerResumenConteo: () =>
        api
            .get<EgresadoResumenConteo>("/admin/egresados/resumen-conteo")
            .then((r) => r.data),

    actualizarAdmin: (id: string, data: Partial<Record<string, unknown>>) =>
        api
            .put(`/admin/egresados/${id}`, data)
            .then((r) => r.data),

    actualizarCamposDinamicos: (id: string, campos: Record<string, string | number | null>) =>
        api
            .patch(`/admin/egresados/${id}/campos-dinamicos`, campos)
            .then((r) => r.data),

    listarDuplicados: () =>
        api
            .get<GrupoDuplicadosResponse>("/admin/egresados/duplicados")
            .then((r) => r.data),

    unificarEgresados: (masterId: string, duplicateIds: string[]) =>
        api
            .post("/admin/egresados/merge", { master_egresado_id: masterId, duplicate_egresado_ids: duplicateIds })
            .then((r) => r.data),
};

export const egresadoPublicApi = {
    buscarPorDocumento: (tipo_documento: string, numero_documento: string) =>
        api
            .get<EgresadoBusquedaResult>("/auth/egresado/buscar-documento", {
                params: { tipo_documento, numero_documento },
            })
            .then((r) => r.data),
};