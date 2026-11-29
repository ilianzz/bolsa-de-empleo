import api from "../api";
import { CarreraItem, CarreraPayload } from "./types";

function toArray<T>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === "object") {
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.data)) return obj.data as T[];
        if (Array.isArray(obj.items)) return obj.items as T[];
    }
    return [];
}

export const carreraAdminApi = {
    listar: (params?: { nivel?: string; only_active?: boolean }) =>
        api.get<CarreraItem[] | { data: CarreraItem[] }>("/carreras/", { params }).then((r) => toArray<CarreraItem>(r.data)),

    crear: (data: CarreraPayload) =>
        api.post<CarreraItem>("/carreras/", data).then((r) => r.data),

    actualizar: (id: string, data: Partial<CarreraPayload>) =>
        api.put<CarreraItem>(`/carreras/${id}`, data).then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/carreras/${id}`).then((r) => r.data),
};
