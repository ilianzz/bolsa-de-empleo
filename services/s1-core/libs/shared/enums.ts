/**
 * SSOT Enums – Sistema Bolsa Empleo UniPutumayo
 * Mirror de libs/shared/enums.py para S2 (NestJS) y Frontend.
 * Mantener sincronizado con enums.py y enums.go
 */

export enum RolUsuario {
  ADMIN = "admin",
  EGRESADO = "egresado",
  EMPRESA = "empresa",
  DIRECTIVO = "directivo",
  CONSULTOR = "consultor",
  DEV = "dev",
}

export enum EstadoConvocatoria {
  PENDIENTE = "pendiente",
  APROBADA = "aprobada",
  RECHAZADA = "rechazada",
  CERRADA = "cerrada",
  PAUSADA = "pausada",
  CANCELADA = "cancelada",
}

export enum EstadoPostulacion {
  POSTULADO = "postulado",
  CONSIDERADO = "considerado",
  RECHAZADO = "rechazado",
  CONTRATADO = "contratado",
  NO_CONTRATADO = "no_contratado",
  CANCELADO = "cancelado",
  OFERTADO = "ofertado",
  CONTRATO_PENDIENTE = "contrato_pendiente",
  CONTRATO_ACEPTADO = "contrato_aceptado",
  CONTRATO_RECHAZADO = "contrato_rechazado",
}

export enum EstadoEmpresa {
  PENDIENTE = "pendiente",
  APROBADA = "aprobada",
  RECHAZADA = "rechazada",
  SUSPENDIDA = "suspendida",
}

export enum EstadoContrato {
  PENDIENTE = "pendiente",
  ACEPTADO = "aceptado",
  RECHAZADO_EGRESADO = "rechazado_egresado",
  EXPIRADO = "expirado",
  ACTIVO = "activo",
  FINALIZADO = "finalizado",
  CANCELADO = "cancelado",
}

export enum TipoDocumento {
  HOJA_VIDA = "hoja_vida",
  CERTIFICADO = "certificado",
  DIPLOMA = "diploma",
  OTRO = "otro",
}

export enum ModalidadTrabajo {
  PRESENCIAL = "presencial",
  REMOTO = "remoto",
  HIBRIDO = "hibrido",
}

export enum TipoContrato {
  TERMINO_FIJO = "termino_fijo",
  TERMINO_INDEFINIDO = "termino_indefinido",
  OBRA_LABOR = "obra_labor",
  PRESTACION_SERVICIOS = "prestacion_servicios",
  PRACTICAS = "practicas",
}

export enum RangoSalarial {
  MENOS_1_SMMLV = "Menos de 1 SMMLV",
  ENTRE_1_2_SMMLV = "1 - 2 SMMLV",
  ENTRE_2_3_SMMLV = "2 - 3 SMMLV",
  ENTRE_3_5_SMMLV = "3 - 5 SMMLV",
  MAS_5_SMMLV = "Más de 5 SMMLV",
}

export enum NivelCargo {
  DIRECTIVO = "Directivo / Gerencial",
  PROFESIONAL = "Profesional / Especialista",
  TECNICO = "Técnico / Tecnólogo",
  ASISTENCIAL = "Asistencial / Operativo",
  OTRO = "Otro",
}

export enum TipoCampoDinamico {
  TEXT = "text",
  TEXTAREA = "textarea",
  NUMBER = "number",
  DATE = "date",
  EMAIL = "email",
  TEL = "tel",
  SELECT = "select",
  FILE = "file",
  CHECKBOX = "checkbox",
  REPEATER = "repeater",
  UBICACION = "ubicacion",
  SALARIO = "salario",
  CARRERAS = "carreras",
  CATEGORIAS = "categorias",
}

export enum FormType {
  GRADUATE = "graduate",
  COMPANY = "company",
  GRADUATE_SURVEY = "graduate_survey",
  EMPLOYER_SURVEY = "employer_survey",
  JOB_APPLICATION = "job_application",
  CONVOCATORIA = "convocatoria",
}

export enum TipoDocumentoIdentidad {
  CC = "CC",
  CE = "CE",
  PA = "PA",
  TI = "TI",
  RC = "RC",
  NIT = "NIT",
  PPT = "PPT",
  OTRO = "OTRO",
}

export enum NivelEstudioITP {
  TECNICO_PROFESIONAL = "tecnico_profesional",
  TECNOLOGICO = "tecnologico",
  PROFESIONAL = "profesional",
  ESPECIALISTA = "especialista",
}

export const CARRERAS_UNIPUTUMAYO: readonly string[] = [
  "Técnica Profesional en Operación de Proyectos Agropecuarios Ecológicos",
  "Técnica Profesional en Operación de Proyectos de Biocomercio",
  "Tecnología Administración y Contabilidad Sistematizada",
  "Tecnología en Programación y Sistemas",
  "Tecnología Agraria",
  "Tecnología en Educación Física",
  "Tecnología en Minas",
  "Tecnología Ambiental",
  "Tecnología en Saneamiento Ambiental",
  "Tecnología Forestal",
  "Tecnología en Recursos Forestales",
  "Tecnología en Gestión Contable",
  "Tecnología en Gestión Empresarial",
  "Tecnología en Gestión Empresarial y de la Innovación",
  "Tecnología en Desarrollo de Software",
  "Tecnología en Obras Civiles",
  "Tecnología en Producción Agroindustrial",
  "Tecnología en Gestión Agropecuaria Ecológica",
  "Tecnología en Gestión Sostenible de la Biodiversidad y el Biocomercio",
  "Tecnología en Gestión Comercial",
  "Ingeniería Ambiental",
  "Ingeniería de Sistemas",
  "Administración de Empresas",
  "Ingeniería Forestal",
  "Ingeniería Civil",
  "Ingeniería Agroindustrial",
  "Contaduría Pública",
  "Administración de Negocios Internacionales",
  "Especialización Tecnológica en Gerencia de Mypimes",
  "Especialización Tecnológica en Formulación y Evaluación de Proyectos de Inversión",
] as const;

export const ROLE_HIERARCHY: Record<RolUsuario, number> = {
  [RolUsuario.DEV]: 0,
  [RolUsuario.ADMIN]: 1,
  [RolUsuario.DIRECTIVO]: 2,
  [RolUsuario.EGRESADO]: 3,
  [RolUsuario.EMPRESA]: 4,
  [RolUsuario.CONSULTOR]: 5,
};
