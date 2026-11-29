"""
Auth router S1 CORE – JWT real con Postgres.

Expone el mismo router bajo dos prefijos (ver main.py):
  - /api/v1/auth/*        (legacy, monolito)
  - /api/v1/core/auth/*   (hexagonal, frontend Fase 2+)

Contrato plano legacy: login/refresh devuelven tokens FLAT, /me devuelve el
perfil FLAT. Se mantienen cookies httpOnly como el monolito.
"""
from __future__ import annotations

import base64
import io
import json
import logging
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.adapters.persistence.postgres.models import (
    CampoDinamicoTable,
    EgresadoDatoExtraTable,
    EgresadoTable,
    EmpresaDatoExtraTable,
    EmpresaTable,
    PasoConfigTable,
    SeccionConfigTable,
    SolicitudRegistroTable,
    UserTable,
)
from app.infrastructure.security.security import (
    create_2fa_temp_token,
    create_access_token,
    create_refresh_token,
    get_token_remaining_ttl,
    hash_password,
    revoke_token,
    verify_password,
    verify_token,
)
from app.infrastructure.http.dependencies import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["auth"])

try:  # opcional
    import pyotp
    import qrcode
except Exception:  # pragma: no cover
    pyotp = None
    qrcode = None

OTP_TTL_MINUTES = 15


# ── helpers ────────────────────────────────────────────────────────────────
def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    from app.infrastructure.config.settings import get_settings
    s = get_settings()
    secure = s.is_production
    response.set_cookie(key="access_token", value=access_token, max_age=60 * s.JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
                        httponly=True, secure=secure, samesite="lax", path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, max_age=86400 * s.JWT_REFRESH_TOKEN_EXPIRE_DAYS,
                        httponly=True, secure=secure, samesite="lax", path="/")


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")


def _rand_password(n: int = 10) -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
    return "".join(secrets.choice(alphabet) for _ in range(n))


def _parse_json(raw: Optional[str], default: Any) -> Any:
    if not raw:
        return default
    try:
        return json.loads(raw)
    except Exception:
        raise HTTPException(status_code=400, detail="Formato JSON inválido en campos dinámicos.")


async def _get_user_row(db: AsyncSession, email: str) -> Optional[UserTable]:
    return (await db.execute(select(UserTable).where(UserTable.email == email.lower().strip()))).scalars().first()


async def _get_egresado_by_user(db: AsyncSession, user_id: str) -> Optional[EgresadoTable]:
    return (await db.execute(select(EgresadoTable).where(EgresadoTable.user_id == user_id))).scalars().first()


async def _upsert_extra(db: AsyncSession, egresado_id: str, valores: dict) -> None:
    for k, v in (valores or {}).items():
        if v is None:
            continue
        key = str(k).strip()
        if not key:
            continue
        row = (await db.execute(select(EgresadoDatoExtraTable).where(
            EgresadoDatoExtraTable.egresado_id == egresado_id,
            EgresadoDatoExtraTable.campo_nombre == key))).scalars().first()
        if row:
            row.valor = v
        else:
            db.add(EgresadoDatoExtraTable(egresado_id=egresado_id, campo_nombre=key, valor=v))


def _egresado_snapshot(row: EgresadoTable, extras: dict[str, Any]) -> dict:
    def iso(value):
        return value.isoformat() if value and hasattr(value, "isoformat") else value

    return {
        "id": row.id,
        "user_id": row.user_id,
        "nombre": row.nombre,
        "apellido": row.apellido,
        "tipo_documento": row.tipo_documento,
        "numero_documento": row.numero_documento,
        "email": row.email,
        "celular": row.celular,
        "foto_perfil": row.foto_perfil,
        "ciudad": row.ciudad,
        "departamento": row.departamento,
        "linkedin": row.linkedin,
        "resumen_profesional": row.resumen_profesional,
        "nivel_estudio_itp": row.nivel_estudio_itp,
        "titulo_itp": row.titulo_itp,
        "programa_academico": row.programa_academico,
        "fecha_graduacion": iso(row.fecha_graduacion),
        "habilidades_tags": row.habilidades_tags or [],
        "idiomas_registro": row.idiomas_registro or [],
        "hoja_vida": row.hoja_vida or {},
        "cv_documento": row.cv_documento,
        "empleado_actualmente": row.empleado_actualmente,
        "empresa_actual": row.empresa_actual,
        "cargo_actual": row.cargo_actual,
        "experiencia_anios": row.experiencia_anios,
        "experiencia_meses": row.experiencia_meses,
        "encuesta_completada": row.encuesta_completada,
        "campos_dinamicos": extras,
        "datos_extra": extras,
    }


