import api from "../api";
import { CampoDinamicoItem, CampoDinamicoPayload, PasoConfigItem, PasoConfigPayload, SeccionConfigItem, SeccionConfigPayload } from "./types";

function toArray<T>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === "object") {
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.data)) return obj.data as T[];
        if (Array.isArray(obj.items)) return obj.items as T[];
        if (Array.isArray(obj.campos)) return obj.campos as T[];
    }
    return [];
}

export const campoDinamicoApi = {
    listar: (tipo?: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get<CampoDinamicoItem[] | { data: CampoDinamicoItem[] }>("/auth/campos-dinamicos", { params: { tipo } })
            .then((r) => toArray<CampoDinamicoItem>(r.data)),

    crear: (data: CampoDinamicoPayload) =>
        api.post("/admin/campos-dinamicos", data).then((r) => r.data),

    actualizar: (id: string, data: Partial<CampoDinamicoPayload>) =>
        api.put(`/admin/campos-dinamicos/${id}`, data).then((r) => r.data),

    reordenar: (items: { id: string; orden: number }[]) =>
        api.put("/admin/campos-dinamicos/reorder", items).then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/admin/campos-dinamicos/${id}`).then((r) => r.data),

    listarPasos: (tipo: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get("/pasos-config", { params: { tipo } })
            .then((r) => r.data),

    listarSecciones: (tipo: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get("/secciones-config", { params: { tipo } })
            .then((r) => r.data),

    obtenerConfiguracion: (tipo: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get("/admin/campos-dinamicos/config/" + tipo, {})
            .then((r) => r.data),

    historial: (tipoElemento?: string, accion?: string, limite?: number) =>
        api
            .get("/admin/campos-dinamicos/historial", { params: { tipo_elemento: tipoElemento, accion, limite } })
            .then((r) => r.data),

    historialElemento: (elementoId: string, limite?: number) =>
        api
            .get(`/admin/campos-dinamicos/historial/${elementoId}`, { params: { limite } })
            .then((r) => r.data),
};

export const campoDinamicoPublicApi = {
    listar: (tipo?: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get<CampoDinamicoItem[] | { data: CampoDinamicoItem[] }>("/auth/campos-dinamicos", { params: { tipo } })
            .then((r) => toArray<CampoDinamicoItem>(r.data)),

    listarPasos: (tipo?: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get<PasoConfigItem[] | { data: PasoConfigItem[] }>("/auth/pasos-config", { params: { tipo } })
            .then((r) => toArray<PasoConfigItem>(r.data)),

    listarSecciones: (tipo?: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get<SeccionConfigItem[] | { data: SeccionConfigItem[] }>("/auth/secciones-config", { params: { tipo } })
            .then((r) => toArray<SeccionConfigItem>(r.data)),
};

export const pasosAdminApi = {
    listar: (tipo?: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get<PasoConfigItem[] | { data: PasoConfigItem[] }>("/pasos-config", { params: { tipo } })
            .then((r) => toArray<PasoConfigItem>(r.data)),

    crear: (data: PasoConfigPayload) =>
        api.post("/pasos-config", data).then((r) => r.data),

    actualizar: (id: string, data: Partial<PasoConfigPayload>) =>
        api.put(`/admin/campos-dinamicos/pasos-config/${id}`, data).then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/pasos-config/${id}`).then((r) => r.data),
};

export const seccionesAdminApi = {
    listar: (tipo?: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria") =>
        api
            .get<SeccionConfigItem[] | { data: SeccionConfigItem[] }>("/secciones-config", { params: { tipo } })
            .then((r) => toArray<SeccionConfigItem>(r.data)),

    crear: (data: SeccionConfigPayload) =>
        api.post("/secciones-config", data).then((r) => r.data),

    actualizar: (id: string, data: Partial<SeccionConfigPayload>) =>
        api.put(`/secciones-config/${id}`, data).then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/secciones-config/${id}`).then((r) => r.data),

    reordenar: (items: { id: string; orden: number }[]) =>
        api.put("/admin/campos-dinamicos/secciones-config/reorder", items).then((r) => r.data),
};
