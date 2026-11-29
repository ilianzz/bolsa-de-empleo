// lib/empresaApi.ts
import api from "./api";
import { Convocatoria, Egresado, PerfilPublicoEmpresaResponse } from "./types";

// Interfaces para el perfil de la empresa
export interface EmpresaPerfil {
    id: string;
    razon_social: string;
    nit: string;
    sector: string;
    descripcion?: string;
    ciudad: string;
    departamento: string;
    telefono: string;
    sitio_web?: string;
    logo?: string;
    nombre_contacto: string;
    cargo_contacto: string;
    email_contacto: string;
    estado: string;
    campos_dinamicos?: Record<string, unknown>;
}

// Interfaces para la postulación
export interface PostulacionEmpresa {
    id: string;
    egresado_nombre: string;
    egresado_email?: string;
    egresado_id: string; // ID del egresado para contrato
    estado: EstadoPostulacion | string;
    fecha_postulacion: string;
    egresado: Egresado;
    convocatoria: Convocatoria;
    documentos: { nombre: string; ruta: string; subido_at: string; campo_requerido?: string | null }[];
    mensaje_empresa?: string;
    motivo_rechazo?: string;
    ai_match_score?: number;
    ai_match_analysis?: {
        puntos_fuertes: string[];
        brechas: string[];
        recomendacion: string;
        analizado_at: string;
    };
    cv_url?: string;
    cv_nombre?: string;
    cv_size_mb?: number;
    cv_explicitly_uploaded?: boolean;
    perfil_cv_url?: string | null;
    ranking_estrellas?: number;
    cv_analisis?: {
        texto_extraido?: string;
        habilidades_detectadas: string[];
        experiencia_detectada: string;
        educacion_detectada: string;
        score_ia: number;
        puntos_fuertes?: string[];
        brechas?: string[];
        recomendacion?: string;
        analizado_at: string;
        analizado_por: string;
    };
}

export interface EgresadoResumen {
    id: string;
    nombre: string;
    apellido: string;
    nombre_completo: string;
    numero_documento: string;
    tipo_documento: string;
    celular?: string;
    email?: string;
    foto_perfil?: string;
    linkedin?: string;
    carrera_principal?: string;
    carrera_nivel?: string;
    fecha_graduacion?: string;
    total_titulaciones: number;
    carreras: { carrera_id: string; nombre: string; nivel: string; fecha_graduacion?: string }[];
    ciudad_residencia?: string;
    rango_salarial?: string;
    modalidad_trabajo?: string;
    cv_url?: string;
    experiencia_anios?: string;
    habilidades?: string[];
}

export type EstadoPostulacion =
    | "POSTULADO"
    | "CONSIDERADO"
    | "RECHAZADO"
    | "CONTRATADO"
    | "NO_CONTRATADO"
    | "CANCELADO"
    | "CONTRATO_PENDIENTE"
    | "CONTRATO_ACEPTADO"
    | "CONTRATO_RECHAZADO";

export type ContactCanal = "email" | "whatsapp";

export interface ContactarResponse {
    canal: ContactCanal;
    dato_contacto: string;
    log_id: string;
}

// Interfaces para el contrato
export interface Contrato {
    id: string;
    codigo_unico?: string;
    egresado_id: string;
    egresado_nombre: string;
    egresado_email?: string;
    convocatoria_id?: string;
    convocatoria_titulo?: string;
    empresa_razon_social?: string;
    modalidad_contrato?: string;
    cargo: string;
    fecha_inicio?: string;
    fecha_fin?: string;
    estado: string;
    fecha_oferta?: string;
    fecha_limite_respuesta?: string;
    dias_restantes?: number | null;
    fecha_respuesta_egresado?: string;
    motivo_rechazo_egresado?: string;
    created_at?: string;
    evaluacion?: {
        calificacion: number;
        comentarios: string;
        fecha: string;
    };
}

// Interfaces para la convocatoria
export interface CreateConvocatoriaData {
    titulo: string;
    descripcion: string;
    requisitos?: string;
    funciones?: string;
    salario_min?: string | null;
    salario_max?: string | null;
    salario_visible: boolean;
    modalidad: string;
    tipo_contrato: string;
    ubicacion: string;
    vacantes: number;
    fecha_cierre?: string | null;
    categoria_id?: string | null;
    categorias_ids?: string[];
}

