import api from "../api";
import { SolicitudRegistroItem } from "./types";

export const solicitudRegistroApi = {
    listar: (params?: { estado?: string; skip?: number; limit?: number }) =>
        api
            .get<{ total: number; solicitudes: SolicitudRegistroItem[] }>("/admin/solicitudes-registro", { params })
            .then((r) => r.data),

    conteoPendientes: () =>
        api
            .get<{ pendientes: number }>("/admin/solicitudes-registro/conteo-pendientes")
            .then((r) => r.data),

    aprobar: (id: string, email_override?: string) =>
        api
            .post<{ mensaje: string; usuario_id: string; egresado_id: string }>(`/admin/solicitudes-registro/${id}/aprobar`, { email_override })
            .then((r) => r.data),

    rechazar: (id: string, motivo: string) =>
        api
            .post<{ mensaje: string }>(`/admin/solicitudes-registro/${id}/rechazar`, { motivo })
            .then((r) => r.data),

    eliminar: (id: string) =>
        api
            .delete<{ mensaje: string }>(`/admin/solicitudes-registro/${id}`)
            .then((r) => r.data),
};

export const publicRegistroApi = {
    solicitar: (data: { tipo_documento: string; numero_documento: string; nombre: string; apellido: string; email: string; celular?: string; datos_adicionales?: Record<string, unknown> }) =>
        api
            .post<{ mensaje: string; solicitud_id: string }>("/auth/solicitar-registro", data)
            .then((r) => r.data),
};

export const userApi = {
    listar: (params?: { page?: number; page_size?: number; rol?: string }) =>
        api
            .get<unknown>("/admin/usuarios", { params })
            .then((r) => r.data),
};