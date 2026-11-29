"""
SSOT Enums – Sistema Bolsa Empleo UniPutumayo
Extraído de backend/app/utils/enums.py:1 (monolito) para compartir entre S1/S2/S3.
Mantener sincronizado con libs/shared/enums.ts y enums.go
"""
from enum import Enum


class RolUsuario(str, Enum):
    ADMIN = "admin"
    EGRESADO = "egresado"
    EMPRESA = "empresa"
    DIRECTIVO = "directivo"
    CONSULTOR = "consultor"
    DEV = "dev"


class EstadoConvocatoria(str, Enum):
    PENDIENTE = "pendiente"
    APROBADA = "aprobada"
    RECHAZADA = "rechazada"
    CERRADA = "cerrada"
    PAUSADA = "pausada"
    CANCELADA = "cancelada"


class EstadoPostulacion(str, Enum):
    POSTULADO = "postulado"
    CONSIDERADO = "considerado"
    RECHAZADO = "rechazado"
    CONTRATADO = "contratado"
    NO_CONTRATADO = "no_contratado"
    CANCELADO = "cancelado"
    OFERTADO = "ofertado"
    CONTRATO_PENDIENTE = "contrato_pendiente"
    CONTRATO_ACEPTADO = "contrato_aceptado"
    CONTRATO_RECHAZADO = "contrato_rechazado"


class EstadoEmpresa(str, Enum):
    PENDIENTE = "pendiente"
    APROBADA = "aprobada"
    RECHAZADA = "rechazada"
    SUSPENDIDA = "suspendida"


class EstadoContrato(str, Enum):
    PENDIENTE = "pendiente"
    ACEPTADO = "aceptado"
    RECHAZADO_EGRESADO = "rechazado_egresado"
    EXPIRADO = "expirado"
    ACTIVO = "activo"
    FINALIZADO = "finalizado"
    CANCELADO = "cancelado"


class TipoDocumento(str, Enum):
    HOJA_VIDA = "hoja_vida"
    CERTIFICADO = "certificado"
    DIPLOMA = "diploma"
    OTRO = "otro"


class ModalidadTrabajo(str, Enum):
    PRESENCIAL = "presencial"
    REMOTO = "remoto"
    HIBRIDO = "hibrido"


class TipoContrato(str, Enum):
    TERMINO_FIJO = "termino_fijo"
    TERMINO_INDEFINIDO = "termino_indefinido"
    OBRA_LABOR = "obra_labor"
    PRESTACION_SERVICIOS = "prestacion_servicios"
    PRACTICAS = "practicas"


class RangoSalarial(str, Enum):
    MENOS_1_SMMLV = "Menos de 1 SMMLV"
    ENTRE_1_2_SMMLV = "1 - 2 SMMLV"
    ENTRE_2_3_SMMLV = "2 - 3 SMMLV"
    ENTRE_3_5_SMMLV = "3 - 5 SMMLV"
    MAS_5_SMMLV = "Más de 5 SMMLV"


class NivelCargo(str, Enum):
    DIRECTIVO = "Directivo / Gerencial"
    PROFESIONAL = "Profesional / Especialista"
    TECNICO = "Técnico / Tecnólogo"
    ASISTENCIAL = "Asistencial / Operativo"
    OTRO = "Otro"


class NivelEducativo(str, Enum):
    TECNICO = "tecnico"
    TECNOLOGO = "tecnologo"
    PROFESIONAL = "profesional"
    ESPECIALIZACION = "especializacion"
    MAESTRIA = "maestria"
    DOCTORADO = "doctorado"


class TipoCampoDinamico(str, Enum):
    TEXT = "text"
    TEXTAREA = "textarea"
    NUMBER = "number"
    DATE = "date"
    EMAIL = "email"
    TEL = "tel"
    SELECT = "select"
    FILE = "file"
    CHECKBOX = "checkbox"
    REPEATER = "repeater"
    UBICACION = "ubicacion"
    SALARIO = "salario"
    CARRERAS = "carreras"
    CATEGORIAS = "categorias"


class FormType(str, Enum):
    GRADUATE = "graduate"
    COMPANY = "company"
    GRADUATE_SURVEY = "graduate_survey"
    EMPLOYER_SURVEY = "employer_survey"
    JOB_APPLICATION = "job_application"
    CONVOCATORIA = "convocatoria"


class TipoDocumentoIdentidad(str, Enum):
    CC = "CC"
    CE = "CE"
    PA = "PA"
    TI = "TI"
    RC = "RC"
    NIT = "NIT"
    PPT = "PPT"
    OTRO = "OTRO"


class NivelEstudioITP(str, Enum):
    TECNICO_PROFESIONAL = "tecnico_profesional"
    TECNOLOGICO = "tecnologico"
    PROFESIONAL = "profesional"
    ESPECIALISTA = "especialista"


class TipoVinculacion(str, Enum):
    EMPLEO_FORMAL = "empleo_formal"
    PRESTACION_SERVICIOS = "prestacion_servicios"
    EMPRENDIMIENTO = "emprendimiento"
    INDEPENDIENTE = "independiente"


class TipoLogro(str, Enum):
    RECONOCIMIENTO = "reconocimiento"
    PREMIO = "premio"
    CARGO_DIRECTIVO = "cargo_directivo"
    PUBLICACION = "publicacion"
    OTRO = "otro"


class TipoParticipacion(str, Enum):
    DOCENTE = "docente"
    MENTOR = "mentor"
    COMITE = "comite"
    EVENTO = "evento"
    INVESTIGACION = "investigacion"
    OTRO = "otro"


class NivelIdioma(str, Enum):
    A1 = "A1"
    A2 = "A2"
    B1 = "B1"
    B2 = "B2"
    C1 = "C1"
    C2 = "C2"
    NATIVO = "Nativo"
    HSK1 = "HSK1"
    HSK2 = "HSK2"
    HSK3 = "HSK3"
    HSK4 = "HSK4"
    HSK5 = "HSK5"
    HSK6 = "HSK6"
    JLPT_N5 = "JLPT N5"
    JLPT_N4 = "JLPT N4"
    JLPT_N3 = "JLPT N3"
    JLPT_N2 = "JLPT N2"
    JLPT_N1 = "JLPT N1"
    TOPIK_1 = "TOPIK 1"
    TOPIK_2 = "TOPIK 2"
    TOPIK_3 = "TOPIK 3"
    TOPIK_4 = "TOPIK 4"
    TOPIK_5 = "TOPIK 5"
    TOPIK_6 = "TOPIK 6"


class IdiomaDisponible(str, Enum):
    ESPANOL = "Español"
    INGLES = "Inglés"
    MANDARIN = "Mandarín"
    HINDI = "Hindi"
    ARABE = "Árabe"
    PORTUGUES = "Portugués"
    BENGALI = "Bengalí"
    RUSO = "Ruso"
    JAPONES = "Japonés"
    PUNJABI = "Punjabi"
    ALEMAN = "Alemán"
    JAVANES = "Javanés"
    FRANCES = "Francés"
    COREANO = "Coreano"


# Constante unificada
CARRERAS_UNIPUTUMAYO: tuple[str, ...] = (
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
)

ROLE_HIERARCHY: dict[RolUsuario, int] = {
    RolUsuario.DEV: 0,
    RolUsuario.ADMIN: 1,
    RolUsuario.DIRECTIVO: 2,
    RolUsuario.EGRESADO: 3,
    RolUsuario.EMPRESA: 4,
    RolUsuario.CONSULTOR: 5,
}
