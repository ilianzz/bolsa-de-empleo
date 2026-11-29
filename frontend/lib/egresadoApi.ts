// lib/egresadoApi.ts
import api from "./api";
import { Convocatoria, PerfilPublicoConfig, PerfilPublicoSavePayload } from "./central-types";
export interface EgresadoPerfil {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
    tipo_documento?: string;
    numero_documento?: string;
    documento_identidad?: string;
    celular?: string;
    ciudad?: string;
    departamento?: string;
    linkedin?: string;
    nivel_estudio_itp?: string;
    titulo_itp?: string;
    programa_academico?: string;
    año_egreso?: number | string;
    fecha_graduacion?: string;
    experiencia_anios?: number;
    experiencia_meses?: number;
    foto_perfil?: string;
    resumen_profesional?: string;
    habilidades_tags?: string[];
    idiomas_registro?: { idioma: string; nivel: string }[];
    experiencias: Experiencia[];
    educacion: Educacion[];
    habilidades: Habilidad[];
    certificaciones: Certificacion[];
    empleado_actualmente: boolean;
    empresa_actual?: string;
    cargo_actual?: string;
    cv_documento?: Documento;
    campos_dinamicos?: Record<string, unknown>;
    datos_extra?: Record<string, unknown>;
}
// Interfaces para la hoja de vida
export interface Experiencia {
    empresa: string;
    cargo: string;
    fecha_inicio: string; // ISO
    fecha_fin?: string; // ISO
    descripcion?: string;
    actualmente: boolean;
}
// Interfaces para la educación
export interface Educacion {
    institucion: string;
    titulo: string;
    nivel: string;
    fecha_inicio: string; // ISO
    fecha_fin?: string; // ISO
    estado: string; // En curso, Graduado, etc.
}

// Interfaces para la educación
export interface Habilidad {
    nombre: string;
    nivel: string; // Básico, Intermedio, Avanzado
}

// Interfaces para la certificación
export interface Certificacion {
    nombre: string;
    institucion: string;
    fecha_obtencion: string; // ISO
    enlace_credencial?: string;
}

// Interfaces para la actualización del perfil
export interface EgresadoPerfilUpdate {
    nombre?: string;
    apellido?: string;
    telefono?: string;
    ciudad?: string;
    departamento?: string;
    linkedin?: string;
    resumen_profesional?: string;
    experiencia_anios?: number;
    experiencia_meses?: number;
    titulo_itp?: string;
    fecha_graduacion?: string;
    campos_dinamicos?: Record<string, unknown>;
}

// Interfaces para la actualización de la hoja de vida
export interface HojaVidaUpdate {
    experiencias?: Experiencia[];
    educacion?: Educacion[];
    habilidades?: Habilidad[];
    certificaciones?: Certificacion[];
}

// Interfaces para contratos del egresado
export interface ContratoEgresado {
    id: string;
    codigo_unico?: string;
    convocatoria_titulo?: string;
    empresa_razon_social?: string;
    modalidad_contrato?: string;
    cargo?: string;
    estado: 'pendiente' | 'aceptado' | 'rechazado_egresado' | 'expirado' | 'activo' | 'finalizado' | 'cancelado';
    fecha_oferta?: string;
    fecha_limite_respuesta?: string;
    dias_restantes?: number | null;
    fecha_respuesta_egresado?: string;
    motivo_rechazo_egresado?: string;
    created_at: string;
}

export interface ContratoEgresadoDetalle extends ContratoEgresado {
    convocatoria_descripcion?: string;
    convocatoria_requisitos?: string;
    convocatoria_funciones?: string;
    salario_min?: number;
    salario_max?: number;
    modalidad?: string;
    tipo_contrato_convocatoria?: string;
    ubicacion?: string;
    vacantes?: number;
    categorias_nombres?: string[];
    empresa_logo?: string;
    empresa_email_contacto?: string;
    puede_aceptar: boolean;
}

// Interfaces para la postulación
export interface Postulacion {
    id?: string;
    _id?: string;
    convocatoria_titulo: string;
    convocatoria_estado?: string;
    empresa_nombre?: string;
    estado: string;
    fecha_postulacion: string;
    mensaje_empresa?: string;
    motivo_rechazo?: string;
    documentos?: Documento[];
    cv_url?: string;
    cv_nombre?: string;
    cv_size_mb?: number;
    ranking_estrellas?: number;
    convocatoria_id?: string;
}

