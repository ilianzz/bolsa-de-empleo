"""Add user fields used by the current authentication model.

Revision ID: 0007_user_auth_fields
Revises: 0006_convocatoria_legacy_fields
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSON

revision = "0007_user_auth_fields"
down_revision = "0006_convocatoria_legacy_fields"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("backup_codes", JSON, server_default=sa.text("'[]'::json"), nullable=False),
    )
    op.add_column("users", sa.Column("reset_password_code", sa.String(), nullable=True))
    op.add_column(
        "users",
        sa.Column("reset_password_expires", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column("users", sa.Column("verification_token", sa.String(), nullable=True))
    op.add_column(
        "users",
        sa.Column("verification_token_expires", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column("users", sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True))


def downgrade():
    op.drop_column("users", "deleted_at")
    op.drop_column("users", "updated_at")
    op.drop_column("users", "verification_token_expires")
    op.drop_column("users", "verification_token")
    op.drop_column("users", "reset_password_expires")
    op.drop_column("users", "reset_password_code")
    op.drop_column("users", "backup_codes")