// Funciones de la API de empresas
export const empresaApi = {
    // Perfil
    getPerfil: async () => {
        const res = await api.get<EmpresaPerfil>("empresa/perfil");
        return res.data;
    },
    updatePerfil: async (data: Partial<EmpresaPerfil>) => {
        const res = await api.put("empresa/perfil", data);
        return res.data;
    },
    uploadLogo: async (file: File) => {
        const formData = new FormData();
        formData.append("logo", file);
        const res = await api.post("empresa/perfil/logo", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return res.data;
    },

    // Convocatorias
    getConvocatorias: async (
        pageOrParams?: number | { page?: number; estado?: string; modalidad?: string; tipo_contrato?: string; ciudad?: string; busqueda?: string; fecha_publicacion_from?: string; fecha_publicacion_to?: string; },
        estado?: string
    ) => {
        // Compatibilidad hacia atrás: aceptar firma (page, estado) o un objeto de filtros completo
        let params: Record<string, unknown> = {};
        if (typeof pageOrParams === "number") {
            params.page = pageOrParams;
            if (estado) params.estado = estado;
        } else if (pageOrParams) {
            params = { ...pageOrParams };
        }

        const res = await api.get<{ data: Convocatoria[]; pagination: { total: number; page: number; total_pages: number } }>("/empresa/convocatorias", { params });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages
        };
    },
    createConvocatoria: async (data: CreateConvocatoriaData) => {
        const res = await api.post("empresa/convocatorias", data);
        return res.data; // Retorna { message, id }
    },
    updateConvocatoria: async (id: string, data: Partial<CreateConvocatoriaData>) => {
        const res = await api.put(`empresa/convocatorias/${id}`, data);
        return res.data;
    },
    deleteConvocatoria: async (id: string) => {
        const res = await api.delete(`empresa/convocatorias/${id}`);
        return res.data;
    },
    bulkActionPostulaciones: async (continueIds: string[], rejectIds: string[]) => {
        const res = await api.post('empresa/postulaciones/bulk-action', {
            continue_ids: continueIds,
            reject_ids: rejectIds,
        });
        return res.data;
    },
    getConvocatoriaDetalle: async (id: string) => {
        const res = await api.get<Convocatoria>(`empresa/convocatorias/${id}`);
        return res.data;
    },
    uploadFlyer: async (id: string, file: File) => {
        const formData = new FormData();
        formData.append("flyer", file);
        const res = await api.post(`empresa/convocatorias/${id}/flyer`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return res.data;
    },
    getConfiguracionCampos: async () => {
        const res = await api.get<unknown>("/empresa/campos-dinamicos-config/convocatorias");
        return res.data;
    },

    // Postulaciones
    getPostulaciones: async (convocatoriaId: string, page = 1, estado?: string) => {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        if (estado) params.append("estado", estado);

        const res = await api.get<{ data: PostulacionEmpresa[]; pagination: { total: number; page: number; total_pages: number } }>(`/empresa/convocatorias/${convocatoriaId}/postulaciones?${params.toString()}`);
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages
        };
    },
    gestionarPostulacion: async (
        id: string,
        estado: EstadoPostulacion,
        opts?: { mensaje_empresa?: string; motivo_rechazo?: string }
    ) => {
        const res = await api.put(`empresa/postulaciones/${id}/accion`, {
            estado,
            mensaje_empresa: opts?.mensaje_empresa,
            motivo_rechazo: opts?.motivo_rechazo,
        });
        return res.data;
    },
    seleccionarHVs: async (convocatoriaId: string, postulacionIds: string[], mensaje?: string) => {
        const res = await api.post("empresa/postulaciones/seleccionar-hvs", {
            convocatoria_id: convocatoriaId,
            egresados_ids: postulacionIds,
            mensaje_empresa: mensaje
        });
        return res.data;
    },
    getPerfilEgresado: async (id: string) => {
        const res = await api.get(`empresa/egresados/${id}/perfil`);
        return res.data;
    },

    contactarPostulacion: async (postulacionId: string, canal: ContactCanal) => {
        const res = await api.post<ContactarResponse>(`empresa/postulaciones/${postulacionId}/contactar`, {
            canal,
        });
        return res.data;
    },

    marcarCvVisto: async (postulacionId: string) => {
        const res = await api.post(`empresa/postulaciones/${postulacionId}/cv/visto`);
        return res.data as { message: string; notificado: boolean };
    },

    // Contratación masiva (legacy, deprecado)
    bulkContratarNoContratar: async (contratarIds: string[], noContratarIds: string[], motivoNoContratar?: string) => {
        const res = await api.post("empresa/postulaciones/bulk-contratar", {
            contratar_ids: contratarIds,
            no_contratar_ids: noContratarIds,
            motivo_no_contratar: motivoNoContratar,
        });
        return res.data;
    },

    // Nuevo flujo de contratación (Fase 2A - multisesión)
    contratarPostulante: async (postulacionId: string, fechaInicio: string, fechaFin: string): Promise<any> => {
        const res = await api.post(`/empresa/postulaciones/${postulacionId}/contratar`, {
            fecha_inicio: fechaInicio,
            fecha_fin: fechaFin,
        });
        return res.data;
    },
    contratarPostulantesBulk: async (postulacionIds: string[], fechaInicio: string, fechaFin?: string): Promise<any> => {
        const body: Record<string, any> = {
            postulacion_ids: postulacionIds,
            fecha_inicio: fechaInicio,
        };
        if (fechaFin) body.fecha_fin = fechaFin;
        const res = await api.post('/empresa/postulaciones/contratar-bulk', body);
        return res.data;
    },

    // Backfill matchmaking
    backfillMatchmaking: async (convocatoriaId?: string) => {
        const params = convocatoriaId ? `?convocatoria_id=${convocatoriaId}` : "";
        const res = await api.post(`empresa/postulaciones/backfill-matchmaking${params}`);
        return res.data as { message: string; procesadas: number };
    },

    // Contratos
    getContratos: async (params?: {
        estado?: string;
        convocatoria_id?: string;
        q?: string;
        fecha_desde?: string;
        fecha_hasta?: string;
        sort_by?: string;
        sort_order?: string;
        page?: number;
        page_size?: number;
    }) => {
        const searchParams = new URLSearchParams();
        if (params?.estado) searchParams.append("estado", params.estado);
        if (params?.convocatoria_id) searchParams.append("convocatoria_id", params.convocatoria_id);
        if (params?.q) searchParams.append("q", params.q);
        if (params?.fecha_desde) searchParams.append("fecha_desde", params.fecha_desde);
        if (params?.fecha_hasta) searchParams.append("fecha_hasta", params.fecha_hasta);
        if (params?.sort_by) searchParams.append("sort_by", params.sort_by);
        if (params?.sort_order) searchParams.append("sort_order", params.sort_order);
        searchParams.append("page", String(params?.page || 1));
        searchParams.append("page_size", String(params?.page_size || 20));

        const res = await api.get<{ data: Contrato[]; pagination: { total: number; page: number; page_size: number; total_pages: number }; conteo_por_estado: Record<string, number> }>(`/empresa/contratos?${searchParams.toString()}`);
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages,
            conteo_por_estado: res.data.conteo_por_estado || {},
        };
    },
    crearContrato: async (postulacionId: string, cargo?: string, fechaInicio?: string, fechaFin?: string) => {
        const res = await api.post("empresa/contratos", {
            postulacion_id: postulacionId,
            cargo: cargo || undefined,
            fecha_inicio: fechaInicio || undefined,
            fecha_fin: fechaFin || undefined,
        });
        return res.data as { message: string; id: string; codigo_unico: string };
    },
    crearContratosBulk: async (postulacionIds: string[], fechaFin?: string) => {
        const res = await api.post("empresa/contratos/bulk", {
            postulacion_ids: postulacionIds,
            fecha_fin: fechaFin || undefined,
        });
        return res.data;
    },
    finalizarContrato: async (contratoId: string, fechaFin: string) => {
        const res = await api.put(`empresa/contratos/${contratoId}/finalizar`, {
            fecha_fin: fechaFin,
        });
        return res.data;
    },
    evaluarEgresado: async (contratoId: string, calificacion: number, comentarios: string) => {
        const res = await api.post(`empresa/contratos/${contratoId}/evaluacion`, {
            calificacion,
            comentarios,
        });
        return res.data;
    },

    // Convovatoria acciones
    cancelarConvocatoria: async (convocatoriaId: string, justificacion: string) => {
        const res = await api.post(`empresa/convocatorias/${convocatoriaId}/cancelar`, { justificacion });
        return res.data;
    },
    pararSeleccion: async (convocatoriaId: string) => {
        const res = await api.post(`empresa/convocatorias/${convocatoriaId}/parar-seleccion`);
        return res.data;
    },
    cerrarConvocatoria: async (convocatoriaId: string) => {
        const res = await api.post(`empresa/convocatorias/${convocatoriaId}/cerrar`);
        return res.data;
    },
    getContratoDetalle: async (contratoId: string) => {
        const res = await api.get(`empresa/contratos/${contratoId}`);
        return res.data;
    },

    descargarContratoPDF: async (contratoId: string, filename: string) => {
        const res = await api.get(`empresa/contratos/${contratoId}/pdf`, {
            responseType: "blob",
        });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    },

    // ── Encuesta Empleadores (CNA) ──
    enviarEncuestaCNA: async (datos: {
        egresado_id: string;
        contrato_id?: string;
        desempeño_tecnico?: number;
        competencias_blandas?: number;
        etica_y_valores?: number;
        capacidad_aprendizaje?: number;
        satisfaccion_con_el_egresado?: number;
        volveria_a_contratar?: boolean;
        campos_dinamicos?: Record<string, unknown>;
    }) => {
        const res = await api.post("empresa/encuesta", datos);
        return res.data;
    },

    enviarEncuestaDesempeno: async (datos: {
        egresado_id: string;
        contrato_id?: string;
        desempeño_tecnico: number;
        competencias_blandas: number;
        etica_y_valores: number;
        capacidad_aprendizaje: number;
        satisfaccion_con_el_egresado: number;
        volveria_a_contratar: boolean;
        fortalezas_detectadas?: string;
        debilidades_o_faltantes?: string;
        sugerencias_para_la_universidad?: string;
    }) => {
        const res = await api.post("empresa/encuesta", datos);
        return res.data;
    },

    // Upload a Cloudinary
    obtenerFirmaCloudinary: async (folder?: string, publicId?: string) => {
        const params: Record<string, string> = {};
        if (folder) params.folder = folder;
        if (publicId) params.public_id = publicId;
        const { data } = await api.get("empresa/cloudinary-signature", { params });
        return data;
    },

    /** Lista encuestas dinámicas activas para empresa */
    listarEncuestasActivas: async () => {
        const { data } = await api.get<{ items: Array<{
            encuesta_id: string;
            nombre: string;
            descripcion?: string;
            pasos: Array<{ paso: number; titulo: string; descripcion?: string; icono?: string; is_active?: boolean }>;
            campos: Array<{ key: string; label: string; type: string; required: boolean; options?: string[]; placeholder?: string; ancho?: number; alto?: number; orden?: number; paso?: number; seccion?: string }>;
            secciones: Array<{ id?: string; tipo_formulario: string; titulo: string; paso: number; orden: number; descripcion?: string; is_active?: boolean }>;
            activa: boolean;
            version: number;
            respondida?: boolean;
        }> }>("empresa/encuestas");
        return data;
    },

    /** Envía respuesta a una encuesta dinámica */
    enviarRespuestaEncuesta: async (encuestaId: string, respuesta: Record<string, unknown>) => {
        const { data } = await api.post(`empresa/encuestas/${encuestaId}/respuesta`, respuesta);
        return data;
    },

    // ── IA 2.0 ──
    optimizarVacante: async (data: { titulo: string; descripcion: string; requisitos?: string; funciones?: string }) => {
        const res = await api.post("/empresa/ia/optimizar-vacante", data);
        return res.data;
    },

    // ── Egresados ──
    listarEgresados: async (params?: {
        page?: number;
        page_size?: number;
        busqueda?: string;
        ciudad?: string;
        modalidad?: string;
        salario_min?: number;
        salario_max?: number;
        categoria_id?: string;
    }) => {
        const res = await api.get<{ data: EgresadoResumen[]; pagination: { total: number; page: number; page_size: number; total_pages: number } }>("empresa/egresados", { params });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages,
        };
    },

    // ── Conteos para badges ──
    obtenerConteos: async (): Promise<{
        postulantes_nuevos: number;
        convocatorias_activas: number;
        encuestas_pendientes: number;
    }> => {
        const res = await api.get("empresa/conteos");
        return res.data;
    },

    // ── Perfil Público Egresado ──
    getPerfilPublicoEgresado: async (id: string, postulacionId?: string): Promise<PerfilPublicoEmpresaResponse> => {
        const params: Record<string, string> = {};
        if (postulacionId) params.postulacion_id = postulacionId;
        const res = await api.get(`empresa/egresados/${id}/perfil-publico`, { params });
        return res.data;
    },
};