async def _extras(db: AsyncSession, egresado_id: str) -> dict[str, Any]:
    rows = (await db.execute(select(EgresadoDatoExtraTable).where(
        EgresadoDatoExtraTable.egresado_id == egresado_id))).scalars().all()
    return {r.campo_nombre: r.valor for r in rows}


async def _send_email(to: str, subject: str, html: str) -> None:
    """Intenta enviar por S2 (best-effort, nunca rompe el flujo de auth)."""
    try:
        import httpx

        base = os.getenv("S2_CONNECT_URL", "http://s2-connect:8001")
        async with httpx.AsyncClient(timeout=5.0) as client:
            await client.post(f"{base}/api/v1/connect/emails/test",
                              json={"to": to, "subject": subject, "html": html})
    except Exception as exc:  # pragma: no cover
        logger.warning("No se pudo enviar correo a %s: %s", to, exc)


# ── modelos request ────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str | None = None


class LogoutRequest(BaseModel):
    refresh_token: str | None = None


class ChangePasswordRequest(BaseModel):
    email: EmailStr | None = None
    current_password: str | None = None
    old_password: str | None = None
    new_password: str
    confirm_password: str | None = None


class ValidatePasswordRequest(BaseModel):
    email: EmailStr | None = None
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: str
    new_password: str
    confirm_password: str | None = None


class VerifyAccountRequest(BaseModel):
    token: str


class TwoFACodeRequest(BaseModel):
    code: str


class TwoFAVerifyRequest(BaseModel):
    temp_token: str
    code: str


class Disable2FARequest(BaseModel):
    code: str | None = None
    password: str | None = None


class SolicitudRegistroRequest(BaseModel):
    tipo_documento: str
    numero_documento: str
    nombre: str
    apellido: str
    email: EmailStr
    celular: str | None = None
    datos_adicionales: dict | None = None