// Interfaces para el documento
export interface Documento {
    nombre: string;
    ruta: string;
    tipo: string;
}

// Funciones de la API de egresados
export const egresadoApi = {
    // ── Perfil ──
    obtenerPerfil: async (): Promise<EgresadoPerfil> => {
        const { data } = await api.get("egresado/perfil");
        return data;
    },

    actualizarPerfil: async (datos: EgresadoPerfilUpdate) => {
        const { data } = await api.put("egresado/perfil", datos);
        return data;
    },

    subirFoto: async (file: File) => {
        const formData = new FormData();
        formData.append("foto", file);
        const { data } = await api.post("egresado/perfil/foto", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return data;
    },

    obtenerFirmaCloudinary: async (folder?: string, publicId?: string) => {
        const params: Record<string, string> = {};
        if (folder) params.folder = folder;
        if (publicId) params.public_id = publicId;
        const { data } = await api.get("empresa/cloudinary-signature", { params });
        return data;
    },

    // ── Hoja de Vida ──
    actualizarHojaVida: async (datos: HojaVidaUpdate) => {
        const { data } = await api.post("egresado/perfil/hoja-de-vida", datos);
        return data;
    },

    subirCV: async (file: File) => {
        const formData = new FormData();
        formData.append("cv_documento", file);
        const { data } = await api.post("egresado/perfil/hoja-de-vida", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return data as { message: string; cv_documento: Documento };
    },

    // ── Convocatorias Disponibles ──
    // Se usa el endpoint con estado de postulación
    listarConvocatorias: async (params?: { 
        page?: number; 
        busqueda?: string;
        sort?: string;
        categoria_id?: string;
        categorias_ids?: string;
        modalidad?: string;
        tipo_contrato?: string;
        ciudad?: string;
        salario_min?: number;
        salario_max?: number;
        empresa?: string;
        experiencia?: string;
        fecha_publicacion_from?: string;
        fecha_publicacion_to?: string;
    }) => {
        const res = await api.get<{ data: Convocatoria[]; pagination: { total: number; page: number; total_pages: number } }>("egresado/convocatorias", { params });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages
        };
    },

    obtenerConvocatoria: async (id: string) => {
        const { data } = await api.get(`egresado/convocatorias/${id}`);
        return data;
    },

    obtenerRecomendadas: async (page: number = 1) => {
        const res = await api.get<{ data: Convocatoria[]; pagination: { total: number; page: number; total_pages: number } }>("egresado/convocatorias/recomendadas", { params: { page } });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages
        };
    },

    // ── Postulaciones ──
    postularse: async (formData: FormData) => {
        const convocatoriaId = formData.get("convocatoria_id") as string;
        const { data } = await api.post(`egresado/convocatorias/${convocatoriaId}/postular`, formData);
        return data;
    },

    postularseRapido: async (convocatoriaId: string) => {
        const { data } = await api.post(`egresado/convocatorias/${convocatoriaId}/postular`);
        return data;
    },

    misPostulaciones: async (params?: unknown) => {
        const res = await api.get<{ data: Postulacion[]; pagination: { total: number; page: number; total_pages: number } }>("egresado/postulaciones", { params });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages
        };
    },

    subirDocumentoPostulacion: async (postulacionId: string, file: File) => {
        const formData = new FormData();
        formData.append("archivo", file);
        const { data } = await api.post(`egresado/postulaciones/${postulacionId}/documentos`, formData);
        return data;
    },

    cancelarPostulacion: async (postulacionId: string) => {
        const { data } = await api.post(`egresado/postulaciones/${postulacionId}/cancelar`);
        return data;
    },

    // ── Conteos para badges ──
    obtenerConteos: async (): Promise<{
        postulaciones_activas: number;
        convocatorias_nuevas: number;
        encuestas_pendientes: number;
    }> => {
        const res = await api.get("egresado/conteos");
        return res.data;
    },

    // ── Encuesta de Pertinencia (CNA) ──
    obtenerEstadoEncuesta: async () => {
        const { data } = await api.get<{ respondida: boolean; activa: boolean; completada: boolean; fecha_ultima: string | null }>("egresado/encuesta/estado");
        return data;
    },

    obtenerEstadoEncuestasActivas: async () => {
        const { data } = await api.get<{ items: Array<{
            encuesta_id: string;
            nombre: string;
            rol_destino: string;
            descripcion?: string;
            pasos: Array<{ paso: number; titulo: string; descripcion?: string; icono?: string; is_active?: boolean }>;
            campos: Array<{ key: string; label: string; type: string; required: boolean; options?: string[]; placeholder?: string; ancho?: number; alto?: number; orden?: number; paso?: number; seccion?: string }>;
            secciones: Array<{ id?: string; tipo_formulario: string; titulo: string; paso: number; orden: number; descripcion?: string; is_active?: boolean }>;
            activa: boolean;
            respondida: boolean;
            version: number;
        }> }>("egresado/encuestas/estado");
        return data;
    },

    registrarRespuestaEncuesta: async (encuestaId: string, respuesta: Record<string, unknown>) => {
        const { data } = await api.post(`egresado/encuestas/${encuestaId}/respuesta`, respuesta);
        return data;
    },


    // ── Encuesta de Pertinencia (CNA) ──
    enviarEncuesta: async (datos: {
        satisfaccion_general: number;
        nivel_pertinencia: number;
        competencias_mas_utilizadas: string[];
        competencias_faltantes: string[];
        sugerencias_mejora?: string;
        interes_participacion_docente: boolean;
        interes_mentor: boolean;
        interes_investigador: boolean;
        campos_dinamicos?: Record<string, unknown>;
    }) => {
        const { data } = await api.post("egresado/encuesta-pertinencia", datos);
        return data;
    },

    // ── Convocatorias Guardadas ──
    guardarConvocatoria: async (convId: string): Promise<{ message: string; guardado: boolean }> => {
        const { data } = await api.post(`egresado/guardados/${convId}`);
        return data;
    },

    quitarGuardado: async (convId: string): Promise<{ message: string; guardado: boolean }> => {
        const { data } = await api.delete(`egresado/guardados/${convId}`);
        return data;
    },

    listarGuardados: async (page = 1, pageSize = 12) => {
        const res = await api.get<{ data: Convocatoria[]; pagination: { total: number; page: number; total_pages: number } }>("egresado/guardados", { params: { page, page_size: pageSize } });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages,
        };
    },

    // ── IA 2.0 ──
    obtenerSugerenciasIA: async () => {
        const { data } = await api.get("egresado/ia/sugerencias-carrera");
        return data;
    },

    // ── Perfil Público ──
    obtenerConfigPerfilPublico: async (): Promise<PerfilPublicoConfig> => {
        const { data } = await api.get("egresado/perfil-publico/config");
        return data;
    },

    guardarConfigPerfilPublico: async (payload: PerfilPublicoSavePayload): Promise<{ count: number }> => {
        const { data } = await api.put("egresado/perfil-publico/config", payload);
        return data;
    },

    // ── Contratos ──
    getMisContratos: async (params?: { estado?: string; page?: number; page_size?: number }) => {
        const res = await api.get<{ data: ContratoEgresado[]; pagination: { total: number; page: number; page_size: number; total_pages: number }; conteo_por_estado?: Record<string, number> }>("egresado/contratos", { params });
        return {
            items: res.data.data,
            total: res.data.pagination.total,
            page: res.data.pagination.page,
            pages: res.data.pagination.total_pages,
            conteo_por_estado: res.data.conteo_por_estado || {},
        };
    },

    getContratoDetalle: async (id: string): Promise<ContratoEgresadoDetalle> => {
        const { data } = await api.get(`egresado/contratos/${id}`);
        return data;
    },

    aceptarContrato: async (id: string, mensaje?: string): Promise<{ message: string }> => {
        const { data } = await api.post(`egresado/contratos/${id}/aceptar`, { mensaje });
        return data;
    },

    rechazarContrato: async (id: string, motivo: string): Promise<{ message: string }> => {
        const { data } = await api.post(`egresado/contratos/${id}/rechazar`, { motivo });
        return data;
    },

    descargarContratoPDF: async (contratoId: string, filename: string) => {
        const res = await api.get(`egresado/contratos/${contratoId}/pdf`, {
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
};

