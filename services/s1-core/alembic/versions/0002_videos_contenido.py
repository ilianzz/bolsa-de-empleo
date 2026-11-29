"""Fase 6 políglota – Tabla contenido CMS en S1 Postgres

Revision ID: 0002_videos_contenido
Revises: 0001_fase4
Create Date: 2026-10-08

Crea: videos_informativos (SSOT Postgres; S2-connect la consume por HTTP,
su colección Mongo queda como mirror/legado).
"""
from alembic import op
import sqlalchemy as sa

revision = '0002_videos_contenido'
down_revision = '0001_fase4'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('videos_informativos',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('titulo', sa.String(200), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('youtube_url', sa.String(500), nullable=False),
        sa.Column('orden', sa.Integer(), server_default=sa.text('0')),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_videos_is_active_orden', 'videos_informativos', ['is_active', 'orden'])


def downgrade():
    op.drop_index('ix_videos_is_active_orden', table_name='videos_informativos')
    op.drop_table('videos_informativos')