# ── login / sesión ─────────────────────────────────────────────────────────
@router.post("/login")
async def login(req: LoginRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    row = await _get_user_row(db, str(req.email))
    if not row or not verify_password(req.password, row.password_hash):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    if row.is_deleted:
        raise HTTPException(status_code=401, detail="Account has been deleted.")
    if not row.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada. Contacta al administrador.")
    if not row.is_verified:
        raise HTTPException(status_code=403, detail="Cuenta no verificada. Revisa tu correo de activación.")

    if row.is_2fa_enabled and row.totp_secret:
        temp, _ = create_2fa_temp_token(row.id)
        return Response(
            content=json.dumps({"requires_2fa": True, "temp_token": temp,
                                "message": "Se requiere código 2FA"}),
            status_code=202, media_type="application/json",
        )

    access, _ = create_access_token({"sub": row.id, "rol": row.rol, "email": row.email})
    refresh, _ = create_refresh_token({"sub": row.id, "rol": row.rol})
    row.last_login = datetime.now(timezone.utc)
    await db.commit()
    _set_auth_cookies(response, access, refresh)
    payload = {"access_token": access, "refresh_token": refresh, "token_type": "bearer", "rol": row.rol}
    if row.rol in ("admin", "directivo", "consultor", "dev") and not row.is_2fa_enabled:
        payload["warning_2fa_required"] = True
        payload["warning"] = "2FA obligatorio para tu rol: configura en /auth/2fa/setup"
    return payload


@router.post("/refresh")
async def refresh(req: RefreshRequest | None = None, request: Request = None, response: Response = None,
                  db: AsyncSession = Depends(get_db)):
    raw = (req.refresh_token if req else None) or (request.cookies.get("refresh_token") if request else None)
    if not raw:
        raise HTTPException(status_code=401, detail="Refresh token requerido")
    payload = verify_token(raw, token_type="refresh")
    if not payload:
        raise HTTPException(status_code=401, detail="Refresh token inválido")
    old_jti = payload.get("jti")
    if old_jti:
        await revoke_token(old_jti, get_token_remaining_ttl(payload))
    row = await db.get(UserTable, payload.get("sub"))
    if not row or row.is_deleted or not row.is_active:
        raise HTTPException(status_code=401, detail="Usuario no válido")
    access, _ = create_access_token({"sub": row.id, "rol": row.rol, "email": row.email})
    refresh_token, _ = create_refresh_token({"sub": row.id, "rol": row.rol})
    if response is not None:
        _set_auth_cookies(response, access, refresh_token)
    return {"access_token": access, "refresh_token": refresh_token, "token_type": "bearer", "rol": row.rol}


@router.post("/logout")
async def logout(req: LogoutRequest | None = None, request: Request = None, response: Response = None):
    tokens = []
    if request is not None:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            tokens.append(("access", auth[7:].strip()))
        if request.cookies.get("access_token"):
            tokens.append(("access", request.cookies["access_token"]))
        if request.cookies.get("refresh_token"):
            tokens.append(("refresh", request.cookies["refresh_token"]))
    if req and req.refresh_token:
        tokens.append(("refresh", req.refresh_token))
    revoked = 0
    for kind, tok in tokens:
        payload = verify_token(tok, token_type=kind)
        if payload and payload.get("jti"):
            await revoke_token(payload["jti"], get_token_remaining_ttl(payload))
            revoked += 1
    if response is not None:
        _clear_auth_cookies(response)
    return {"success": True, "message": "Sesión cerrada", "revoked": revoked}


@router.get("/me")
async def me(current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    nombre = apellido = foto = None
    perfil_id = None
    if current_user.rol.value == "egresado":
        row = await _get_egresado_by_user(db, current_user.id)
        if row:
            nombre, apellido, foto, perfil_id = row.nombre, row.apellido, row.foto_perfil, row.id
    elif current_user.rol.value == "empresa":
        row = (await db.execute(select(EmpresaTable).where(EmpresaTable.user_id == current_user.id))).scalars().first()
        if row:
            nombre = row.nombre_contacto or row.razon_social
            foto = row.logo
            perfil_id = row.id
    return {
        "id": current_user.id, "email": current_user.email,
        "rol": current_user.rol.value, "is_active": current_user.is_active,
        "is_verified": current_user.is_verified,
        "must_change_password": current_user.must_change_password,
        "is_2fa_enabled": current_user.is_2fa_enabled,
        "nombre": nombre, "apellido": apellido, "foto": foto,
        "perfil_id": perfil_id,
    }


# ── registro ───────────────────────────────────────────────────────────────
@router.post("/register/egresado", status_code=status.HTTP_201_CREATED)
@router.post("/registro/egresado", status_code=status.HTTP_201_CREATED, include_in_schema=False)
async def register_egresado(
    nombre: str = Form(..., min_length=2, max_length=100),
    apellidos: str = Form(..., min_length=2, max_length=100),
    email: str = Form(...),
    tipo_documento: str = Form(...),
    numero_documento: str = Form(...),
    celular: str = Form(default=""),
    experiencia_anios: int = Form(default=0, ge=0),
    experiencia_meses: int = Form(default=0, ge=0),
    resumen_profesional: Optional[str] = Form(default=None),
    idiomas: Optional[str] = Form(default="[]"),
    habilidades_tags: Optional[str] = Form(default="[]"),
    datos_adicionales: Optional[str] = Form(default="{}"),
    acepta_tratamiento_datos: bool = Form(default=True),
    acepta_terminos: bool = Form(default=True),
    cv_documento: Optional[UploadFile] = File(default=None),
    db: AsyncSession = Depends(get_db),
):
    email_clean = email.lower().strip()
    num_doc = numero_documento.strip()
    tipo_doc = tipo_documento.strip().upper()
    if not email_clean or "@" not in email_clean:
        raise HTTPException(400, detail="Correo electrónico inválido")

    existing = await _get_user_row(db, email_clean)
    if existing and existing.is_active:
        raise HTTPException(400, detail="Este correo ya está registrado.")
    if existing and not existing.is_active:
        # Permite reintentar registro si quedó a medias
        await db.delete(existing)
        await db.flush()

    egresado_doc = (await db.execute(select(EgresadoTable).where(
        EgresadoTable.tipo_documento == tipo_doc,
        EgresadoTable.numero_documento == num_doc))).scalars().first()
    if egresado_doc and egresado_doc.user_id:
        raise HTTPException(409, detail="Ya existe una cuenta registrada para este número de documento.")

    idiomas_list = _parse_json(idiomas, [])
    habilidades_list = _parse_json(habilidades_tags, [])
    datos_extra = _parse_json(datos_adicionales, {})
    if isinstance(datos_extra, dict) and isinstance(datos_extra.get("datos_adicionales"), dict):
        datos_extra = datos_extra["datos_adicionales"]

    password_gen = _rand_password(10)
    v_token = secrets.token_urlsafe(32)
    user = UserTable(
        email=email_clean, password_hash=hash_password(password_gen), rol="egresado",
        is_active=False, is_verified=False, must_change_password=True,
        verification_token=v_token,
        verification_token_expires=datetime.now(timezone.utc) + timedelta(hours=24),
    )
    db.add(user)
    await db.flush()

    if egresado_doc:
        egresado = egresado_doc
        egresado.user_id = user.id
        egresado.email = email_clean
        egresado.nombre = nombre.strip()
        egresado.apellido = apellidos.strip()
        egresado.celular = celular.strip() or None
        egresado.acepta_tratamiento_datos = acepta_tratamiento_datos
        egresado.acepta_terminos = acepta_terminos
        egresado.fecha_aceptacion_legal = datetime.now(timezone.utc)
        egresado.experiencia_anios = experiencia_anios + experiencia_meses // 12
        egresado.experiencia_meses = experiencia_meses % 12
        egresado.resumen_profesional = resumen_profesional
    else:
        egresado = EgresadoTable(
            user_id=user.id, nombre=nombre.strip(), apellido=apellidos.strip(),
            tipo_documento=tipo_doc, numero_documento=num_doc,
            email=email_clean, celular=celular.strip() or None,
            acepta_tratamiento_datos=acepta_tratamiento_datos,
            acepta_terminos=acepta_terminos,
            fecha_aceptacion_legal=datetime.now(timezone.utc),
            experiencia_anios=experiencia_anios + experiencia_meses // 12,
            experiencia_meses=experiencia_meses % 12,
            resumen_profesional=resumen_profesional,
        )
        db.add(egresado)
        await db.flush()

    if habilidades_list:
        egresado.habilidades_tags = habilidades_list
    if idiomas_list:
        egresado.idiomas_registro = idiomas_list

    if cv_documento and cv_documento.filename:
        from app.infrastructure.adapters.http.uploads import save_upload
        saved = await save_upload(cv_documento, "cv_egresados")
        egresado.cv_documento = saved
        datos_extra["cv_documento"] = saved

    datos_extra.update({
        "experiencia_anios": experiencia_anios,
        "experiencia_meses": experiencia_meses,
    })
    if resumen_profesional:
        datos_extra["resumen_profesional"] = resumen_profesional
    if habilidades_list:
        datos_extra["habilidades_tags"] = habilidades_list
    if idiomas_list:
        datos_extra["idiomas_registro"] = idiomas_list
    await _upsert_extra(db, egresado.id, datos_extra)
    await db.commit()

    await _send_email(
        email_clean,
        "Activa tu cuenta – Bolsa de Empleo UniPutumayo",
        f"<p>Hola {nombre}, tu cuenta fue creada.</p>"
        f"<p>Contraseña temporal: <b>{password_gen}</b></p>"
        f"<p>Activa tu cuenta en: /verify-account?token={v_token}</p>",
    )

    result: dict[str, Any] = {
        "success": True,
        "message": "¡Registro exitoso! Revisa tu correo para activar tu cuenta.",
        "email": email_clean,
    }
    from app.infrastructure.config.settings import get_settings
    if not get_settings().is_production:
        result.update({"password": password_gen, "verification_token": v_token})
    return result


@router.post("/register/empresa", status_code=status.HTTP_201_CREATED)
@router.post("/registro/empresa", status_code=status.HTTP_201_CREATED, include_in_schema=False)
async def register_empresa(
    email: str = Form(...),
    razon_social: str = Form(...),
    nit: str = Form(...),
    sector: Optional[str] = Form(default=None),
    nombre_contacto: str = Form(...),
    cargo_contacto: Optional[str] = Form(default=None),
    email_contacto: Optional[str] = Form(default=None),
    telefono: Optional[str] = Form(default=None),
    datos_adicionales: Optional[str] = Form(default="{}"),
    db: AsyncSession = Depends(get_db),
):
    email_clean = email.lower().strip()
    nit_clean = nit.strip()
    datos_extra = _parse_json(datos_adicionales, {})

    if await _get_user_row(db, email_clean):
        raise HTTPException(400, detail="Este correo ya está registrado.")
    exists_nit = (await db.execute(select(EmpresaTable).where(EmpresaTable.nit == nit_clean))).scalars().first()
    if exists_nit:
        raise HTTPException(400, detail="Este NIT ya está vinculado a otra empresa.")

    password = _rand_password(10)
    user = UserTable(email=email_clean, password_hash=hash_password(password),
                     rol="empresa", is_active=False, is_verified=True, must_change_password=True)
    db.add(user)
    await db.flush()
    empresa = EmpresaTable(
        user_id=user.id, razon_social=razon_social.strip(), nit=nit_clean, sector=sector,
        nombre_contacto=nombre_contacto, cargo_contacto=cargo_contacto,
        email_contacto=(email_contacto or email_clean).lower(), telefono=telefono,
        estado="pendiente",
    )
    db.add(empresa)
    await db.flush()
    for k, v in (datos_extra or {}).items():
        if v is not None:
            db.add(EmpresaDatoExtraTable(empresa_id=empresa.id, campo_nombre=str(k), valor=v))
    await db.commit()

    result: dict[str, Any] = {"success": True, "message": "Registro exitoso. Tu cuenta está en revisión.",
                              "email": email_clean}
    from app.infrastructure.config.settings import get_settings
    if not get_settings().is_production:
        result["password"] = password
    return result


# ── verificación de cuenta ────────────────────────────────────────────────
@router.post("/verify-account")
@router.get("/verify-account")
async def verify_account(token: str | None = None, db: AsyncSession = Depends(get_db)):
    if not token:
        raise HTTPException(400, detail="Token requerido")
    row = (await db.execute(select(UserTable).where(UserTable.verification_token == token))).scalars().first()
    now = datetime.now(timezone.utc)
    expires = row.verification_token_expires if row else None
    if expires is not None and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if not row or (expires and now > expires):
        raise HTTPException(400, detail="Token de verificación inválido o expirado")
    row.is_verified = True
    row.is_active = True
    row.verification_token = None
    row.verification_token_expires = None
    await db.commit()
    return {"success": True, "message": "¡Cuenta verificada exitosamente!", "email": row.email}


# ── contraseñas ────────────────────────────────────────────────────────────
@router.post("/change-password")
async def change_password(body: ChangePasswordRequest, db: AsyncSession = Depends(get_db)):
    current_password = body.current_password or body.old_password
    if not current_password:
        raise HTTPException(400, detail="La contraseña actual es requerida")
    if body.confirm_password is not None and body.new_password != body.confirm_password:
        raise HTTPException(422, detail="Las contraseñas no coinciden")
    if not body.email:
        raise HTTPException(400, detail="El correo es requerido")
    row = await _get_user_row(db, str(body.email))
    if not row or not verify_password(current_password, row.password_hash):
        raise HTTPException(401, detail="La contraseña actual es incorrecta")
    row.password_hash = hash_password(body.new_password)
    row.must_change_password = False
    await db.commit()
    return {"success": True, "message": "¡Contraseña actualizada correctamente!"}


@router.post("/validate-password")
async def validate_password(body: ValidatePasswordRequest, current_user=Depends(get_current_user),
                            db: AsyncSession = Depends(get_db)):
    row = await _get_user_row(db, str(body.email or current_user.email))
    if not row or not verify_password(body.password, row.password_hash):
        raise HTTPException(401, detail="La contraseña es incorrecta")
    return {"success": True, "message": "Contraseña válida", "valid": True}


@router.post("/forgot-password")
async def forgot_password(body: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    row = await _get_user_row(db, str(body.email))
    if row and row.is_active and not row.is_deleted:
        code = f"{secrets.randbelow(1_000_000):06d}"
        row.reset_password_code = code
        row.reset_password_expires = datetime.now(timezone.utc) + timedelta(minutes=15)
        await db.commit()
        nombre = row.email
        if row.rol == "egresado":
            perfil = await _get_egresado_by_user(db, row.id)
            if perfil:
                nombre = f"{perfil.nombre} {perfil.apellido}"
        elif row.rol == "empresa":
            perfil = (await db.execute(select(EmpresaTable).where(EmpresaTable.user_id == row.id))).scalars().first()
            if perfil:
                nombre = perfil.razon_social
        await _send_email(str(body.email), "Código de recuperación – Bolsa de Empleo",
                          f"<p>Hola {nombre}, tu código es <b>{code}</b>. Vence en 15 minutos.</p>")
        logger.info("Reset password solicitado para %s", body.email)
    return {"success": True,
            "message": "Si tu correo está registrado, recibirás un código en los próximos minutos."}


@router.post("/reset-password")
async def reset_password(body: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    if body.confirm_password is not None and body.new_password != body.confirm_password:
        raise HTTPException(422, detail="Las contraseñas no coinciden")
    row = await _get_user_row(db, str(body.email))
    expires = row.reset_password_expires if row else None
    if expires is not None and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if (not row or not row.reset_password_code or row.reset_password_code.strip() != body.code.strip()
            or not expires or datetime.now(timezone.utc) > expires):
        raise HTTPException(400, detail="Código inválido o expirado.")
    row.password_hash = hash_password(body.new_password)
    row.reset_password_code = None
    row.reset_password_expires = None
    row.must_change_password = False
    await db.commit()
    return {"success": True, "message": "¡Contraseña restablecida correctamente!"}


# ── 2FA TOTP ──────────────────────────────────────────────────────────────
@router.post("/2fa/setup")
async def setup_2fa(current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    row = await db.get(UserTable, current_user.id)
    if row.is_2fa_enabled:
        raise HTTPException(400, detail="2FA ya está activado")
    if pyotp is None:
        raise HTTPException(500, detail="pyotp no instalado")
    secret = pyotp.random_base32()
    row.totp_secret = secret
    await db.commit()
    from app.infrastructure.config.settings import get_settings
    issuer = get_settings().APP_NAME.replace(" ", "")
    otpauth_url = pyotp.TOTP(secret).provisioning_uri(name=row.email, issuer_name=issuer)
    qr_b64 = None
    if qrcode is not None:
        try:
            img = qrcode.make(otpauth_url)
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            qr_b64 = base64.b64encode(buf.getvalue()).decode()
        except Exception as exc:  # pragma: no cover
            logger.warning("QR generation failed: %s", exc)
    return {"secret": secret, "otpauth_url": otpauth_url, "qr_base64": qr_b64}


@router.post("/2fa/enable")
async def enable_2fa(body: TwoFACodeRequest, current_user=Depends(get_current_user),
                     db: AsyncSession = Depends(get_db)):
    row = await db.get(UserTable, current_user.id)
    if row.is_2fa_enabled:
        raise HTTPException(400, detail="2FA ya está activado")
    if not row.totp_secret or pyotp is None:
        raise HTTPException(400, detail="Ejecuta /2fa/setup primero")
    if not pyotp.TOTP(row.totp_secret).verify(body.code, valid_window=1):
        raise HTTPException(401, detail="Código inválido o expirado")
    codes = [secrets.token_hex(4).upper() for _ in range(10)]
    row.backup_codes = [hash_password(c) for c in codes]
    row.is_2fa_enabled = True
    await db.commit()
    return {"success": True, "message": "2FA activado correctamente", "backup_codes": codes,
            "warning": "Guarda los backup codes en lugar seguro."}


@router.post("/2fa/disable")
async def disable_2fa(body: Disable2FARequest, current_user=Depends(get_current_user),
                      db: AsyncSession = Depends(get_db)):
    row = await db.get(UserTable, current_user.id)
    if not row.is_2fa_enabled:
        raise HTTPException(400, detail="2FA no está activado")
    verified = False
    if body.code and row.totp_secret and pyotp is not None:
        verified = pyotp.TOTP(row.totp_secret).verify(body.code, valid_window=1)
    if not verified and body.password and verify_password(body.password, row.password_hash):
        verified = True
    if not verified and body.code and row.backup_codes:
        verified = any(verify_password(body.code, h) for h in row.backup_codes)
    if not verified:
        raise HTTPException(401, detail="Código o contraseña inválida")
    row.is_2fa_enabled = False
    row.totp_secret = None
    row.backup_codes = []
    await db.commit()
    return {"success": True, "message": "2FA desactivado"}


@router.post("/2fa/verify")
async def verify_2fa(body: TwoFAVerifyRequest, response: Response, db: AsyncSession = Depends(get_db)):
    payload = verify_token(body.temp_token, token_type="2fa_pending")
    if not payload:
        raise HTTPException(401, detail="Temp token inválido o expirado")
    row = await db.get(UserTable, payload.get("sub"))
    if not row or not row.is_active or row.is_deleted:
        raise HTTPException(401, detail="Usuario no válido")
    if not row.is_2fa_enabled or not row.totp_secret or pyotp is None:
        raise HTTPException(400, detail="2FA no configurado")
    valid = pyotp.TOTP(row.totp_secret).verify(body.code, valid_window=1)
    if not valid and row.backup_codes:
        valid = any(verify_password(body.code, h) for h in row.backup_codes)
    if not valid:
        raise HTTPException(401, detail="Código 2FA inválido")
    row.last_login = datetime.now(timezone.utc)
    await db.commit()
    access, _ = create_access_token({"sub": row.id, "rol": row.rol, "email": row.email})
    refresh_token, _ = create_refresh_token({"sub": row.id, "rol": row.rol})
    _set_auth_cookies(response, access, refresh_token)
    return {"access_token": access, "refresh_token": refresh_token, "token_type": "bearer", "rol": row.rol}


@router.get("/2fa/status")
async def status_2fa(current_user=Depends(get_current_user)):
    return {"is_2fa_enabled": current_user.is_2fa_enabled,
            "has_secret": bool(current_user.totp_secret),
            "rol": current_user.rol.value}


# ── solicitudes y verificación de campos ──────────────────────────────────
@router.post("/solicitar-registro")
async def solicitar_registro(body: SolicitudRegistroRequest, db: AsyncSession = Depends(get_db)):
    email = str(body.email).lower().strip()
    if await _get_user_row(db, email):
        raise HTTPException(409, detail="El correo electrónico ya está registrado y activo.")
    num_doc = body.numero_documento.strip()
    prev = (await db.execute(select(SolicitudRegistroTable).where(
        SolicitudRegistroTable.tipo_documento == body.tipo_documento,
        SolicitudRegistroTable.numero_documento == num_doc,
        SolicitudRegistroTable.estado == "pendiente"))).scalars().first()
    if prev:
        raise HTTPException(409, detail="Ya tienes una solicitud pendiente.")
    solicitud = SolicitudRegistroTable(
        tipo_documento=body.tipo_documento, numero_documento=num_doc,
        nombre=body.nombre.strip(), apellido=body.apellido.strip(), email=email,
        celular=body.celular, datos_adicionales=body.datos_adicionales or {},
    )
    db.add(solicitud)
    await db.commit()
    return {"success": True, "mensaje": "Tu solicitud fue enviada correctamente.", "solicitud_id": solicitud.id}


@router.get("/egresado/buscar-documento")
async def buscar_egresado_documento(tipo_documento: str, numero_documento: str,
                                    db: AsyncSession = Depends(get_db)):
    row = (await db.execute(select(EgresadoTable).where(
        EgresadoTable.tipo_documento == tipo_documento.strip().upper(),
        EgresadoTable.numero_documento == numero_documento.strip()))).scalars().first()
    if not row:
        return {"encontrado": False, "datos": None}
    if row.user_id:
        raise HTTPException(409, detail="Ya estás registrado con una cuenta en la plataforma.")
    extras = await _extras(db, row.id)
    return {"encontrado": True, "datos": _egresado_snapshot(row, extras)}


@router.get("/campos-dinamicos")
async def campos_dinamicos_publicos(tipo: str | None = None, db: AsyncSession = Depends(get_db)):
    q = select(CampoDinamicoTable).where(CampoDinamicoTable.is_active.is_(True))
    if tipo:
        q = q.where(CampoDinamicoTable.tipo_formulario == tipo)
    rows = (await db.execute(q.order_by(CampoDinamicoTable.paso, CampoDinamicoTable.orden))).scalars().all()
    return [
        {"id": r.id, "nombre": r.nombre, "etiqueta": r.etiqueta, "tipo": r.tipo,
         "descripcion": r.descripcion, "placeholder": r.placeholder, "obligatorio": r.obligatorio,
         "seccion": r.seccion, "paso": r.paso, "opciones": r.opciones or [], "orden": r.orden,
         "ancho": r.ancho, "tipo_formulario": r.tipo_formulario, "is_active": r.is_active}
        for r in rows
    ]


@router.get("/pasos-config")
async def pasos_config_publicos(tipo: str | None = None, db: AsyncSession = Depends(get_db)):
    q = select(PasoConfigTable)
    if tipo:
        q = q.where(PasoConfigTable.tipo_formulario == tipo)
    rows = (await db.execute(q.order_by(PasoConfigTable.paso))).scalars().all()
    return [
        {"id": r.id, "paso": r.paso, "tipo_formulario": r.tipo_formulario, "titulo": r.titulo,
         "descripcion": r.descripcion, "icono": r.icono}
        for r in rows
    ]


@router.get("/secciones-config")
async def secciones_config_publicas(tipo: str | None = None, db: AsyncSession = Depends(get_db)):
    q = select(SeccionConfigTable).where(SeccionConfigTable.is_active.is_(True))
    if tipo:
        q = q.where(SeccionConfigTable.tipo_formulario == tipo)
    rows = (await db.execute(q.order_by(SeccionConfigTable.orden))).scalars().all()
    return [
        {"id": r.id, "tipo_formulario": r.tipo_formulario, "titulo": r.titulo, "paso": r.paso,
         "orden": r.orden, "descripcion": r.descripcion, "icono": r.icono, "is_active": r.is_active}
        for r in rows
    ]


# ── OTP para verificación de campos (email/tel) ───────────────────────────
@router.post("/verificacion/solicitar")
async def solicitar_verificacion(campo_nombre: str, campo_etiqueta: str, campo_tipo: str, valor: str,
                                 nombre_usuario: str = "Usuario"):
    import re

    valor = valor.strip()
    if campo_tipo == "email":
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", valor):
            raise HTTPException(400, detail="El correo no tiene un formato válido.")
    elif campo_tipo == "tel":
        if not re.match(r"^\+?\d{7,15}$", valor.replace(" ", "")):
            raise HTTPException(400, detail="El teléfono no tiene un formato válido.")
    else:
        raise HTTPException(400, detail="Solo se puede verificar campos de tipo 'email' o 'tel'.")

    code = f"{secrets.randbelow(1_000_000):06d}"
    llave = f"{campo_nombre}:{valor}"
    from app.infrastructure.adapters.cache.redis_adapter import redis_set
    await redis_set(f"otp:{llave}", json.dumps({
        "codigo": code,
        "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)).isoformat(),
        "campo_etiqueta": campo_etiqueta,
    }), expire_seconds=OTP_TTL_MINUTES * 60)
    if campo_tipo == "email":
        await _send_email(valor, f"Verificación de {campo_etiqueta} – Bolsa de Empleo",
                          f"<p>Hola {nombre_usuario}, tu código de verificación es <b>{code}</b>.</p>")
    logger.info("[OTP] %s=%s código=%s", campo_nombre, valor, code)
    return {"mensaje": f"Código enviado a {valor}. Válido por {OTP_TTL_MINUTES} minutos."}


@router.post("/verificacion/confirmar")
async def confirmar_verificacion(campo_nombre: str, valor: str, codigo: str):
    from app.infrastructure.adapters.cache.redis_adapter import redis_delete, redis_get

    llave = f"{campo_nombre}:{valor.strip()}"
    raw = await redis_get(f"otp:{llave}")
    if not raw:
        raise HTTPException(400, detail="No hay un código pendiente.")
    try:
        entrada = json.loads(raw)
    except Exception:
        entrada = {"codigo": raw}
    expires = entrada.get("expires_at")
    if expires and datetime.now(timezone.utc) > datetime.fromisoformat(expires):
        await redis_delete(f"otp:{llave}")
        raise HTTPException(400, detail="El código ha expirado.")
    if str(entrada.get("codigo")) != codigo.strip():
        raise HTTPException(400, detail="Código incorrecto.")
    await redis_delete(f"otp:{llave}")
    return {"verificado": True, "campo_nombre": campo_nombre, "valor": valor.strip()}
