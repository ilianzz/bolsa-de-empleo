import type { CarouselItem } from "../central-types";

export interface Paginated<T> {
    items: T[];
    total: number;
    total_unicos?: number;
    page: number;
    page_size: number;
    total_pages: number;
    has_next?: boolean;
    has_prev?: boolean;
}

export interface CategoriaItem {
    id: string;
    nombre: string;
    slug: string;
    descripcion?: string;
    color?: string;
    icono?: string;
    carreras_ids?: string[];
    carreras_nombres?: string[];
}

export interface CategoriaPayload {
    nombre: string;
    descripcion?: string;
    color?: string;
    icono?: string;
    carreras_ids?: string[];
}

export interface ConvocatoriaAdminItem {
    id: string;
    titulo: string;
    estado: string;
    empresa_id?: string;
    empresa_nombre?: string;
    modalidad?: string;
    tipo_contrato?: string;
    ubicacion?: string;
    vacantes?: number;
    total_postulaciones?: number;
    salario_min?: number;
    salario_max?: number;
    salario_visible?: boolean;
    fecha_publicacion?: string;
    fecha_cierre?: string;
    categorias_ids?: string[];
    categorias_nombres?: string[];
    created_at: string;
    edit_count?: number;
    last_edited_at?: string | null;
    descripcion?: string;
    requisitos?: string;
    funciones?: string;
    motivo_rechazo?: string;
    observaciones_admin?: string;
    nivel_riesgo_global?: string;
    requiere_revision_manual?: boolean;
    analizado_por?: string;
}

export type EstadoEmpresa = 'pendiente' | 'aprobada' | 'rechazada' | 'suspendida';

export interface EmpresaAdminItem {
    id: string;
    razon_social: string;
    nit: string;
    estado: EstadoEmpresa;
    ciudad?: string;
    departamento?: string;
    sector?: string;
    descripcion?: string;
    telefono?: string;
    logo?: string;
    nombre_contacto: string;
    cargo_contacto?: string;
    email_contacto: string;
    is_active: boolean;
    motivo_rechazo?: string;
    created_at: string;
    updated_at?: string;
    campos_dinamicos?: Record<string, unknown>;
}

export interface CuentaInfo {
    existe: boolean;
    activa: boolean;
    verificada: boolean;
    eliminada: boolean;
    ultimo_acceso: string | null;
}

export interface EgresadoAdminItem {
    id: string;
    nombre: string;
    apellido: string;
    numero_documento?: string;
    tipo_documento?: string;
    celular?: string;
    email?: string;
    cuenta: CuentaInfo;
    is_active: boolean;
    total_titulaciones: number;
    es_titulado_multiple: boolean;
    carrera_nombre?: string | null;
    carrera_nivel?: string | null;
    carrera_id?: string | null;
    carreras: { carrera_nombre: string; carrera_nivel: string; carrera_id: string }[];
    carrera_principal: { carrera_nombre: string; carrera_nivel: string; carrera_id: string } | null;
}

export interface FormacionRegistradoItem {
    nivel_estudio_itp?: string | null;
    titulo_itp?: string | null;
    programa_academico?: string | null;
}

export interface RegistradoAdminItem {
    id: string;
    email: string;
    is_active: boolean;
    is_verified: boolean;
    created_at: string;
    last_login?: string;
    nombre?: string;
    apellido?: string;
    numero_documento?: string;
    total_documentos: number;
    total_formaciones: number;
    formaciones: FormacionRegistradoItem[];
    egresado_id?: string | null;
    campos_dinamicos?: Record<string, unknown>;
}

export interface SubCampoConfig {
    id?: string;
    nombre: string;
    etiqueta: string;
    tipo: string;
    descripcion?: string;
    placeholder?: string;
    obligatorio: boolean;
    opciones: string[];
    ancho: number;
}

export interface CampoDinamicoItem {
    id: string;
    tipo_formulario: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    nombre: string;
    etiqueta: string;
    seccion?: string;
    tipo: string;
    descripcion?: string;
    placeholder?: string;
    obligatorio: boolean;
    opciones: string[];
    sub_campos?: SubCampoConfig[];
    orden: number;
    ancho: number;
    alto: number;
    paso: number;
    editable_por_usuario: boolean;
    requiere_verificacion: boolean;
    is_active: boolean;
}

export interface CampoDinamicoPayload {
    tipo_formulario: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    nombre: string;
    etiqueta: string;
    seccion?: string;
    tipo: string;
    descripcion?: string;
    placeholder?: string;
    obligatorio: boolean;
    orden: number;
    ancho: number;
    alto: number;
    paso: number;
    editable_por_usuario: boolean;
    requiere_verificacion: boolean;
    opciones?: string[];
    sub_campos?: SubCampoConfig[];
    is_active?: boolean;
    depende_de?: {
        tipo?: "campo" | "paso" | "seccion";
        campo_origen?: string;
        operador?: string;
        valor_esperado?: string;
    };
}

