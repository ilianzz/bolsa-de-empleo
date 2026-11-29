"""
Cloudinary adapter S1 – subida/eliminación de imágenes (Fase 6: carousel CMS).
Solo metadata vive en Postgres; binarios en Cloudinary.
"""
import io
import logging
import uuid

logger = logging.getLogger(__name__)

_configured = False


def configure():
    global _configured
    if _configured:
        return
    from app.infrastructure.config.settings import get_settings
    settings = get_settings()
    if not settings.CLOUDINARY_CLOUD_NAME:
        raise RuntimeError("Cloudinary sin configurar (CLOUDINARY_CLOUD_NAME vacío)")
    import cloudinary
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )
    _configured = True


def upload_image(content: bytes, filename: str, folder: str = "carousel") -> dict:
    """Sube bytes a Cloudinary. Retorna {url, public_id}."""
    configure()
    import cloudinary.uploader
    name = (filename.rsplit(".", 1)[0] if "." in filename else filename)[:80]
    public_id = f"{uuid.uuid4().hex[:12]}_{name}"
    result = cloudinary.uploader.upload(
        io.BytesIO(content),
        folder=folder,
        public_id=public_id,
        resource_type="image",
        overwrite=False,
    )
    return {"url": result.get("secure_url", ""), "public_id": result.get("public_id", "")}


def delete_image(public_id: str) -> bool:
    """Elimina por public_id (best-effort)."""
    if not public_id:
        return False
    try:
        configure()
        import cloudinary.uploader
        res = cloudinary.uploader.destroy(public_id, resource_type="image")
        return res.get("result") in ("ok", "not found")
    except Exception as e:
        logger.warning(f"Cloudinary delete falló {public_id}: {e}")
        return False
