"""Utilidades compartidas por los routers HTTP de S1 (serialización, paginación, PDF)."""
from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any, Iterable, Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.adapters.persistence.postgres.models import (
    ContratoSequenceTable,
    ContratoTable,
    ConvocatoriaTable,
    EgresadoDatoExtraTable,
    EgresadoTable,
    EmpresaTable,
    NotificacionTable,
    PostulacionTable,
)


def iso(value: Any) -> Any:
    if value is None:
        return None
    if hasattr(value, "isoformat"):
        try:
            return value.isoformat()
        except Exception:
            return str(value)
    return value


def pagination(total: int, page: int, page_size: int) -> dict:
    total_pages = math.ceil(total / page_size) if page_size else 0
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_prev": page > 1,
    }


async def get_egresado_for_user(db: AsyncSession, user_id: str) -> EgresadoTable:
    row = (await db.execute(select(EgresadoTable).where(
        EgresadoTable.user_id == user_id, EgresadoTable.is_deleted.is_(False)))).scalars().first()
    if not row:
        raise HTTPException(status_code=404, detail="Perfil de egresado no encontrado")
    return row


async def get_empresa_for_user(db: AsyncSession, user_id: str) -> EmpresaTable:
    row = (await db.execute(select(EmpresaTable).where(
        EmpresaTable.user_id == user_id, EmpresaTable.is_deleted.is_(False)))).scalars().first()
    if not row:
        raise HTTPException(status_code=404, detail="Perfil de empresa no encontrado")
    return row


async def get_extras(db: AsyncSession, egresado_id: str) -> dict[str, Any]:
    rows = (await db.execute(select(EgresadoDatoExtraTable).where(
        EgresadoDatoExtraTable.egresado_id == egresado_id))).scalars().all()
    return {r.campo_nombre: r.valor for r in rows}


async def set_extra(db: AsyncSession, egresado_id: str, key: str, value: Any) -> None:
    row = (await db.execute(select(EgresadoDatoExtraTable).where(
        EgresadoDatoExtraTable.egresado_id == egresado_id,
        EgresadoDatoExtraTable.campo_nombre == key))).scalars().first()
    if row:
        row.valor = value
    else:
        db.add(EgresadoDatoExtraTable(egresado_id=egresado_id, campo_nombre=key, valor=value))


def egresado_to_dict(row: EgresadoTable, extras: Optional[dict] = None,
                     carreras: Optional[list] = None) -> dict:
    extras = extras or {}
    hoja = row.hoja_vida or {}
    data = {
        "id": row.id,
        "user_id": row.user_id,
        "nombre": row.nombre,
        "apellido": row.apellido,
        "nombre_completo": f"{row.nombre} {row.apellido}".strip(),
        "tipo_documento": row.tipo_documento,
        "numero_documento": row.numero_documento,
        "documento_identidad": row.numero_documento,
        "email": row.email,
        "celular": row.celular,
        "telefono": row.celular,
        "foto_perfil": row.foto_perfil,
        "fecha_nacimiento": iso(row.fecha_nacimiento),
        "ciudad": row.ciudad,
        "departamento": row.departamento,
        "direccion": row.direccion,
        "linkedin": row.linkedin,
        "resumen_profesional": row.resumen_profesional,
        "experiencia_anios": row.experiencia_anios or 0,
        "experiencia_meses": row.experiencia_meses or 0,
        "nivel_estudio_itp": row.nivel_estudio_itp,
        "titulo_itp": row.titulo_itp,
        "programa_academico": row.programa_academico,
        "año_egreso": row.fecha_graduacion.year if row.fecha_graduacion else None,
        "fecha_graduacion": iso(row.fecha_graduacion),
        "habilidades_tags": row.habilidades_tags or [],
        "idiomas_registro": row.idiomas_registro or [],
        "empleado_actualmente": bool(row.empleado_actualmente),
        "empresa_actual": row.empresa_actual,
        "cargo_actual": row.cargo_actual,
        "cv_documento": row.cv_documento,
        "encuesta_completada": row.encuesta_completada,
        "is_active": row.is_active,
        "created_at": iso(row.created_at),
        "experiencias": hoja.get("experiencias", []),
        "educacion": hoja.get("educacion", []),
        "habilidades": hoja.get("habilidades", []),
        "certificaciones": hoja.get("certificaciones", []),
        "hoja_vida": hoja,
        "campos_dinamicos": extras,
        "datos_extra": extras,
        "carreras": carreras or [],
    }
    if carreras:
        principal = carreras[0]
        data["carrera_principal"] = principal.get("nombre")
        data["carrera_nivel"] = principal.get("nivel")
        data["total_titulaciones"] = len(carreras)
    return data


