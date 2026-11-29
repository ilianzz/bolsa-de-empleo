"""Add model fields missing from the original empresa and contrato tables.

Revision ID: 0010_empresa_contrato_cols
Revises: 0009_fix_broken_carousel_assets
"""
from alembic import op
import sqlalchemy as sa

revision = "0010_empresa_contrato_cols"
down_revision = "0009_fix_broken_carousel_assets"
branch_labels = None
depends_on = None


def upgrade():
    for column in (
        sa.Column("nombre_contacto", sa.String(), nullable=True),
        sa.Column("cargo_contacto", sa.String(), nullable=True),
        sa.Column("sitio_web", sa.String(), nullable=True),
        sa.Column("logo", sa.String(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    ):
        op.add_column("empresas", column)

    for column in (
        sa.Column("cargo", sa.String(), nullable=True),
        sa.Column("modalidad_contrato", sa.String(), nullable=True),
        sa.Column("salario", sa.Float(), nullable=True),
        sa.Column("egresado_nombre", sa.String(), nullable=True),
        sa.Column("empresa_razon_social", sa.String(), nullable=True),
        sa.Column("convocatoria_titulo", sa.String(), nullable=True),
        sa.Column("mensaje_egresado", sa.Text(), nullable=True),
        sa.Column("fecha_finalizacion", sa.DateTime(timezone=True), nullable=True),
        sa.Column("finalizado_por", sa.String(), nullable=True),
    ):
        op.add_column("contratos", column)


def downgrade():
    for column_name in (
        "finalizado_por",
        "fecha_finalizacion",
        "mensaje_egresado",
        "convocatoria_titulo",
        "empresa_razon_social",
        "egresado_nombre",
        "salario",
        "modalidad_contrato",
        "cargo",
    ):
        op.drop_column("contratos", column_name)

    for column_name in (
        "deleted_at",
        "updated_at",
        "logo",
        "sitio_web",
        "cargo_contacto",
        "nombre_contacto",
    ):
        op.drop_column("empresas", column_name)
