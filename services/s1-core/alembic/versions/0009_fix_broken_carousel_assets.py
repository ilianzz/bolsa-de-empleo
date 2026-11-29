"""Replace broken Cloudinary images used by active carousel entries.

Revision ID: 0009_fix_broken_carousel_assets
Revises: 0008_egresado_legacy_fields
"""
from alembic import op

revision = "0009_fix_broken_carousel_assets"
down_revision = "0008_egresado_legacy_fields"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        UPDATE carousel_items
        SET imagen_url = 'https://res.cloudinary.com/dhflbcmvh/image/upload/v1773519596/carousel/ffvg46bh43nxhxcy1f85.webp',
            cloudinary_public_id = 'carousel/ffvg46bh43nxhxcy1f85',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = '6a08e486af2bc6677485fe5e'
          AND cloudinary_public_id = 'carousel/y3mr9up0lit57nrkuewl'
    """)
    op.execute("""
        UPDATE carousel_items
        SET imagen_url = 'https://res.cloudinary.com/dhflbcmvh/image/upload/v1772049373/carousel/uplp2ge6luwnzpce0rab.jpg',
            cloudinary_public_id = 'carousel/uplp2ge6luwnzpce0rab',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = '6a08e486af2bc6677485fe5c'
          AND cloudinary_public_id = 'carousel/o8txewvlcg5n5hh1x64w'
    """)
    op.execute("""
        UPDATE carousel_items
        SET imagen_url = 'https://res.cloudinary.com/dhflbcmvh/image/upload/v1772049373/carousel/uplp2ge6luwnzpce0rab.jpg',
            cloudinary_public_id = 'carousel/uplp2ge6luwnzpce0rab',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = '6a08e486af2bc6677485fe5d'
          AND cloudinary_public_id = 'carousel/m0wfy6ujwpsn1cozjhrd'
    """)


def downgrade():
    op.execute("""
        UPDATE carousel_items
        SET imagen_url = 'https://res.cloudinary.com/dlger1anw/image/upload/v1790185716/carousel/y3mr9up0lit57nrkuewl.webp',
            cloudinary_public_id = 'carousel/y3mr9up0lit57nrkuewl',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = '6a08e486af2bc6677485fe5e'
          AND cloudinary_public_id = 'carousel/ffvg46bh43nxhxcy1f85'
    """)
    op.execute("""
        UPDATE carousel_items
        SET imagen_url = 'https://res.cloudinary.com/dlger1anw/image/upload/v1790185729/carousel/o8txewvlcg5n5hh1x64w.jpg',
            cloudinary_public_id = 'carousel/o8txewvlcg5n5hh1x64w',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = '6a08e486af2bc6677485fe5c'
          AND cloudinary_public_id = 'carousel/uplp2ge6luwnzpce0rab'
    """)
    op.execute("""
        UPDATE carousel_items
        SET imagen_url = 'https://res.cloudinary.com/dlger1anw/image/upload/v1790185739/carousel/m0wfy6ujwpsn1cozjhrd.jpg',
            cloudinary_public_id = 'carousel/m0wfy6ujwpsn1cozjhrd',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = '6a08e486af2bc6677485fe5d'
          AND cloudinary_public_id = 'carousel/uplp2ge6luwnzpce0rab'
    """)
