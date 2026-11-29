"""Fase 4 – Esquema Postgres completo S1 CORE

Revision ID: 0001_fase4
Revises: 
Create Date: 2026-09-24

Crea: users, carreras, egresados, egresados_carreras, egresados_datos_extra,
     empresas, empresas_datos_extra, categorias, convocatorias, postulaciones,
     contratos, contrato_sequences, solicitudes_registro, s1_core_outbox
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSON

revision = '0001_fase4'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # ── users ──
    op.create_table('users',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('email', sa.String(), nullable=False),
        sa.Column('password_hash', sa.String(), nullable=False),
        sa.Column('rol', sa.String(), nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('is_verified', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('is_deleted', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('must_change_password', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('totp_secret', sa.String(), nullable=True),
        sa.Column('is_2fa_enabled', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_login', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)
    op.create_index('ix_users_rol', 'users', ['rol'])

    # ── carreras ──
    op.create_table('carreras',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('nombre', sa.String(), nullable=False),
        sa.Column('nivel', sa.String(), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
    )
    op.create_index('ix_carreras_nombre', 'carreras', ['nombre'], unique=True)

    # ── egresados ──
    op.create_table('egresados',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('user_id', sa.String(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('nombre', sa.String(), nullable=False),
        sa.Column('apellido', sa.String(), nullable=False),
        sa.Column('tipo_documento', sa.String(), nullable=False),
        sa.Column('numero_documento', sa.String(), nullable=False),
        sa.Column('email', sa.String(), nullable=False),
        sa.Column('celular', sa.String(), nullable=True),
        sa.Column('foto_perfil', sa.String(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('is_deleted', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('encuesta_completada', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_egresados_user_id', 'egresados', ['user_id'])
    op.create_index('ix_egresados_numero', 'egresados', ['numero_documento'])
    op.create_index('ix_egresados_email', 'egresados', ['email'])
    op.create_unique_constraint('uq_egresado_documento', 'egresados', ['tipo_documento', 'numero_documento'])

    # ── egresados_carreras ──
    op.create_table('egresados_carreras',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(), sa.ForeignKey('egresados.id', ondelete='CASCADE'), nullable=False),
        sa.Column('carrera_id', sa.String(), sa.ForeignKey('carreras.id', ondelete='RESTRICT'), nullable=False),
        sa.Column('fecha_graduacion', sa.Date(), nullable=True),
        sa.Column('periodo_graduacion', sa.String(), nullable=True),
        sa.Column('sede_itp', sa.String(), nullable=True),
        sa.Column('fuente_registro', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_unique_constraint('uq_egresado_carrera', 'egresados_carreras', ['egresado_id', 'carrera_id'])
    op.create_index('ix_egc_egresado', 'egresados_carreras', ['egresado_id'])
    op.create_index('ix_egc_carrera', 'egresados_carreras', ['carrera_id'])

    # ── egresados_datos_extra ──
    op.create_table('egresados_datos_extra',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(), sa.ForeignKey('egresados.id', ondelete='CASCADE'), nullable=False),
        sa.Column('campo_nombre', sa.String(), nullable=False),
        sa.Column('valor', JSON, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_unique_constraint('uq_egresado_campo', 'egresados_datos_extra', ['egresado_id', 'campo_nombre'])
    op.create_index('ix_ede_campo_valor', 'egresados_datos_extra', ['campo_nombre'])

    # ── empresas ──
    op.create_table('empresas',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('user_id', sa.String(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('razon_social', sa.String(length=150), nullable=False),
        sa.Column('nit', sa.String(), nullable=True),
        sa.Column('sector', sa.String(length=100), nullable=True),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('ciudad', sa.String(), nullable=True),
        sa.Column('departamento', sa.String(), nullable=True),
        sa.Column('telefono', sa.String(), nullable=True),
        sa.Column('email_contacto', sa.String(), nullable=True),
        sa.Column('estado', sa.String(), nullable=False),
        sa.Column('motivo_rechazo', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('is_deleted', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_empresas_nit', 'empresas', ['nit'])
    op.create_index('ix_empresas_estado', 'empresas', ['estado'])

    # ── empresas_datos_extra ──
    op.create_table('empresas_datos_extra',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('empresa_id', sa.String(), sa.ForeignKey('empresas.id', ondelete='CASCADE'), nullable=False),
        sa.Column('campo_nombre', sa.String(), nullable=False),
        sa.Column('valor', JSON, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_unique_constraint('uq_empresa_campo', 'empresas_datos_extra', ['empresa_id', 'campo_nombre'])

    # ── categorias ──
    op.create_table('categorias',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('nombre', sa.String(), nullable=False),
        sa.Column('slug', sa.String(), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('color', sa.String(), nullable=True),
        sa.Column('icono', sa.String(), nullable=True),
        sa.Column('carreras_ids', JSON, nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_categorias_slug', 'categorias', ['slug'], unique=True)

    # ── convocatorias ──
    op.create_table('convocatorias',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('empresa_id', sa.String(), sa.ForeignKey('empresas.id', ondelete='CASCADE'), nullable=False),
        sa.Column('titulo', sa.String(length=150), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=False),
        sa.Column('requisitos', sa.Text(), server_default=''),
        sa.Column('funciones', sa.Text(), server_default=''),
        sa.Column('salario_min', sa.Float(), nullable=True),
        sa.Column('salario_max', sa.Float(), nullable=True),
        sa.Column('salario_visible', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('modalidad', sa.String(), nullable=False),
        sa.Column('tipo_contrato', sa.String(), nullable=False),
        sa.Column('ubicacion', sa.String(length=150), nullable=False),
        sa.Column('vacantes', sa.Integer(), server_default='1'),
        sa.Column('categorias_ids', JSON, nullable=True),
        sa.Column('categorias_nombres', JSON, nullable=True),
        sa.Column('estado', sa.String(), nullable=False),
        sa.Column('motivo_rechazo', sa.Text(), nullable=True),
        sa.Column('fecha_cierre', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fecha_publicacion', sa.DateTime(timezone=True), nullable=True),
        sa.Column('nivel_riesgo_global', sa.String(), nullable=True),
        sa.Column('requiere_revision_manual', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('analisis_resultado', JSON, nullable=True),
        sa.Column('campos_requeridos', JSON, nullable=True),
        sa.Column('total_postulaciones', sa.Integer(), server_default='0'),
        sa.Column('is_deleted', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_convocatorias_empresa', 'convocatorias', ['empresa_id'])
    op.create_index('ix_convocatorias_estado_is_deleted', 'convocatorias', ['estado', 'is_deleted'])

    # ── postulaciones ──
    op.create_table('postulaciones',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(), sa.ForeignKey('egresados.id', ondelete='CASCADE'), nullable=False),
        sa.Column('convocatoria_id', sa.String(), sa.ForeignKey('convocatorias.id', ondelete='CASCADE'), nullable=False),
        sa.Column('empresa_id', sa.String(), sa.ForeignKey('empresas.id', ondelete='CASCADE'), nullable=False),
        sa.Column('estado', sa.String(), nullable=False),
        sa.Column('cv_url', sa.String(), nullable=True),
        sa.Column('cv_nombre', sa.String(), nullable=True),
        sa.Column('cv_size_mb', sa.Float(), nullable=True),
        sa.Column('documentos', JSON, nullable=True),
        sa.Column('matchmaking_score', sa.Float(), nullable=True),
        sa.Column('estado_detalle', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_unique_constraint('uq_postulacion_egresado_convocatoria', 'postulaciones', ['egresado_id', 'convocatoria_id'])
    op.create_index('ix_post_egresado', 'postulaciones', ['egresado_id'])
    op.create_index('ix_post_convocatoria', 'postulaciones', ['convocatoria_id'])

    # ── contratos ──
    op.create_table('contratos',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('codigo_unico', sa.String(), nullable=False),
        sa.Column('postulacion_id', sa.String(), sa.ForeignKey('postulaciones.id', ondelete='SET NULL'), nullable=True),
        sa.Column('egresado_id', sa.String(), sa.ForeignKey('egresados.id', ondelete='CASCADE'), nullable=False),
        sa.Column('empresa_id', sa.String(), sa.ForeignKey('empresas.id', ondelete='CASCADE'), nullable=False),
        sa.Column('convocatoria_id', sa.String(), sa.ForeignKey('convocatorias.id', ondelete='SET NULL'), nullable=True),
        sa.Column('estado', sa.String(), nullable=False),
        sa.Column('tipo_contrato', sa.String(), nullable=True),
        sa.Column('rango_salarial', sa.String(), nullable=True),
        sa.Column('nivel_cargo', sa.String(), nullable=True),
        sa.Column('fecha_oferta', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fecha_limite_respuesta', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fecha_respuesta_egresado', sa.DateTime(timezone=True), nullable=True),
        sa.Column('motivo_rechazo_egresado', sa.Text(), nullable=True),
        sa.Column('fecha_inicio', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fecha_fin', sa.DateTime(timezone=True), nullable=True),
        sa.Column('evaluacion', JSON, nullable=True),
        sa.Column('motivo_finalizacion', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_contratos_codigo', 'contratos', ['codigo_unico'], unique=True)
    op.create_index('ix_contratos_estado', 'contratos', ['estado'])
    op.create_index('ix_contratos_egresado', 'contratos', ['egresado_id'])
    op.create_index('ix_contratos_empresa', 'contratos', ['empresa_id'])

    # ── contrato_sequences ──
    op.create_table('contrato_sequences',
        sa.Column('year', sa.Integer(), primary_key=True),
        sa.Column('last_number', sa.Integer(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # ── solicitudes_registro ──
    op.create_table('solicitudes_registro',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('tipo_documento', sa.String(), nullable=False),
        sa.Column('numero_documento', sa.String(), nullable=False),
        sa.Column('nombre', sa.String(), nullable=False),
        sa.Column('apellido', sa.String(), nullable=False),
        sa.Column('email', sa.String(), nullable=False),
        sa.Column('celular', sa.String(), nullable=True),
        sa.Column('datos_adicionales', JSON, nullable=True),
        sa.Column('estado', sa.String(), nullable=False),
        sa.Column('motivo_rechazo', sa.Text(), nullable=True),
        sa.Column('revisado_por', sa.String(), nullable=True),
        sa.Column('revisado_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_unique_constraint('uq_solicitud_doc', 'solicitudes_registro', ['tipo_documento', 'numero_documento'])
    op.create_index('ix_solicitudes_email', 'solicitudes_registro', ['email'])

    # ── s1_core_outbox ──
    op.create_table('s1_core_outbox',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('event_type', sa.String(), nullable=False),
        sa.Column('aggregate_type', sa.String(), nullable=False),
        sa.Column('aggregate_id', sa.String(), nullable=False),
        sa.Column('payload', JSON, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('published', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('published_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('retry_count', sa.Integer(), server_default='0'),
        sa.Column('last_error', sa.Text(), nullable=True),
    )
    op.create_index('ix_outbox_event_type', 's1_core_outbox', ['event_type'])
    op.create_index('ix_outbox_aggregate', 's1_core_outbox', ['aggregate_id'])
    op.create_index('ix_outbox_published', 's1_core_outbox', ['published'])


def downgrade():
    op.drop_table('s1_core_outbox')
    op.drop_table('solicitudes_registro')
    op.drop_table('contrato_sequences')
    op.drop_table('contratos')
    op.drop_table('postulaciones')
    op.drop_table('convocatorias')
    op.drop_table('categorias')
    op.drop_table('empresas_datos_extra')
    op.drop_table('empresas')
    op.drop_table('egresados_datos_extra')
    op.drop_table('egresados_carreras')
    op.drop_table('egresados')
    op.drop_table('carreras')
    op.drop_table('users')
