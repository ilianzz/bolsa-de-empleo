"""Add profile fields used by the current egresado model.

Revision ID: 0008_egresado_legacy_fields
Revises: 0007_user_auth_fields
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSON

revision = "0008_egresado_legacy_fields"
down_revision = "0007_user_auth_fields"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("egresados", sa.Column("fecha_nacimiento", sa.Date(), nullable=True))
    op.add_column("egresados", sa.Column("ciudad", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("departamento", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("direccion", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("linkedin", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("resumen_profesional", sa.Text(), nullable=True))
    op.add_column(
        "egresados",
        sa.Column("experiencia_anios", sa.Integer(), server_default="0", nullable=True),
    )
    op.add_column(
        "egresados",
        sa.Column("experiencia_meses", sa.Integer(), server_default="0", nullable=True),
    )
    op.add_column("egresados", sa.Column("nivel_estudio_itp", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("titulo_itp", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("programa_academico", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("fecha_graduacion", sa.Date(), nullable=True))
    op.add_column(
        "egresados",
        sa.Column("habilidades_tags", JSON, server_default=sa.text("'[]'::json"), nullable=True),
    )
    op.add_column(
        "egresados",
        sa.Column("idiomas_registro", JSON, server_default=sa.text("'[]'::json"), nullable=True),
    )
    op.add_column(
        "egresados",
        sa.Column("hoja_vida", JSON, server_default=sa.text("'{}'::json"), nullable=True),
    )
    op.add_column("egresados", sa.Column("cv_documento", JSON, nullable=True))
    op.add_column(
        "egresados",
        sa.Column("empleado_actualmente", sa.Boolean(), server_default=sa.false(), nullable=True),
    )
    op.add_column("egresados", sa.Column("empresa_actual", sa.String(), nullable=True))
    op.add_column("egresados", sa.Column("cargo_actual", sa.String(), nullable=True))
    op.add_column(
        "egresados",
        sa.Column("acepta_tratamiento_datos", sa.Boolean(), server_default=sa.true(), nullable=True),
    )
    op.add_column(
        "egresados",
        sa.Column("acepta_terminos", sa.Boolean(), server_default=sa.true(), nullable=True),
    )
    op.add_column(
        "egresados",
        sa.Column("fecha_aceptacion_legal", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column("egresados", sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("egresados", sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True))


def downgrade():
    op.drop_column("egresados", "deleted_at")
    op.drop_column("egresados", "updated_at")
    op.drop_column("egresados", "fecha_aceptacion_legal")
    op.drop_column("egresados", "acepta_terminos")
    op.drop_column("egresados", "acepta_tratamiento_datos")
    op.drop_column("egresados", "cargo_actual")
    op.drop_column("egresados", "empresa_actual")
    op.drop_column("egresados", "empleado_actualmente")
    op.drop_column("egresados", "cv_documento")
    op.drop_column("egresados", "hoja_vida")
    op.drop_column("egresados", "idiomas_registro")
    op.drop_column("egresados", "habilidades_tags")
    op.drop_column("egresados", "fecha_graduacion")
    op.drop_column("egresados", "programa_academico")
    op.drop_column("egresados", "titulo_itp")
    op.drop_column("egresados", "nivel_estudio_itp")
    op.drop_column("egresados", "experiencia_meses")
    op.drop_column("egresados", "experiencia_anios")
    op.drop_column("egresados", "resumen_profesional")
    op.drop_column("egresados", "linkedin")
    op.drop_column("egresados", "direccion")
    op.drop_column("egresados", "departamento")
    op.drop_column("egresados", "ciudad")
    op.drop_column("egresados", "fecha_nacimiento")
