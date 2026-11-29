import api from "../api";
import { EncuestaCampoConfig, EncuestaDefinicionItem, EncuestaDefinicionPayload } from "./types";

function normalize(item: EncuestaDefinicionItem): EncuestaDefinicionItem {
    const raw = item as unknown as { _id?: string };
    if (raw._id && !item.id) {
        return { ...item, id: raw._id };
    }
    return item;
}

function toArraySafe<T>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === "object") {
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.data)) return obj.data as T[];
        if (Array.isArray(obj.items)) return obj.items as T[];
    }
    return [];
}

export const encuestaAdminApi = {
    listar: (rolDestino?: "egresado" | "empresa") =>
        api.get<EncuestaDefinicionItem[] | { data: EncuestaDefinicionItem[] }>("/admin/encuestas/", { params: rolDestino ? { rol_destino: rolDestino } : undefined })
            .then((r) => toArraySafe<EncuestaDefinicionItem>(r.data).map(normalize)),
    crear: (data: EncuestaDefinicionPayload) =>
        api.post<EncuestaDefinicionItem>("/admin/encuestas/", data).then((r) => normalize(r.data)),
    actualizar: (id: string, data: EncuestaDefinicionPayload) =>
        api.put<EncuestaDefinicionItem>(`/admin/encuestas/${id}`, data).then((r) => normalize(r.data)),
    toggle: (id: string) => api.post<{ activa: boolean }>(`/admin/encuestas/${id}/toggle`).then((r) => r.data),
    eliminar: (id: string) => api.delete(`/admin/encuestas/${id}`).then((r) => r.data),
    reordenar: (id: string, campos: EncuestaCampoConfig[]) =>
        api.put<EncuestaDefinicionItem>(`/admin/encuestas/${id}/reorder`, { campos }).then((r) => normalize(r.data)),
    reordenarSecciones: (id: string, secciones: EncuestaDefinicionItem["secciones"]) =>
        api.put<EncuestaDefinicionItem>(`/admin/encuestas/${id}/reorder-secciones`, { secciones }).then((r) => normalize(r.data)),
    getHistorial: (id: string) => api.get(`/admin/encuestas/${id}/historial`).then((r) => r.data),
    obtenerConfiguracion: (id: string) =>
        api.get<EncuestaDefinicionItem>(`/admin/encuestas/${id}/config`).then((r) => normalize(r.data)),
    actualizarConfiguracion: (id: string, data: EncuestaDefinicionPayload) =>
        api.put<EncuestaDefinicionItem>(`/admin/encuestas/${id}`, data).then((r) => normalize(r.data)),
};