export interface PasoConfigItem {
    id: string;
    paso: number;
    tipo_formulario: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    titulo: string;
    descripcion?: string;
    icono?: string;
    is_active?: boolean;
}

export interface PasoConfigPayload {
    paso: number;
    tipo_formulario: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    titulo: string;
    descripcion?: string;
    icono?: string;
    is_active?: boolean;
}

export interface SeccionConfigItem {
    id: string;
    tipo_formulario: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    titulo: string;
    paso: number;
    orden: number;
    is_active: boolean;
}

export interface SeccionConfigPayload {
    tipo_formulario: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    titulo: string;
    paso: number;
    orden: number;
    is_active?: boolean;
}

export interface ModalidadData {
    modalidad: string;
    total: number;
    porcentaje: number;
}

export interface EstadisticasData {
    resumen: {
        total_egresados: number;
        egresados_empleados: number;
        total_empresas: number;
        total_convocatorias: number;
        total_postulaciones: number;
        convocatorias_pendientes: number;
        empresas_pendientes: number;
        tasa_empleabilidad: number;
    };
    sectores: Array<{ sector: string; total_empleados: number; porcentaje: number }>;
    empresas_aliadas: Array<{ empresa: string; total_contratados: number; sector?: string }>;
    contrataciones_mensuales: Array<{ mes: string; total: number }>;
    modalidad_contrato?: ModalidadData[];
}

export interface IndicadoresCNA {
    total_egresados: number;
    empleabilidad_por_programa: Array<{
        programa: string;
        nivel?: string;
        total: number;
        empleados: number;
        tasa: number;
    }>;
    formacion_continua: {
        total_con_posgrado: number;
        porcentaje: number;
    };
    distribucion_salarial: Array<{
        rango: string;
        cantidad: number;
    }>;
}

export interface AnalisisPertinencia {
    total_respuestas: number;
    satisfaccion_promedio: number;
    pertinencia_promedio: number;
    competencias_demandadas: Array<{
        competencia: string;
        menciones: number;
    }>;
}

export interface SatisfaccionEmpleadores {
    total_evaluaciones: number;
    promedios: {
        desempeño_tecnico: number;
        competencias_blandas: number;
        etica_y_valores: number;
        capacidad_aprendizaje: number;
        satisfaccion_general: number;
    };
    tasa_recontratacion: number;
}

export interface ResultadoDinamicoCampo {
    clave: string;
    label: string;
    promedio: number;
    total_respuestas: number;
}

export interface OpcionDinamica {
    respuesta: string;
    conteo: number;
    porcentaje: number;
}

export interface ResultadoDinamicoCategorico {
    clave: string;
    label: string;
    total_respuestas: number;
    opciones: OpcionDinamica[];
}

export interface EncuestaCampoConfig {
    key: string;
    label: string;
    type: string;
    required?: boolean;
    options?: string[];
    placeholder?: string;
    descripcion?: string;
    ancho?: number;
    alto?: number;
    orden?: number;
    paso?: number;
    seccion?: string;
    is_active?: boolean;
    editable_por_usuario?: boolean;
    requiere_verificacion?: boolean;
}

export interface EncuestaPasoConfig {
    paso: number;
    titulo: string;
    descripcion?: string;
    icono?: string;
    is_active?: boolean;
}

export interface EncuestaDefinicionItem {
    id: string;
    nombre: string;
    rol_destino: "egresado" | "empresa" | string;
    descripcion?: string | null;
    pasos?: EncuestaPasoConfig[];
    campos: EncuestaCampoConfig[];
    secciones?: SeccionConfigItem[];
    activa: boolean;
    version: number;
    created_at?: string;
    updated_at?: string;
}

export interface EncuestaDefinicionPayload {
    nombre: string;
    rol_destino: "egresado" | "empresa" | string;
    descripcion?: string | null;
    pasos?: EncuestaPasoConfig[];
    campos: EncuestaCampoConfig[];
    secciones?: SeccionConfigItem[];
    activa?: boolean;
    version?: number;
}

export interface ResultadosDinamicosEncuestas {
    egresados: {
        numericos: ResultadoDinamicoCampo[];
        categoricos: ResultadoDinamicoCategorico[];
    };
    empleadores: {
        numericos: ResultadoDinamicoCampo[];
        categoricos: ResultadoDinamicoCategorico[];
    };
}

