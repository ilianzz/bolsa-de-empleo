"""
Seed bootstrap Fase 6 – usuarios admin/consultor desde .env.

- Crea los usuarios si no existen (password = .env, hash bcrypt S1).
- Si existen, solo refuerza rol/flags; NO pisa el hash (respeta cambios
  de clave hechos por la app). El reset al valor .env es manual (ver README
  o script) para no revertir claves en cada reinicio.
"""
import logging

logger = logging.getLogger(__name__)


async def ensure_seed_users() -> None:
    from app.infrastructure.config.settings import get_settings
    from app.infrastructure.database.postgres import AsyncSessionLocal
    from app.infrastructure.adapters.persistence.postgres.models import UserTable
    from app.infrastructure.security.security import hash_password
    from sqlalchemy import select

    settings = get_settings()
    seeds = [
        (settings.ADMIN_EMAIL, settings.ADMIN_PASSWORD, "admin"),
        (settings.CONSULTOR_EMAIL, settings.CONSULTOR_PASSWORD, "consultor"),
    ]
    try:
        async with AsyncSessionLocal() as db:
            for email, password, rol in seeds:
                if not email or not password:
                    continue
                email = email.lower()
                row = (await db.execute(
                    select(UserTable).where(UserTable.email == email))).scalars().first()
                if row is None:
                    db.add(UserTable(email=email, password_hash=hash_password(password),
                        rol=rol, is_active=True, is_verified=True,
                        is_deleted=False))
                    logger.info(f"✅ Seed: usuario {rol} {email} creado")
                else:
                    changed = False
                    if row.rol != rol:
                        row.rol = rol
                        changed = True
                    if not row.is_active or row.is_deleted or not row.is_verified:
                        row.is_active, row.is_deleted, row.is_verified = True, False, True
                        changed = True
                    if changed:
                        logger.info(f"✅ Seed: usuario {email} normalizado (rol/flags)")
            await db.commit()
    except Exception as e:
        logger.warning(f"⚠️ Seed usuarios omitido: {e}")
