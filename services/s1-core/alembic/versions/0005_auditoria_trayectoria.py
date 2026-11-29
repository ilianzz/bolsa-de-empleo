"""Fase 6C+6D políglota – Auditoría y Trayectoria en S1 Postgres

Revision ID: 0005_auditoria_trayectoria
Revises: 0004_encuestas_cna
Create Date: 2026-10-08

Crea: audit_logs, contact_logs, convocatoria_audits, campo_dinamico_audits,
      notificaciones, quejas, experiencias_laborales, logros_profesionales,
      participacion_institucional, emprendimientos.
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSON

revision = '0005_auditoria_trayectoria'
down_revision = '0004_encuestas_cna'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('audit_logs',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.Column('action', sa.String(50), nullable=False),
        sa.Column('user_id', sa.String(100), nullable=True),
        sa.Column('user_email', sa.String(200), nullable=True),
        sa.Column('ip_address', sa.String(60), nullable=True),
        sa.Column('target_collection', sa.String(100), nullable=True),
        sa.Column('target_id', sa.String(100), nullable=True),
        sa.Column('details', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('prev_hash', sa.String(128), nullable=True),
        sa.Column('hash', sa.String(128), nullable=True),
    )
    op.create_index('ix_audit_target', 'audit_logs', ['target_collection', 'target_id'])

    op.create_table('contact_logs',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('postulacion_id', sa.String(100), nullable=True),
        sa.Column('convocatoria_id', sa.String(100), nullable=True),
        sa.Column('empresa_id', sa.String(100), nullable=True),
        sa.Column('egresado_id', sa.String(100), nullable=True),
        sa.Column('canal', sa.String(20), nullable=False),
        sa.Column('dato_contacto', sa.String(300), nullable=False),
        sa.Column('iniciado_en', sa.DateTime(timezone=True), nullable=True),
        sa.Column('ip_origen', sa.String(60), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
    )

    op.create_table('convocatoria_audits',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('convocatoria_id', sa.String(100), nullable=False),
        sa.Column('usuario_id', sa.String(100), nullable=True),
        sa.Column('usuario_email', sa.String(200), nullable=True),
        sa.Column('accion', sa.String(50), nullable=False),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.Column('detalles', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('campos_anteriores', JSON, nullable=True),
        sa.Column('campos_nuevos', JSON, nullable=True),
        sa.Column('nivel_riesgo', sa.String(30), nullable=True),
        sa.Column('senales_detectadas', JSON, server_default=sa.text("'[]'::json")),
        sa.Column('motivo', sa.Text(), nullable=True),
        sa.Column('observaciones', sa.Text(), nullable=True),
        sa.Column('ip_address', sa.String(60), nullable=True),
    )

    op.create_table('campo_dinamico_audits',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('tipo_elemento', sa.String(30), nullable=False),
        sa.Column('elemento_id', sa.String(100), nullable=True),
        sa.Column('elemento_nombre', sa.String(200), nullable=True),
        sa.Column('elemento_etiqueta', sa.String(300), nullable=True),
        sa.Column('accion', sa.String(30), nullable=False),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.Column('usuario_id', sa.String(100), nullable=True),
        sa.Column('usuario_email', sa.String(200), nullable=True),
        sa.Column('cambios', JSON, nullable=True),
        sa.Column('valores_anteriores', JSON, nullable=True),
        sa.Column('valores_nuevos', JSON, nullable=True),
        sa.Column('ip_address', sa.String(60), nullable=True),
    )

    op.create_table('notificaciones',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('tipo', sa.String(50), nullable=False),
        sa.Column('titulo', sa.String(200), nullable=False),
        sa.Column('mensaje', sa.Text(), nullable=False),
        sa.Column('destinatario_email', sa.String(200), nullable=True),
        sa.Column('destinatario_rol', sa.String(30), nullable=True),
        sa.Column('leida', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('metadata', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table('quejas',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('nombre', sa.String(200), nullable=False),
        sa.Column('email', sa.String(200), nullable=False),
        sa.Column('asunto', sa.String(200), nullable=False),
        sa.Column('mensaje', sa.Text(), nullable=False),
        sa.Column('estado', sa.String(30), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('atendida_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('atendida_por', sa.String(200), nullable=True),
    )

    op.create_table('experiencias_laborales',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('empresa', sa.String(200), nullable=False),
        sa.Column('cargo', sa.String(200), nullable=False),
        sa.Column('funciones', sa.Text(), nullable=True),
        sa.Column('tipo_vinculacion', sa.String(50), nullable=False),
        sa.Column('tipo_contrato', sa.String(50), nullable=True),
        sa.Column('nivel_cargo', sa.String(50), nullable=False),
        sa.Column('relacion_estudios', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('sector', sa.String(100), nullable=True),
        sa.Column('salario', sa.Float(), nullable=True),
        sa.Column('rango_salarial', sa.String(50), nullable=True),
        sa.Column('fecha_inicio', sa.DateTime(timezone=True), nullable=False),
        sa.Column('fecha_fin', sa.DateTime(timezone=True), nullable=True),
        sa.Column('es_primer_empleo', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_exp_egresado_inicio', 'experiencias_laborales', ['egresado_id', 'fecha_inicio'])

    op.create_table('logros_profesionales',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('tipo', sa.String(50), nullable=False),
        sa.Column('titulo', sa.String(200), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('institucion', sa.String(200), nullable=True),
        sa.Column('fecha', sa.DateTime(timezone=True), nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table('participacion_institucional',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('tipo', sa.String(50), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=False),
        sa.Column('programa_relacionado', sa.String(200), nullable=True),
        sa.Column('fecha_inicio', sa.DateTime(timezone=True), nullable=False),
        sa.Column('fecha_fin', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table('emprendimientos',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('nombre_empresa', sa.String(200), nullable=False),
        sa.Column('nit', sa.String(50), nullable=True),
        sa.Column('sector', sa.String(100), nullable=True),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('empleados_generados', sa.Integer(), nullable=True),
        sa.Column('fecha_creacion', sa.DateTime(timezone=True), nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade():
    for t in ['emprendimientos', 'participacion_institucional', 'logros_profesionales',
              'experiencias_laborales', 'quejas', 'notificaciones',
              'campo_dinamico_audits', 'convocatoria_audits', 'contact_logs', 'audit_logs']:
        op.drop_table(t)
