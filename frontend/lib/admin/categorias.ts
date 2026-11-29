import api from "../api";
import { CategoriaItem, CategoriaPayload } from "./types";

function toArray<T>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === "object") {
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.data)) return obj.data as T[];
        if (Array.isArray(obj.items)) return obj.items as T[];
        if (Array.isArray(obj.categorias)) return obj.categorias as T[];
        if (obj.success && Array.isArray((obj as Record<string, unknown>).data)) return (obj as Record<string, unknown>).data as T[];
    }
    return [];
}

export const categoriaApi = {
    listar: () =>
        api.get<CategoriaItem[] | { data: CategoriaItem[] } | { items: CategoriaItem[] }>("/admin/categorias").then((r) => toArray<CategoriaItem>(r.data)),

    listarPublicas: () =>
        api.get<CategoriaItem[] | { data: CategoriaItem[] }>("/convocatorias/categorias").then((r) => toArray<CategoriaItem>(r.data)),

    crear: (data: CategoriaPayload) =>
        api.post("/admin/categorias", data).then((r) => r.data),

    actualizar: (id: string, data: Partial<CategoriaPayload>) =>
        api.put(`/admin/categorias/${id}`, data).then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/admin/categorias/${id}`).then((r) => r.data),
};
