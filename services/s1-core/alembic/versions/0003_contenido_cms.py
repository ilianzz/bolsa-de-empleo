"""Fase 6A políglota – Contenido CMS en S1 Postgres

Revision ID: 0003_contenido_cms
Revises: 0002_videos_contenido
Create Date: 2026-10-08

Crea: carousel_items, pasos_config, secciones_config,
      configuracion_global, perfiles_publicos_config.
"""
from alembic import op
import sqlalchemy as sa

revision = '0003_contenido_cms'
down_revision = '0002_videos_contenido'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('carousel_items',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('titulo', sa.String(200), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('imagen_url', sa.String(500), nullable=False),
        sa.Column('enlace', sa.String(500), nullable=True),
        sa.Column('texto_boton', sa.String(100), nullable=True),
        sa.Column('cloudinary_public_id', sa.String(300), nullable=True),
        sa.Column('orden', sa.Integer(), server_default=sa.text('0')),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_carousel_is_active_orden', 'carousel_items', ['is_active', 'orden'])

    op.create_table('pasos_config',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('paso', sa.Integer(), nullable=False),
        sa.Column('tipo_formulario', sa.String(30), nullable=False),
        sa.Column('titulo', sa.String(200), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('icono', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_pasos_tipo_paso', 'pasos_config', ['tipo_formulario', 'paso'])

    op.create_table('secciones_config',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('tipo_formulario', sa.String(30), nullable=False),
        sa.Column('titulo', sa.String(200), nullable=False),
        sa.Column('paso', sa.Integer(), nullable=False),
        sa.Column('orden', sa.Integer(), server_default=sa.text('0')),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('icono', sa.String(100), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_secciones_tipo_paso_orden', 'secciones_config', ['tipo_formulario', 'paso', 'orden'])

    op.create_table('configuracion_global',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('encuesta_egresados_activa', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('encuesta_empleadores_activa', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_by', sa.String(200), nullable=True),
    )

    op.create_table('perfiles_publicos_config',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('egresado_id', sa.String(100), nullable=False),
        sa.Column('campo_id', sa.String(100), nullable=False),
        sa.Column('visible', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('orden', sa.Integer(), server_default=sa.text('0')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_perfil_egresado_orden', 'perfiles_publicos_config', ['egresado_id', 'orden'])
    op.create_unique_constraint(
        'uq_perfil_egresado_campo',
        'perfiles_publicos_config',
        ['egresado_id', 'campo_id'],
    )


def downgrade():
    op.drop_table('perfiles_publicos_config')
    op.drop_table('configuracion_global')
    op.drop_table('secciones_config')
    op.drop_table('pasos_config')
    op.drop_table('carousel_items')
