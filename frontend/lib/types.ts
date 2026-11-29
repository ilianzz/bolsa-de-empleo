// lib/types.ts

// Tipos compartidos para la integración con el backend
export type Rol = "admin" | "egresado" | "empresa" | "consultor" | "dev";
// Perfil de usuario
export interface UserProfile {
    id: string;
    email: string;
    rol: Rol;
    is_active: boolean;
    is_verified: boolean;
    must_change_password?: boolean;
    nombre?: string;
    apellido?: string;
    foto?: string;
}
// Token de respuesta
export interface TokenResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
    user: UserProfile;
}
// Configuración dinámmica de formularios
export interface PasoConfig {
    id: string;
    paso: number;
    tipo_formulario: string; // "GRADUATE" | "CONVOCATORIA"
    titulo: string;
    descripcion: string;
    icono?: string;
    created_at?: string;
    updated_at?: string;
}

export interface SeccionConfig {
    id: string;
    titulo: string;
    tipo_formulario: string;
    paso: number;
    descripcion?: string;
    orden: number;
    created_at?: string;
    updated_at?: string;
}

export interface CampoDinamicoItemResponse {
    id: string;
    nombre: string;
    etiqueta: string;
    tipo: string; // "TEXT" | "TEXTAREA" | "SELECT" | "DATE" | "NUMBER"
    descripcion?: string;
    placeholder?: string;
    obligatorio: boolean;
    seccion: string;
    paso: number;
    opciones?: string[];
    orden: number;
    ancho?: string;
    tipo_formulario: string;
    created_at?: string;
}

// Configuración completa de formulario
export interface FormularioConfiguracion {
    pasos: PasoConfig[];
    secciones: SeccionConfig[];
    campos: CampoDinamicoItemResponse[];
}

// Convocatoria
export interface Convocatoria {
    id: string;
    titulo: string;
    descripcion: string;
    requisitos?: string;
    funciones?: string;
    salario_min?: number;
    salario_max?: number;
    salario_visible: boolean;
    modalidad: string; // Presencial, Remoto, Híbrido
    tipo_contrato: string;
    ubicacion?: string;
    ciudad: string;
    vacantes: number;
    fecha_cierre?: string;
    estado: string;
    motivo_rechazo?: string;
    observaciones_admin?: string;
    empresa_id?: string;
    empresa_nombre?: string;
    empresa_logo?: string;       // URL del logo en Cloudinary
    categorias_nombres: string[];
    categorias_ids: string[];
    flyer_path?: string;
    vistas?: number;
    total_postulaciones?: number;
    ya_postulado?: boolean;
    ya_guardado?: boolean;
    es_recomendada_por_carrera?: boolean;
    relevance_score?: number;
    categoria_carrera_match?: boolean;
    seleccion_finalizada?: boolean;
    fecha_seleccion_finalizada?: string;
    campos_requeridos?: string[];  // Nombres de campos dinámicos seleccionados para esta convocatoria
    created_at: string;
}

// Datos del formulario básico para convocatorias
export interface BasicFormData {
    titulo: string;
    descripcion: string;
    requisitos: string;
    funciones: string;
    salario_min: number | null;
    salario_max: number | null;
    salario_visible: boolean;
    modalidad: string;
    tipo_contrato: string;
    ciudad: string;
    vacantes: number;
    fecha_cierre: string | null;
    categorias_ids: string[];
}

// Carousel
export interface CarouselItem {
    id: string;
    _id?: string; // Fallback para cuando el backend devuelve _id
    titulo: string;
    descripcion?: string;
    imagen_url: string;
    enlace?: string;
    texto_boton?: string;
    orden: number;
    is_active: boolean;
}

export interface Carrera {
    id?: string;
    nombre: string;
    institucion: string;
    fecha_fin?: string;
    nivel: string;
}

export interface Idioma {
    idioma: string;
    nivel: string;
}

export interface ExperienciaLaboral {
    cargo: string;
    nombre_empresa: string;
    fecha_inicio: string;
    fecha_fin?: string;
    responsabilidades?: string;
}

export interface Certificacion {
    nombre: string;
    institucion: string;
    fecha_obtencion?: string;
    enlace_credencial?: string;
}

export interface Egresado {
    id: string;
    nombres: string;
    apellidos: string;
    foto_perfil_url?: string;
    carreras?: Carrera[];
    email_personal?: string;
    user?: {
        email?: string;
    };
    telefono_movil?: string;
    ciudad_residencia?: string;
    departamento_residencia?: string;
    cv_url?: string;
    habilidades?: string[];
    idiomas?: Idioma[];
    experiencia_laboral?: ExperienciaLaboral[];
    certificaciones?: Certificacion[];
    educacion?: EducacionItem[];
    resumen_profesional?: string;
    empleado_actualmente?: boolean;
    empresa_actual?: string;
    cargo_actual?: string;
    linkedin?: string;
    programa_academico?: string;
    titulo_itp?: string;
    año_egreso?: number | string;
    datos_extra?: Record<string, unknown>;
}

export interface EducacionItem {
    institucion: string;
    titulo: string;
    nivel: string;
    fecha_inicio: string;
    fecha_fin?: string;
    estado: string;
}

export interface Categoria {
    id: string;
    nombre: string;
    slug: string;
    icono?: string;
    color?: string;
    is_active: boolean;
}

export interface CampoDinamico {
    id: string;
    nombre: string;
    titulo?: string;
    tipo: "texto" | "email" | "fecha" | "numero" | "archivo" | "select" | "checkbox" | "textarea" | "tel" | "ubicacion" | "salario" | "carreras";
    requerido?: boolean;
    obligatorio?: boolean;
    paso?: number;
    orden?: number;
    placeholder?: string;
    opciones?: Array<{ label: string; value: string | number }>;
    descripcion?: string;
    is_active?: boolean;
    es_nuevo?: boolean;
    seccion?: string;
    created_at?: string;
    updated_at?: string;
    tipo_formulario?: string;
    condicionales?: any[];
    acciones?: any[];
}

// ── Perfil Público ───────────────────────────────────────────────────────────

export interface PerfilPublicoCampoConfig {
    campo_config: {
        id: string;
        nombre: string;
        etiqueta: string;
        tipo: string;
        seccion?: string;
        paso: number;
        orden: number;
        opciones: string[];
        sub_campos: any[];
        placeholder?: string;
        descripcion?: string;
    };
    visible: boolean;
    orden: number;
    valor: any;
}

export interface PerfilPublicoConfig {
    config: PerfilPublicoCampoConfig[];
    pasos: PasoConfig[];
    secciones: SeccionConfig[];
}

export interface PerfilPublicoSavePayload {
    configs: {
        campo_id: string;
        visible: boolean;
        orden: number;
    }[];
}

export interface PerfilPublicoEmpresaResponse {
    nombres: string;
    apellidos: string;
    foto_perfil_url: string | null;
    carreras: { id: string; nombre: string; nivel: string; fecha_graduacion: string }[];
    campos: PerfilPublicoCampoConfig[];
    cv_url?: string | null;
    cv_nombre?: string | null;
}