export interface CategoriaSugeridaResult {
    nombre: string;
    slug: string;
    score: number;
    coincidencias: string[];
}

export interface AnalisisConvocatoriaResult {
    riesgo_scam: boolean;
    nivel_riesgo: "ninguno" | "bajo" | "medio" | "alto";
    señales_detectadas: string[];
    categorias_sugeridas: CategoriaSugeridaResult[];
    resumen: string;
}

export interface EgresadoBusquedaResult {
    encontrado: boolean;
    datos: Record<string, unknown> | null;
}

export interface EgresadoCatalogOption {
    value: string;
    label: string;
    count?: number;
    count_unicos?: number;
    nivel?: string;
}

export interface EgresadoCatalogosResponse {
    niveles: EgresadoCatalogOption[];
    titulos: EgresadoCatalogOption[];
    programas: EgresadoCatalogOption[];
    areas: EgresadoCatalogOption[];
}

export interface SaberProData {
    anio?: number;
    periodo?: string;
    puntaje_global?: number;
    modulo_comun?: number;
    modulo_especifico?: number;
    url_certificado?: string;
}

export interface ExperienciaLaboralData {
    empresa: string;
    cargo: string;
    descripcion?: string;
    fecha_inicio: string;
    fecha_fin?: string;
    es_actual: boolean;
    ciudad?: string;
    tipo_contrato?: string;
    rango_salarial?: string;
    nivel_cargo?: string;
}

export interface EducacionFormalData {
    institucion: string;
    titulo: string;
    nivel: string;
    fecha_inicio: string;
    fecha_fin?: string;
    en_curso: boolean;
}

export interface IdiomaData {
    idioma: string;
    nivel: string;
}

export interface CertificacionData {
    nombre: string;
    institucion: string;
    fecha?: string;
    url?: string;
}

export interface DocumentoAdjuntoData {
    nombre: string;
    ruta: string;
    tipo: string;
    subido_at: string;
}

export interface UsuarioVinculadoData {
    id: string;
    email: string;
    is_active: boolean;
    is_verified: boolean;
    must_change_password: boolean;
    last_login?: string;
    created_at: string;
}

export interface CarreraItpItem {
    id: string;
    carrera_id: string;
    nombre_carrera: string;
    nivel: string;
    fecha_graduacion?: string;
    periodo_graduacion?: string;
    sede_itp?: string;
}

export interface EgresadoDetalleResponse {
    id: string;
    nombre: string;
    apellido: string;
    tipo_documento: string;
    numero_documento: string;
    email?: string;
    celular?: string;
    foto_perfil?: string;
    linkedin?: string;
    nivel_estudio_itp?: string;
    titulo_itp?: string;
    programa_academico?: string;
    fecha_graduacion?: string;
    carreras_itp?: CarreraItpItem[];
    saber_pro?: SaberProData;
    resumen_profesional?: string;
    experiencias: ExperienciaLaboralData[];
    educacion: EducacionFormalData[];
    habilidades_tags: string[];
    habilidades: { nombre: string; nivel: string }[];
    idiomas: IdiomaData[];
    certificaciones: CertificacionData[];
    cv_documento?: DocumentoAdjuntoData;
    documentos: DocumentoAdjuntoData[];
    campos_adicionales: Record<string, unknown>;
    is_active: boolean;
    encuesta_completada: boolean;
    created_at: string;
    updated_at: string;
    usuario?: UsuarioVinculadoData;
    grados_relacionados?: {
        id: string;
        nivel_estudio_itp?: string;
        titulo_itp?: string;
        programa_academico?: string;
        es_actual: boolean;
    }[];
}

export interface EgresadoPerfilCompletoResponse {
    id: string;
    nombre: string;
    apellido: string;
    email?: string | null;
    tipo_documento: string;
    numero_documento: string;
    celular?: string | null;
    linkedin?: string | null;
    foto_perfil?: string | null;
    encuesta_completada: boolean;
    is_active: boolean;
    carreras_itp: CarreraItpItem[];
    es_titulado_multiple: boolean;
    datos_extra: Record<string, unknown>;
    [key: string]: unknown;
}

export interface DistribucionNivelItem {
    nivel: string;
    valor: string;
    total: number;
}

export interface EgresadoResumenConteo {
    total_egresados: number;
    total_unicos?: number;
    con_cuenta: number;
    sin_cuenta: number;
    total_titulados_multiple: number;
    distribucion_nivel: DistribucionNivelItem[];
    distribucion_nivel_unicos?: DistribucionNivelItem[];
}

