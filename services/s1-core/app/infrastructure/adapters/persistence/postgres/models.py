"""
Modelos Postgres S1 CORE – Fase 4 completo
Mapean entidades del dominio a tablas relacionales normalizadas.
Mirror de 34 DOCUMENT_MODELS de backend/app/database.py:56 pero transaccional.

Fase 4: dual-write Postgres (primario) + Mongo (mirror) hasta Fase 5.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, JSON, Text, Index, ForeignKey, UniqueConstraint, Date, Table
from sqlalchemy.orm import declarative_base
import uuid

Base = declarative_base()


def gen_uuid() -> str:
    return str(uuid.uuid4())


# ── Identidad ──
class UserTable(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=gen_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    rol = Column(String, nullable=False, index=True)  # RolUsuario
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    is_deleted = Column(Boolean, default=False)
    must_change_password = Column(Boolean, default=False)
    totp_secret = Column(String, nullable=True)
    is_2fa_enabled = Column(Boolean, default=False)
    backup_codes = Column(JSON, default=list)
    reset_password_code = Column(String, nullable=True)
    reset_password_expires = Column(DateTime(timezone=True), nullable=True)
    verification_token = Column(String, nullable=True, index=True)
    verification_token_expires = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    last_login = Column(DateTime(timezone=True), nullable=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)


class CarreraTable(Base):
    __tablename__ = "carreras"
    id = Column(String, primary_key=True, default=gen_uuid)
    nombre = Column(String, unique=True, nullable=False, index=True)
    nivel = Column(String, nullable=False)  # NivelEstudioITP
    descripcion = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)


class EgresadoTable(Base):
    __tablename__ = "egresados"
    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    nombre = Column(String, nullable=False)
    apellido = Column(String, nullable=False)
    tipo_documento = Column(String, nullable=False, default="CC")
    numero_documento = Column(String, nullable=False, index=True)
    email = Column(String, nullable=False, index=True)
    celular = Column(String, nullable=True)
    foto_perfil = Column(String, nullable=True)
    fecha_nacimiento = Column(Date, nullable=True)
    ciudad = Column(String, nullable=True)
    departamento = Column(String, nullable=True)
    direccion = Column(String, nullable=True)
    linkedin = Column(String, nullable=True)
    resumen_profesional = Column(Text, nullable=True)
    experiencia_anios = Column(Integer, default=0)
    experiencia_meses = Column(Integer, default=0)
    nivel_estudio_itp = Column(String, nullable=True)
    titulo_itp = Column(String, nullable=True)
    programa_academico = Column(String, nullable=True)
    fecha_graduacion = Column(Date, nullable=True)
    habilidades_tags = Column(JSON, default=list)
    idiomas_registro = Column(JSON, default=list)
    hoja_vida = Column(JSON, default=dict)  # experiencias/educacion/habilidades/certificaciones
    cv_documento = Column(JSON, nullable=True)  # {nombre, ruta, tipo}
    empleado_actualmente = Column(Boolean, default=False)
    empresa_actual = Column(String, nullable=True)
    cargo_actual = Column(String, nullable=True)
    acepta_tratamiento_datos = Column(Boolean, default=True)
    acepta_terminos = Column(Boolean, default=True)
    fecha_aceptacion_legal = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    encuesta_completada = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        UniqueConstraint("tipo_documento", "numero_documento", name="uq_egresado_documento"),
    )


class EgresadoCarreraTable(Base):
    __tablename__ = "egresados_carreras"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String, ForeignKey("egresados.id", ondelete="CASCADE"), nullable=False)
    carrera_id = Column(String, ForeignKey("carreras.id", ondelete="RESTRICT"), nullable=False)
    fecha_graduacion = Column(Date, nullable=True)
    periodo_graduacion = Column(String, nullable=True)
    sede_itp = Column(String, nullable=True)
    fuente_registro = Column(String, nullable=True)  # excel_seed | registro_manual | autoregistro
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("egresado_id", "carrera_id", name="uq_egresado_carrera"),
        Index("ix_egc_egresado", "egresado_id"),
        Index("ix_egc_carrera", "carrera_id"),
    )


class EgresadoDatoExtraTable(Base):
    __tablename__ = "egresados_datos_extra"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String, ForeignKey("egresados.id", ondelete="CASCADE"), nullable=False)
    campo_nombre = Column(String, nullable=False, index=True)  # snake_case (CampoDinamico.nombre)
    valor = Column(JSON, nullable=True)  # Any
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("egresado_id", "campo_nombre", name="uq_egresado_campo"),
    )


class EgresadoGuardadoTable(Base):
    """Convocatorias guardadas por un egresado (bookmarks)."""
    __tablename__ = "egresados_guardados"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String, ForeignKey("egresados.id", ondelete="CASCADE"), nullable=False, index=True)
    convocatoria_id = Column(String, ForeignKey("convocatorias.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("egresado_id", "convocatoria_id", name="uq_guardado_egresado_convocatoria"),
    )


# ── Empresa ──
class EmpresaTable(Base):
    __tablename__ = "empresas"
    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    razon_social = Column(String(150), nullable=False)
    nit = Column(String, nullable=True, index=True)
    sector = Column(String(100), nullable=True)
    descripcion = Column(Text, nullable=True)
    ciudad = Column(String, nullable=True)
    departamento = Column(String, nullable=True)
    telefono = Column(String, nullable=True)
    email_contacto = Column(String, nullable=True)
    nombre_contacto = Column(String, nullable=True)
    cargo_contacto = Column(String, nullable=True)
    sitio_web = Column(String, nullable=True)
    logo = Column(String, nullable=True)
    estado = Column(String, nullable=False, index=True)  # EstadoEmpresa
    motivo_rechazo = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    deleted_at = Column(DateTime(timezone=True), nullable=True)


class EmpresaDatoExtraTable(Base):
    __tablename__ = "empresas_datos_extra"
    id = Column(String, primary_key=True, default=gen_uuid)
    empresa_id = Column(String, ForeignKey("empresas.id", ondelete="CASCADE"), nullable=False)
    campo_nombre = Column(String, nullable=False)
    valor = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("empresa_id", "campo_nombre", name="uq_empresa_campo"),
    )


# ── Categoría / Carrera – catálogo ──
class CategoriaTable(Base):
    __tablename__ = "categorias"
    id = Column(String, primary_key=True, default=gen_uuid)
    nombre = Column(String, nullable=False)
    slug = Column(String, unique=True, nullable=False, index=True)
    descripcion = Column(Text, nullable=True)
    color = Column(String, default="#3B82F6")
    icono = Column(String, nullable=True)
    carreras_ids = Column(JSON, default=list)  # legacy jsonb, Fase 4 normalizado via tabla link opcional
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class CampoDinamicoTable(Base):
    """Definición de campos dinámicos de formularios (registro, convocatorias, encuestas)."""
    __tablename__ = "campos_dinamicos"
    id = Column(String, primary_key=True, default=gen_uuid)
    nombre = Column(String(100), nullable=False, index=True)
    etiqueta = Column(String(300), nullable=False)
    tipo = Column(String(30), nullable=False)  # TEXT, TEXTAREA, SELECT, DATE, NUMBER, EMAIL, TEL, FILE, CHECKBOX, RADIO
    descripcion = Column(Text, nullable=True)
    placeholder = Column(String(300), nullable=True)
    obligatorio = Column(Boolean, default=False)
    seccion = Column(String(200), nullable=True)
    paso = Column(Integer, default=1)
    opciones = Column(JSON, default=list)
    orden = Column(Integer, default=0)
    ancho = Column(String(20), nullable=True)
    tipo_formulario = Column(String(30), nullable=False, index=True)  # graduate | company | convocatoria | employer_survey | graduate_survey
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("nombre", "tipo_formulario", name="uq_campo_nombre_formulario"),
        Index("ix_campos_tipo_form_orden", "tipo_formulario", "paso", "orden"),
    )


# ── Bolsa (Convocatoria, Postulacion, Contrato) ──
class ConvocatoriaTable(Base):
    __tablename__ = "convocatorias"
    id = Column(String, primary_key=True, default=gen_uuid)
    empresa_id = Column(String, ForeignKey("empresas.id", ondelete="CASCADE"), nullable=False, index=True)
    titulo = Column(String(150), nullable=False)
    descripcion = Column(Text, nullable=False)
    requisitos = Column(Text, default="")
    funciones = Column(Text, default="")
    salario_min = Column(Float, nullable=True)
    salario_max = Column(Float, nullable=True)
    salario_visible = Column(Boolean, default=True)
    modalidad = Column(String, nullable=False)
    tipo_contrato = Column(String, nullable=False)
    ubicacion = Column(String(150), nullable=False)
    vacantes = Column(Integer, default=1)
    categorias_ids = Column(JSON, default=list)
    categorias_nombres = Column(JSON, default=list)  # desnormalizado Fase 4
    estado = Column(String, nullable=False, index=True)
    motivo_rechazo = Column(Text, nullable=True)
    fecha_cierre = Column(DateTime(timezone=True), nullable=True)
    fecha_publicacion = Column(DateTime(timezone=True), nullable=True)
    nivel_riesgo_global = Column(String, nullable=True)
    requiere_revision_manual = Column(Boolean, default=False)
    analisis_resultado = Column(JSON, nullable=True)
    campos_requeridos = Column(JSON, default=list)  # nombres CampoDinamico
    total_postulaciones = Column(Integer, default=0)
    flyer_url = Column(String, nullable=True)
    observaciones_admin = Column(Text, nullable=True)
    vistas = Column(Integer, default=0)
    seleccion_activa = Column(Boolean, default=True)
    justificacion_cancelacion = Column(Text, nullable=True)
    fecha_cancelacion = Column(DateTime(timezone=True), nullable=True)
    fecha_cierre_real = Column(DateTime(timezone=True), nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_convocatorias_estado_is_deleted", "estado", "is_deleted"),
        Index("ix_convocatorias_empresa", "empresa_id"),
    )


class PostulacionTable(Base):
    __tablename__ = "postulaciones"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String, ForeignKey("egresados.id", ondelete="CASCADE"), nullable=False, index=True)
    convocatoria_id = Column(String, ForeignKey("convocatorias.id", ondelete="CASCADE"), nullable=False, index=True)
    empresa_id = Column(String, ForeignKey("empresas.id", ondelete="CASCADE"), nullable=False, index=True)
    estado = Column(String, nullable=False)  # EstadoPostulacion
    cv_url = Column(String, nullable=True)
    cv_nombre = Column(String, nullable=True)
    cv_size_mb = Column(Float, nullable=True)
    documentos = Column(JSON, default=list)  # [ {nombre, ruta, campo_requerido} ]
    matchmaking_score = Column(Float, nullable=True)
    estado_detalle = Column(String, nullable=True)
    mensaje_empresa = Column(Text, nullable=True)
    motivo_rechazo = Column(Text, nullable=True)
    ai_match_score = Column(Float, nullable=True)
    ai_match_analysis = Column(JSON, nullable=True)
    cv_analisis = Column(JSON, nullable=True)
    cv_explicitly_uploaded = Column(Boolean, default=False)
    cv_visto = Column(Boolean, default=False)
    cv_visto_at = Column(DateTime(timezone=True), nullable=True)
    ranking_estrellas = Column(Integer, nullable=True)
    cancelada_por_egresado = Column(Boolean, default=False)
    motivo_cancelacion = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("egresado_id", "convocatoria_id", name="uq_postulacion_egresado_convocatoria"),
        Index("ix_post_egresado", "egresado_id"),
        Index("ix_post_convocatoria", "convocatoria_id"),
    )


class ContratoTable(Base):
    __tablename__ = "contratos"
    id = Column(String, primary_key=True, default=gen_uuid)
    codigo_unico = Column(String, unique=True, nullable=False, index=True)  # CTR-YYYY-NNNNN
    postulacion_id = Column(String, ForeignKey("postulaciones.id", ondelete="SET NULL"), nullable=True)
    egresado_id = Column(String, ForeignKey("egresados.id", ondelete="CASCADE"), nullable=False, index=True)
    empresa_id = Column(String, ForeignKey("empresas.id", ondelete="CASCADE"), nullable=False, index=True)
    convocatoria_id = Column(String, ForeignKey("convocatorias.id", ondelete="SET NULL"), nullable=True)
    estado = Column(String, nullable=False, index=True)
    tipo_contrato = Column(String, nullable=True)
    cargo = Column(String, nullable=True)
    modalidad_contrato = Column(String, nullable=True)
    salario = Column(Float, nullable=True)
    rango_salarial = Column(String, nullable=True)
    nivel_cargo = Column(String, nullable=True)
    egresado_nombre = Column(String, nullable=True)
    empresa_razon_social = Column(String, nullable=True)
    convocatoria_titulo = Column(String, nullable=True)
    mensaje_egresado = Column(Text, nullable=True)
    fecha_finalizacion = Column(DateTime(timezone=True), nullable=True)
    finalizado_por = Column(String, nullable=True)
    fecha_oferta = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    fecha_limite_respuesta = Column(DateTime(timezone=True), nullable=True)
    fecha_respuesta_egresado = Column(DateTime(timezone=True), nullable=True)
    motivo_rechazo_egresado = Column(Text, nullable=True)
    fecha_inicio = Column(DateTime(timezone=True), nullable=True)
    fecha_fin = Column(DateTime(timezone=True), nullable=True)
    evaluacion = Column(JSON, nullable=True)  # {calificacion 1-5, comentario}
    motivo_finalizacion = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class ContratoSequenceTable(Base):
    """Secuencia anual para CTR-YYYY-NNNNN con reutilización si rechazado_egresado."""
    __tablename__ = "contrato_sequences"
    year = Column(Integer, primary_key=True)
    last_number = Column(Integer, nullable=False, default=0)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


# ── Solicitudes ──
class SolicitudRegistroTable(Base):
    __tablename__ = "solicitudes_registro"
    id = Column(String, primary_key=True, default=gen_uuid)
    tipo_documento = Column(String, nullable=False)
    numero_documento = Column(String, nullable=False)
    nombre = Column(String, nullable=False)
    apellido = Column(String, nullable=False)
    email = Column(String, nullable=False, index=True)
    celular = Column(String, nullable=True)
    datos_adicionales = Column(JSON, default=dict)
    estado = Column(String, nullable=False, default="pendiente", index=True)
    motivo_rechazo = Column(Text, nullable=True)
    revisado_por = Column(String, nullable=True)
    revisado_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("tipo_documento", "numero_documento", name="uq_solicitud_doc"),
    )


# ── Contenido CMS (Fase 6 políglota: SSOT Postgres, S2 consume por HTTP) ──
class VideoTable(Base):
    __tablename__ = "videos_informativos"
    id = Column(String, primary_key=True, default=gen_uuid)
    titulo = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)
    youtube_url = Column(String(500), nullable=False)
    orden = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_videos_is_active_orden", "is_active", "orden"),
    )


class CarouselTable(Base):
    """Fase 6A: metadata del carrusel (binarios en Cloudinary, SSOT S2)."""
    __tablename__ = "carousel_items"
    id = Column(String, primary_key=True, default=gen_uuid)
    titulo = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)
    imagen_url = Column(String(500), nullable=False)
    enlace = Column(String(500), nullable=True)
    texto_boton = Column(String(100), default="Más información")
    cloudinary_public_id = Column(String(300), nullable=True)
    orden = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_carousel_is_active_orden", "is_active", "orden"),
    )


class PasoConfigTable(Base):
    """Fase 6A: pasos de formularios graduate/company."""
    __tablename__ = "pasos_config"
    id = Column(String, primary_key=True, default=gen_uuid)
    paso = Column(Integer, nullable=False)
    tipo_formulario = Column(String(30), nullable=False, index=True)
    titulo = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)
    icono = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_pasos_tipo_paso", "tipo_formulario", "paso"),
    )


class SeccionConfigTable(Base):
    """Fase 6A: secciones que agrupan campos dinámicos."""
    __tablename__ = "secciones_config"
    id = Column(String, primary_key=True, default=gen_uuid)
    tipo_formulario = Column(String(30), nullable=False, index=True)
    titulo = Column(String(200), nullable=False)
    paso = Column(Integer, nullable=False)
    orden = Column(Integer, default=0)
    descripcion = Column(Text, nullable=True)
    icono = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_secciones_tipo_paso_orden", "tipo_formulario", "paso", "orden"),
    )


class ConfiguracionGlobalTable(Base):
    """Fase 6A: singleton de configuración (una sola fila)."""
    __tablename__ = "configuracion_global"
    id = Column(String, primary_key=True, default=gen_uuid)
    encuesta_egresados_activa = Column(Boolean, default=True)
    encuesta_empleadores_activa = Column(Boolean, default=True)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    updated_by = Column(String(200), nullable=True)


class PerfilPublicoConfigTable(Base):
    """Fase 6A: visibilidad/orden del perfil público por egresado.
    Sin FK dura (ETL Mongo usa ids string legacy)."""
    __tablename__ = "perfiles_publicos_config"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, index=True)
    campo_id = Column(String(100), nullable=False, index=True)
    visible = Column(Boolean, default=True)
    orden = Column(Integer, default=0)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint("egresado_id", "campo_id", name="uq_perfil_egresado_campo"),
        Index("ix_perfil_egresado_orden", "egresado_id", "orden"),
    )


# ── Encuestas CNA (Fase 6B políglota: SSOT Postgres, habilita dashboard real S3) ──
class EncuestaDefinicionTable(Base):
    __tablename__ = "encuestas_definiciones"
    id = Column(String, primary_key=True, default=gen_uuid)
    nombre = Column(String(200), nullable=False)
    rol_destino = Column(String(30), nullable=False, index=True)  # egresado | empresa
    descripcion = Column(Text, nullable=True)
    pasos = Column(JSON, default=list)
    campos = Column(JSON, default=list)
    secciones = Column(JSON, default=list)
    activa = Column(Boolean, default=True, index=True)
    version = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_encdef_rol_activa", "rol_destino", "activa"),
    )


class EncuestaRespuestaHistoricoTable(Base):
    __tablename__ = "encuestas_respuestas_historico"
    id = Column(String, primary_key=True, default=gen_uuid)
    encuesta_id = Column(String(100), nullable=False, index=True)
    egresado_ref = Column(String(100), nullable=True, index=True)
    respuesta_anonima = Column(JSON, default=dict)
    metadata_json = Column("metadata", JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_enchist_encuesta_created", "encuesta_id", "created_at"),
    )


class EncuestaEstadoEgresadoTable(Base):
    __tablename__ = "encuestas_estado_egresado"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, unique=True, index=True)
    estados = Column(JSON, default=dict)  # {encuesta_id: bool}
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class EncuestaPertinenciaTable(Base):
    __tablename__ = "encuestas_pertinencia"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, index=True)  # DBRef Mongo -> oid string
    satisfaccion_general = Column(Integer, nullable=True)
    nivel_pertinencia = Column(Integer, nullable=True)
    competencias_mas_utilizadas = Column(JSON, default=list)
    competencias_faltantes = Column(JSON, default=list)
    sugerencias_mejora = Column(Text, nullable=True)
    interes_participacion_docente = Column(Boolean, default=False)
    interes_mentor = Column(Boolean, default=False)
    interes_investigador = Column(Boolean, default=False)
    campos_dinamicos = Column(JSON, default=dict)
    fecha_respuesta = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)


class EncuestaEmpleadorTable(Base):
    __tablename__ = "encuestas_empleadores"
    id = Column(String, primary_key=True, default=gen_uuid)
    empresa_id = Column(String(100), nullable=False, index=True)
    egresado_id = Column(String(100), nullable=False, index=True)
    contrato_id = Column(String(100), nullable=True)
    desempeno_tecnico = Column(Integer, nullable=True)
    competencias_blandas = Column(Integer, nullable=True)
    etica_y_valores = Column(Integer, nullable=True)
    capacidad_aprendizaje = Column(Integer, nullable=True)
    satisfaccion_con_el_egresado = Column(Integer, nullable=True)
    volveria_a_contratar = Column(Boolean, default=True)
    campos_dinamicos = Column(JSON, default=dict)
    fecha_respuesta = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)

    __table_args__ = (
        Index("ix_encemp_empresa_fecha", "empresa_id", "fecha_respuesta"),
    )


# ── Auditoría y comunicaciones (Fase 6C políglota: SSOT Postgres) ──
class AuditLogTable(Base):
    __tablename__ = "audit_logs"
    id = Column(String, primary_key=True, default=gen_uuid)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
    action = Column(String(50), nullable=False, index=True)
    user_id = Column(String(100), nullable=True)
    user_email = Column(String(200), nullable=True)
    ip_address = Column(String(60), nullable=True)
    target_collection = Column(String(100), nullable=True)
    target_id = Column(String(100), nullable=True)
    details = Column(JSON, default=dict)
    prev_hash = Column(String(128), nullable=True)
    hash = Column(String(128), nullable=True)

    __table_args__ = (
        Index("ix_audit_target", "target_collection", "target_id"),
        Index("ix_audit_timestamp_desc", "timestamp"),
    )


class ContactLogTable(Base):
    __tablename__ = "contact_logs"
    id = Column(String, primary_key=True, default=gen_uuid)
    postulacion_id = Column(String(100), nullable=True, index=True)
    convocatoria_id = Column(String(100), nullable=True)
    empresa_id = Column(String(100), nullable=True, index=True)
    egresado_id = Column(String(100), nullable=True, index=True)
    canal = Column(String(20), nullable=False)
    dato_contacto = Column(String(300), nullable=False)
    iniciado_en = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    ip_origen = Column(String(60), nullable=True)
    user_agent = Column(String(500), nullable=True)


class ConvocatoriaAuditTable(Base):
    __tablename__ = "convocatoria_audits"
    id = Column(String, primary_key=True, default=gen_uuid)
    convocatoria_id = Column(String(100), nullable=False, index=True)
    usuario_id = Column(String(100), nullable=True)
    usuario_email = Column(String(200), nullable=True)
    accion = Column(String(50), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    detalles = Column(JSON, default=dict)
    campos_anteriores = Column(JSON, nullable=True)
    campos_nuevos = Column(JSON, nullable=True)
    nivel_riesgo = Column(String(30), nullable=True)
    senales_detectadas = Column(JSON, default=list)
    motivo = Column(Text, nullable=True)
    observaciones = Column(Text, nullable=True)
    ip_address = Column(String(60), nullable=True)


class CampoDinamicoAuditTable(Base):
    __tablename__ = "campo_dinamico_audits"
    id = Column(String, primary_key=True, default=gen_uuid)
    tipo_elemento = Column(String(30), nullable=False, index=True)
    elemento_id = Column(String(100), nullable=True, index=True)
    elemento_nombre = Column(String(200), nullable=True)
    elemento_etiqueta = Column(String(300), nullable=True)
    accion = Column(String(30), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    usuario_id = Column(String(100), nullable=True)
    usuario_email = Column(String(200), nullable=True)
    cambios = Column(JSON, nullable=True)
    valores_anteriores = Column(JSON, nullable=True)
    valores_nuevos = Column(JSON, nullable=True)
    ip_address = Column(String(60), nullable=True)


class NotificacionTable(Base):
    """Fase 6C: notificaciones in-app (sin modelo legacy; diseño nuevo)."""
    __tablename__ = "notificaciones"
    id = Column(String, primary_key=True, default=gen_uuid)
    tipo = Column(String(50), nullable=False, default="info")
    titulo = Column(String(200), nullable=False)
    mensaje = Column(Text, nullable=False)
    destinatario_email = Column(String(200), nullable=True, index=True)
    destinatario_rol = Column(String(30), nullable=True, index=True)
    leida = Column(Boolean, default=False, index=True)
    metadata_json = Column("metadata", JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class QuejaTable(Base):
    """Fase 6C: quejas/sugerencias (sin modelo legacy; diseño nuevo)."""
    __tablename__ = "quejas"
    id = Column(String, primary_key=True, default=gen_uuid)
    nombre = Column(String(200), nullable=False)
    email = Column(String(200), nullable=False, index=True)
    asunto = Column(String(200), nullable=False)
    mensaje = Column(Text, nullable=False)
    estado = Column(String(30), nullable=False, default="pendiente", index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    atendida_at = Column(DateTime(timezone=True), nullable=True)
    atendida_por = Column(String(200), nullable=True)


# ── Trayectoria CNA (Fase 6D políglota: SSOT Postgres, FK lógica string) ──
class ExperienciaLaboralTable(Base):
    __tablename__ = "experiencias_laborales"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, index=True)
    empresa = Column(String(200), nullable=False)
    cargo = Column(String(200), nullable=False)
    funciones = Column(Text, nullable=True)
    tipo_vinculacion = Column(String(50), nullable=False)
    tipo_contrato = Column(String(50), nullable=True)
    nivel_cargo = Column(String(50), nullable=False)
    relacion_estudios = Column(Boolean, default=True)
    sector = Column(String(100), nullable=True)
    salario = Column(Float, nullable=True)
    rango_salarial = Column(String(50), nullable=True)
    fecha_inicio = Column(DateTime(timezone=True), nullable=False)
    fecha_fin = Column(DateTime(timezone=True), nullable=True)
    es_primer_empleo = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_exp_egresado_inicio", "egresado_id", "fecha_inicio"),
    )


class LogroProfesionalTable(Base):
    __tablename__ = "logros_profesionales"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, index=True)
    tipo = Column(String(50), nullable=False)
    titulo = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)
    institucion = Column(String(200), nullable=True)
    fecha = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class ParticipacionInstitucionalTable(Base):
    __tablename__ = "participacion_institucional"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, index=True)
    tipo = Column(String(50), nullable=False)
    descripcion = Column(Text, nullable=False)
    programa_relacionado = Column(String(200), nullable=True)
    fecha_inicio = Column(DateTime(timezone=True), nullable=False)
    fecha_fin = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class EmprendimientoTable(Base):
    __tablename__ = "emprendimientos"
    id = Column(String, primary_key=True, default=gen_uuid)
    egresado_id = Column(String(100), nullable=False, index=True)
    nombre_empresa = Column(String(200), nullable=False)
    nit = Column(String(50), nullable=True)
    sector = Column(String(100), nullable=True)
    descripcion = Column(Text, nullable=True)
    empleados_generados = Column(Integer, nullable=True)
    fecha_creacion = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


# ── Outbox (CDC) ──
class OutboxTable(Base):
    __tablename__ = "s1_core_outbox"
    id = Column(String, primary_key=True, default=gen_uuid)
    event_type = Column(String, nullable=False, index=True)
    aggregate_type = Column(String, nullable=False)
    aggregate_id = Column(String, nullable=False, index=True)
    payload = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    published = Column(Boolean, default=False, index=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    retry_count = Column(Integer, default=0)
    last_error = Column(Text, nullable=True)