def empresa_to_dict(row: EmpresaTable, extras: Optional[dict] = None) -> dict:
    return {
        "id": row.id,
        "user_id": row.user_id,
        "razon_social": row.razon_social,
        "nit": row.nit,
        "sector": row.sector,
        "descripcion": row.descripcion,
        "ciudad": row.ciudad,
        "departamento": row.departamento,
        "telefono": row.telefono,
        "email_contacto": row.email_contacto,
        "nombre_contacto": row.nombre_contacto,
        "cargo_contacto": row.cargo_contacto,
        "sitio_web": row.sitio_web,
        "logo": row.logo,
        "estado": row.estado,
        "motivo_rechazo": row.motivo_rechazo,
        "is_active": row.is_active,
        "created_at": iso(row.created_at),
        "campos_dinamicos": extras or {},
        "datos_extra": extras or {},
    }


def convocatoria_to_dict(conv: ConvocatoriaTable, empresa: Optional[EmpresaTable] = None,
                         *, ya_postulado: bool = False, ya_guardado: bool = False,
                         postulacion_estado: str | None = None) -> dict:
    return {
        "id": conv.id,
        "_id": conv.id,
        "empresa_id": conv.empresa_id,
        "empresa_nombre": empresa.razon_social if empresa else None,
        "empresa_razon_social": empresa.razon_social if empresa else None,
        "empresa_logo": empresa.logo if empresa else None,
        "empresa_sector": empresa.sector if empresa else None,
        "empresa_ciudad": empresa.ciudad if empresa else None,
        "titulo": conv.titulo,
        "descripcion": conv.descripcion,
        "requisitos": conv.requisitos or "",
        "funciones": conv.funciones or "",
        "salario_min": conv.salario_min,
        "salario_max": conv.salario_max,
        "salario_visible": conv.salario_visible,
        "modalidad": conv.modalidad,
        "tipo_contrato": conv.tipo_contrato,
        "ubicacion": conv.ubicacion,
        "vacantes": conv.vacantes,
        "categorias_ids": conv.categorias_ids or [],
        "categorias_nombres": conv.categorias_nombres or [],
        "estado": conv.estado,
        "motivo_rechazo": conv.motivo_rechazo,
        "observaciones_admin": conv.observaciones_admin,
        "fecha_cierre": iso(conv.fecha_cierre),
        "fecha_publicacion": iso(conv.fecha_publicacion),
        "fecha_cancelacion": iso(conv.fecha_cancelacion),
        "justificacion_cancelacion": conv.justificacion_cancelacion,
        "flyer_url": conv.flyer_url,
        "vistas": conv.vistas or 0,
        "seleccion_activa": conv.seleccion_activa,
        "nivel_riesgo_global": conv.nivel_riesgo_global,
        "analisis_resultado": conv.analisis_resultado,
        "total_postulaciones": conv.total_postulaciones or 0,
        "created_at": iso(conv.created_at),
        "updated_at": iso(conv.updated_at),
        "ya_postulado": ya_postulado,
        "ya_guardado": ya_guardado,
        "postulacion_estado": postulacion_estado,
    }


def postulacion_to_dict(post: PostulacionTable, conv: Optional[ConvocatoriaTable] = None,
                        empresa: Optional[EmpresaTable] = None,
                        egresado: Optional[EgresadoTable] = None) -> dict:
    return {
        "id": post.id,
        "_id": post.id,
        "convocatoria_id": post.convocatoria_id,
        "empresa_id": post.empresa_id,
        "egresado_id": post.egresado_id,
        "convocatoria_titulo": conv.titulo if conv else None,
        "convocatoria_estado": conv.estado if conv else None,
        "empresa_nombre": empresa.razon_social if empresa else None,
        "egresado_nombre": f"{egresado.nombre} {egresado.apellido}" if egresado else None,
        "egresado_email": egresado.email if egresado else None,
        "egresado": egresado_to_dict(egresado) if egresado else None,
        "estado": post.estado,
        "estado_detalle": post.estado_detalle,
        "fecha_postulacion": iso(post.created_at),
        "created_at": iso(post.created_at),
        "updated_at": iso(post.updated_at),
        "mensaje_empresa": post.mensaje_empresa,
        "motivo_rechazo": post.motivo_rechazo,
        "documentos": post.documentos or [],
        "cv_url": post.cv_url,
        "cv_nombre": post.cv_nombre,
        "cv_size_mb": post.cv_size_mb,
        "cv_explicitly_uploaded": post.cv_explicitly_uploaded,
        "cv_visto": post.cv_visto,
        "matchmaking_score": post.matchmaking_score,
        "ai_match_score": post.ai_match_score,
        "ai_match_analysis": post.ai_match_analysis,
        "cv_analisis": post.cv_analisis,
        "ranking_estrellas": post.ranking_estrellas,
        "cancelada_por_egresado": post.cancelada_por_egresado,
        "motivo_cancelacion": post.motivo_cancelacion,
    }


