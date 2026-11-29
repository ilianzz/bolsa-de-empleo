"""
Almacenamiento de archivos S1.

Estrategia:
- Si Cloudinary está configurado, sube ahí (recomendado en producción).
- Fallback local en `services/s1-core/uploads`, servido por FastAPI en /uploads.

Devuelve siempre un dict homogéneo:
  {nombre, ruta, tipo, subido_at, public_id?}
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException, UploadFile

UPLOAD_ROOT = Path(os.getenv("S1_UPLOAD_DIR", str(Path(__file__).resolve().parents[4] / "uploads")))
MAX_FILE_MB = int(os.getenv("S1_MAX_UPLOAD_MB", "10"))
ALLOWED_DOCS = {".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"}
ALLOWED_IMAGES = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"}


def _cloudinary_config():
    from app.infrastructure.config.settings import get_settings
    s = get_settings()
    if s.CLOUDINARY_CLOUD_NAME and s.CLOUDINARY_API_KEY and s.CLOUDINARY_API_SECRET:
        return s
    return None


async def save_upload(file: UploadFile, folder: str = "general", *, image: bool = False,
                      public_id: str | None = None) -> dict:
    if not file or not file.filename:
        raise HTTPException(400, detail="Archivo requerido")
    ext = Path(file.filename).suffix.lower()
    allowed = ALLOWED_IMAGES if image else ALLOWED_DOCS
    if ext not in allowed:
        raise HTTPException(400, detail=f"Extensión {ext or '(sin extensión)'} no permitida")
    content = await file.read()
    if len(content) > MAX_FILE_MB * 1024 * 1024:
        raise HTTPException(413, detail=f"El archivo supera el máximo de {MAX_FILE_MB} MB")
    await file.seek(0)

    settings = _cloudinary_config()
    if settings:
        try:
            import asyncio
            import cloudinary
            import cloudinary.uploader

            cloudinary.config(cloud_name=settings.CLOUDINARY_CLOUD_NAME,
                              api_key=settings.CLOUDINARY_API_KEY,
                              api_secret=settings.CLOUDINARY_API_SECRET,
                              secure=True)
            result = await asyncio.to_thread(
                cloudinary.uploader.upload,
                content,
                folder=f"bolsa_empleo/{folder}",
                public_id=public_id,
                resource_type="image" if image else "auto",
                overwrite=True,
            )
            return {
                "nombre": file.filename,
                "ruta": result.get("secure_url"),
                "url": result.get("secure_url"),
                "tipo": file.content_type or f"application/{ext.lstrip('.')}",
                "subido_at": datetime.now(timezone.utc).isoformat(),
                "public_id": result.get("public_id"),
            }
        except Exception as exc:  # pragma: no cover
            import logging
            logging.getLogger(__name__).warning("Cloudinary upload falló, usando local: %s", exc)

    target_dir = UPLOAD_ROOT / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    target = target_dir / filename
    target.write_bytes(content)
    return {
        "nombre": file.filename,
        "ruta": f"/uploads/{folder}/{filename}",
        "url": f"/uploads/{folder}/{filename}",
        "tipo": file.content_type or f"application/{ext.lstrip('.')}",
        "subido_at": datetime.now(timezone.utc).isoformat(),
    }


def cloudinary_signature(folder: str = "bolsa_empleo/general", public_id: str | None = None) -> dict:
    import time

    settings = _cloudinary_config()
    if not settings:
        raise HTTPException(503, detail="Cloudinary no configurado en S1")
    import cloudinary.utils

    timestamp = int(time.time())
    params: dict = {"timestamp": timestamp, "folder": folder}
    if public_id:
        params["public_id"] = public_id
    signature = cloudinary.utils.api_sign_request(params, settings.CLOUDINARY_API_SECRET)
    return {
        "cloud_name": settings.CLOUDINARY_CLOUD_NAME,
        "api_key": settings.CLOUDINARY_API_KEY,
        "timestamp": timestamp,
        "signature": signature,
        "folder": folder,
        "public_id": public_id,
    }
