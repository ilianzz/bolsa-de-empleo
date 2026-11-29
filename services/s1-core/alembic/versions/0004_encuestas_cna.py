"""Fase 6B políglota – Encuestas CNA en S1 Postgres

Revision ID: 0004_encuestas_cna
Revises: 0003_contenido_cms
Create Date: 2026-10-08

Crea: encuestas_definiciones, encuestas_respuestas_historico,
      encuestas_estado_egresado, encuestas_pertinencia, encuestas_empleadores.
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSON

revision = '0004_encuestas_cna'
down_revision = '0003_contenido_cms'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('encuestas_definiciones',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('nombre', sa.String(200), nullable=False),
        sa.Column('rol_destino', sa.String(30), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('pasos', JSON, server_default=sa.text("'[]'::json")),
        sa.Column('campos', JSON, server_default=sa.text("'[]'::json")),
        sa.Column('secciones', JSON, server_default=sa.text("'[]'::json")),
        sa.Column('activa', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('version', sa.Integer(), server_default=sa.text('1')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_encdef_rol_activa', 'encuestas_definiciones', ['rol_destino', 'activa'])

    op.create_table('encuestas_respuestas_historico',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('encuesta_id', sa.String(100), nullable=False),
        sa.Column('egresado_ref', sa.String(100), nullable=True),
        sa.Column('respuesta_anonima', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('metadata', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_enchist_encuesta_created', 'encuestas_respuestas_historico', ['encuesta_id', 'created_at'])

    op.create_table('encuestas_estado_egresado',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False, unique=True),
        sa.Column('estados', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table('encuestas_pertinencia',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('satisfaccion_general', sa.Integer(), nullable=True),
        sa.Column('nivel_pertinencia', sa.Integer(), nullable=True),
        sa.Column('competencias_mas_utilizadas', JSON, server_default=sa.text("'[]'::json")),
        sa.Column('competencias_faltantes', JSON, server_default=sa.text("'[]'::json")),
        sa.Column('sugerencias_mejora', sa.Text(), nullable=True),
        sa.Column('interes_participacion_docente', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('interes_mentor', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('interes_investigador', sa.Boolean(), server_default=sa.text('false')),
        sa.Column('campos_dinamicos', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('fecha_respuesta', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_encpert_egresado', 'encuestas_pertinencia', ['egresado_id'])

    op.create_table('encuestas_empleadores',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('empresa_id', sa.String(100), nullable=False),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('contrato_id', sa.String(100), nullable=True),
        sa.Column('desempeno_tecnico', sa.Integer(), nullable=True),
        sa.Column('competencias_blandas', sa.Integer(), nullable=True),
        sa.Column('etica_y_valores', sa.Integer(), nullable=True),
        sa.Column('capacidad_aprendizaje', sa.Integer(), nullable=True),
        sa.Column('satisfaccion_con_el_egresado', sa.Integer(), nullable=True),
        sa.Column('volveria_a_contratar', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('campos_dinamicos', JSON, server_default=sa.text("'{}'::json")),
        sa.Column('fecha_respuesta', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_encemp_empresa_fecha', 'encuestas_empleadores', ['empresa_id', 'fecha_respuesta'])


def downgrade():
    op.drop_table('encuestas_empleadores')
    op.drop_table('encuestas_pertinencia')
    op.drop_table('encuestas_estado_egresado')
    op.drop_table('encuestas_respuestas_historico')
    op.drop_table('encuestas_definiciones')