def contrato_to_dict(contrato: ContratoTable, *, detalle: bool = False,
                     conv: Optional[ConvocatoriaTable] = None,
                     empresa: Optional[EmpresaTable] = None,
                     egresado: Optional[EgresadoTable] = None) -> dict:
    dias = None
    if contrato.fecha_limite_respuesta:
        limite = contrato.fecha_limite_respuesta
        if limite.tzinfo is None:
            limite = limite.replace(tzinfo=timezone.utc)
        dias = max(0, (limite - datetime.now(timezone.utc)).days)
    base = {
        "id": contrato.id,
        "codigo_unico": contrato.codigo_unico,
        "postulacion_id": contrato.postulacion_id,
        "egresado_id": contrato.egresado_id,
        "empresa_id": contrato.empresa_id,
        "convocatoria_id": contrato.convocatoria_id,
        "convocatoria_titulo": contrato.convocatoria_titulo or (conv.titulo if conv else None),
        "empresa_razon_social": contrato.empresa_razon_social or (empresa.razon_social if empresa else None),
        "egresado_nombre": contrato.egresado_nombre or (
            f"{egresado.nombre} {egresado.apellido}" if egresado else None),
        "egresado_email": egresado.email if egresado else None,
        "cargo": contrato.cargo,
        "modalidad_contrato": contrato.modalidad_contrato or contrato.tipo_contrato,
        "tipo_contrato": contrato.tipo_contrato,
        "rango_salarial": contrato.rango_salarial,
        "nivel_cargo": contrato.nivel_cargo,
        "estado": contrato.estado,
        "fecha_oferta": iso(contrato.fecha_oferta),
        "fecha_limite_respuesta": iso(contrato.fecha_limite_respuesta),
        "dias_restantes": dias,
        "fecha_respuesta_egresado": iso(contrato.fecha_respuesta_egresado),
        "motivo_rechazo_egresado": contrato.motivo_rechazo_egresado,
        "fecha_inicio": iso(contrato.fecha_inicio),
        "fecha_fin": iso(contrato.fecha_fin),
        "evaluacion": contrato.evaluacion,
        "motivo_finalizacion": contrato.motivo_finalizacion,
        "created_at": iso(contrato.created_at),
    }
    if detalle:
        base.update({
            "convocatoria_descripcion": conv.descripcion if conv else None,
            "convocatoria_requisitos": conv.requisitos if conv else None,
            "convocatoria_funciones": conv.funciones if conv else None,
            "salario_min": conv.salario_min if conv else None,
            "salario_max": conv.salario_max if conv else None,
            "modalidad": conv.modalidad if conv else None,
            "tipo_contrato_convocatoria": conv.tipo_contrato if conv else None,
            "ubicacion": conv.ubicacion if conv else None,
            "vacantes": conv.vacantes if conv else None,
            "categorias_nombres": conv.categorias_nombres if conv else [],
            "empresa_logo": empresa.logo if empresa else None,
            "empresa_email_contacto": empresa.email_contacto if empresa else None,
            "puede_aceptar": contrato.estado == "pendiente",
        })
    return base


async def next_contrato_codigo(db: AsyncSession) -> str:
    year = datetime.now(timezone.utc).year
    seq = await db.get(ContratoSequenceTable, year)
    if not seq:
        seq = ContratoSequenceTable(year=year, last_number=0)
        db.add(seq)
        await db.flush()
    seq.last_number = (seq.last_number or 0) + 1
    await db.flush()
    return f"CTR-{year}-{seq.last_number:05d}"


async def notificar(db: AsyncSession, *, titulo: str, mensaje: str, email: str | None = None,
                    rol: str | None = None, tipo: str = "info", metadata: dict | None = None) -> None:
    db.add(NotificacionTable(tipo=tipo, titulo=titulo, mensaje=mensaje,
                             destinatario_email=email, destinatario_rol=rol,
                             metadata_json=metadata or {}))


def simple_pdf(title: str, lines: Iterable[str]) -> bytes:
    """Generador PDF mínimo (sin dependencias) para contratos."""
    text_lines = [title, ""] + [str(l) for l in lines]
    content = ["BT", "/F1 12 Tf", "50 780 Td", "14 TL"]
    for line in text_lines:
        safe = (line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
                .encode("latin-1", "replace").decode("latin-1"))
        content.append(f"({safe}) Tj")
        content.append("T*")
    content.append("ET")
    stream = "\n".join(content).encode("latin-1")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        b"/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
        f"<< /Length {len(stream)} >>\nstream\n".encode() + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for i, obj in enumerate(objects, start=1):
        offsets.append(len(out))
        out.extend(f"{i} 0 obj\n".encode())
        out.extend(obj)
        out.extend(b"\nendobj\n")
    xref = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n".encode())
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode())
    out.extend(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return bytes(out)
