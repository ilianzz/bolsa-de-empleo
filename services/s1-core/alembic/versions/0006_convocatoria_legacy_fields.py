"""Add convocatoria fields used by the current S1 model.

Revision ID: 0006_convocatoria_legacy_fields
Revises: 0005_auditoria_trayectoria
"""
from alembic import op
import sqlalchemy as sa

revision = "0006_convocatoria_legacy_fields"
down_revision = "0005_auditoria_trayectoria"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("convocatorias", sa.Column("flyer_url", sa.String(), nullable=True))
    op.add_column("convocatorias", sa.Column("observaciones_admin", sa.Text(), nullable=True))
    op.add_column(
        "convocatorias",
        sa.Column("vistas", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "convocatorias",
        sa.Column("seleccion_activa", sa.Boolean(), server_default=sa.true(), nullable=False),
    )
    op.add_column("convocatorias", sa.Column("justificacion_cancelacion", sa.Text(), nullable=True))
    op.add_column(
        "convocatorias",
        sa.Column("fecha_cancelacion", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "convocatorias",
        sa.Column("fecha_cierre_real", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade():
    op.drop_column("convocatorias", "fecha_cierre_real")
    op.drop_column("convocatorias", "fecha_cancelacion")
    op.drop_column("convocatorias", "justificacion_cancelacion")
    op.drop_column("convocatorias", "seleccion_activa")
    op.drop_column("convocatorias", "vistas")
    op.drop_column("convocatorias", "observaciones_admin")
    op.drop_column("convocatorias", "flyer_url")