export interface VideoItem {
    id?: string;
    _id?: string;
    titulo: string;
    descripcion?: string;
    youtube_url: string;
    orden: number;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface VideoPayload {
    titulo: string;
    descripcion?: string;
    youtube_url: string;
    orden: number;
    is_active: boolean;
}

export interface SolicitudRegistroItem {
    id: string;
    tipo_documento: string;
    numero_documento: string;
    nombre: string;
    apellido: string;
    email: string;
    estado: "pendiente" | "aprobado" | "rechazado";
    motivo_rechazo?: string;
    revisado_por?: string;
    revisado_at?: string;
    created_at: string;
    updated_at: string;
}

export interface EncuestaConfigResponse {
    encuesta_egresados_activa: boolean;
    encuesta_empleadores_activa: boolean;
    updated_at?: string;
    updated_by?: string;
}

export interface TendenciasLaboralesCNA {
    habilidades_demandadas: Array<{ name: string; value: number }>;
    ciudades_top: Array<{ city: string; count: number }>;
    tipos_contrato: Array<{ type: string; value: number }>;
    total_analizado: number;
    fecha_analisis: string;
}

export interface IndicadorCNAEvaluado {
    id: string;
    modulo_cna: string;
    nombre: string;
    descripcion: string;
    formula: string;
    fuente: string;
    valor: number | null;
    unidad: string;
    meta: number;
    operador: ">=" | "<=";
    estado: "cumple" | "no_cumple" | "sin_datos" | "informativo";
}

export interface ResumenCumplimientoCNA {
    total_indicadores: number;
    evaluables: number;
    cumple: number;
    no_cumple: number;
    sin_datos: number;
    informativos: number;
    porcentaje_cumplimiento: number | null;
}

export interface SeguimientoEgresadosCNA {
    total_egresados: number;
    con_vinculacion_registrada: number;
    porcentaje_vinculacion: number;
    promedio_primer_empleo_dias?: number | null;
    mediana_primer_empleo_dias?: number | null;
    total_egresados_con_experiencia?: number;
    porcentaje_relacion_estudios?: number;
    con_movilidad_laboral: number;
    porcentaje_movilidad: number;
    total_egresados_con_carrera?: number;
    distribucion_sectores?: Array<{ sector: string; total: number }>;
    distribucion_salarios?: Array<{ rango: string; cantidad: number }>;
    distribucion_geografica?: Array<{ ciudad: string; total: number }>;
    distribucion_tipos_vinculacion?: Array<{ tipo: string; total: number; porcentaje: number }>;
    distribucion_niveles_cargo?: Array<{ nivel: string; total: number; porcentaje: number }>;
    emprendimientos_total?: number;
    egresados_emprendedores?: number;
    porcentaje_emprendimiento?: number;
    participacion_total?: number;
    egresados_participantes?: number;
    porcentaje_participacion?: number;
    logros_total?: number;
    egresados_reconocidos?: number;
    porcentaje_logros?: number;
    pertinencia_total_respuestas?: number;
    satisfaccion_general_promedio?: number | null;
    pertinencia_promedio?: number | null;
    competencias_mas_utilizadas?: Array<{ competencia: string; total: number }>;
    competencias_faltantes?: Array<{ competencia: string; total: number }>;
    indicadores_evaluados?: IndicadorCNAEvaluado[];
    resumen_cumplimiento?: ResumenCumplimientoCNA;
    egresados_con_postulacion?: number;
    porcentaje_postulacion?: number;
    total_postulaciones?: number;
    scope?: string;
}

import type { DatoGrafico, EstadisticasCampo } from "./encuestasApi";

export interface CNAModuloResultado {
    id: string;
    titulo: string;
    campos: Array<{
        key: string;
        label: string;
        tipo: string;
        datos: DatoGrafico[];
        estadisticas: EstadisticasCampo;
    }>;
}

export interface CNAIndicadoresResponse {
    total_egresados: number;
    scope: string;
    modulos: CNAModuloResultado[];
}

export interface CNAIndicadoresResponseV2 {
    total_egresados: number;
    scope: string;
    modulos: CNAModuloResultado[];
}

export interface CarreraItem {
    id: string;
    _id?: string;
    nombre: string;
    nivel: string;
    descripcion?: string;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface CarreraPayload {
    nombre: string;
    nivel: string;
    descripcion?: string;
    is_active: boolean;
}

export interface DuplicadoEgresadoItem {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
    celular: string;
    cuenta: CuentaInfo;
    is_active: boolean;
    carreras: { carrera_nombre: string }[];
    created_at: string;
}

export interface GrupoDuplicado {
    numero_documento: string;
    total: number;
    egresados: DuplicadoEgresadoItem[];
}

export interface GrupoDuplicadosResponse {
    grupos: GrupoDuplicado[];
    total_grupos: number;
}
