"""
Rutas de egresado – S1 CORE (Postgres).
Prefijos:
  /api/v1/egresado/*       (legacy, consumido por el frontend)
  /api/v1/core/egresado/*  (hexagonal)
"""
from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.adapters.http.router_utils import (
    convocatoria_to_dict,
    contrato_to_dict,
    egresado_to_dict,
    get_egresado_for_user,
    get_extras,
    iso,
    next_contrato_codigo,
    notificar,
    pagination,
    postulacion_to_dict,
    set_extra,
    simple_pdf,
)
from app.infrastructure.adapters.http.uploads import save_upload
from app.infrastructure.adapters.persistence.postgres.models import (
    CampoDinamicoTable,
    ContratoTable,
    ConvocatoriaTable,
    EgresadoCarreraTable,
    EgresadoDatoExtraTable,
    EgresadoGuardadoTable,
    EgresadoTable,
    EmpresaTable,
    EncuestaDefinicionTable,
    EncuestaEmpleadorTable,
    EncuestaEstadoEgresadoTable,
    EncuestaPertinenciaTable,
    PerfilPublicoConfigTable,
    PostulacionTable,
    CarreraTable,
    PasoConfigTable,
    SeccionConfigTable,
)
from app.infrastructure.adapters.http.uploads import cloudinary_signature
from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import get_current_user

router = APIRouter(prefix="/api/v1/egresado", tags=["egresado"])
core_router = APIRouter(prefix="/api/v1/core/egresado", tags=["egresado-hex"])


def _route(method: str, path: str, **kwargs):
    """Registra el mismo handler en legacy y core."""
    def deco(fn):
        getattr(router, method)(path, **kwargs)(fn)
        getattr(core_router, method)(path, **kwargs)(fn)
        return fn
    return deco


async def _perfil_dict(db: AsyncSession, egresado: EgresadoTable) -> dict:
    extras = await get_extras(db, egresado.id)
    carreras = []
    rows = (await db.execute(
        select(EgresadoCarreraTable, CarreraTable)
        .join(CarreraTable, CarreraTable.id == EgresadoCarreraTable.carrera_id)
        .where(EgresadoCarreraTable.egresado_id == egresado.id)
    )).all()
    for ec, carrera in rows:
        carreras.append({
            "id": carrera.id, "carrera_id": carrera.id, "nombre": carrera.nombre,
            "nivel": carrera.nivel, "fecha_graduacion": iso(ec.fecha_graduacion),
            "periodo_graduacion": ec.periodo_graduacion, "sede_itp": ec.sede_itp,
        })
    return egresado_to_dict(egresado, extras, carreras)


@_route("get", "/perfil")
async def obtener_perfil(current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    return await _perfil_dict(db, egresado)


@_route("put", "/perfil")
async def actualizar_perfil(datos: dict, current_user=Depends(get_current_user),
                            db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    columnas = {
        "nombre", "apellido", "celular", "telefono", "ciudad", "departamento", "direccion",
        "linkedin", "resumen_profesional", "experiencia_anios", "experiencia_meses",
        "nivel_estudio_itp", "titulo_itp", "programa_academico", "habilidades_tags",
        "idiomas_registro", "empleado_actualmente", "empresa_actual", "cargo_actual",
        "fecha_nacimiento", "fecha_graduacion",
    }
    for key, value in datos.items():
        if key in ("campos_dinamicos", "datos_extra", "datos_adicionales"):
            if isinstance(value, dict):
                for k, v in value.items():
                    await set_extra(db, egresado.id, str(k), v)
            continue
        if key in columnas:
            if key in ("fecha_graduacion", "fecha_nacimiento") and isinstance(value, str):
                try:
                    value = datetime.fromisoformat(value.replace("Z", "+00:00")).date()
                except Exception:
                    continue
            setattr(egresado, key, value)
    await db.commit()
    return await _perfil_dict(db, egresado)


@_route("post", "/perfil/foto")
async def subir_foto(foto: UploadFile = File(...), current_user=Depends(get_current_user),
                     db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    saved = await save_upload(foto, "egresados/fotos", image=True,
                              public_id=f"egresado_{egresado.id}")
    egresado.foto_perfil = saved["ruta"]
    await db.commit()
    return {"success": True, "message": "Foto actualizada", "foto_perfil": saved["ruta"], **saved}


@_route("post", "/perfil/hoja-de-vida")
async def actualizar_hoja_vida(request: Request,
                               cv_documento: Optional[UploadFile] = File(default=None),
                               current_user=Depends(get_current_user),
                               db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" in content_type:
        if cv_documento is None:
            raise HTTPException(400, detail="Archivo cv_documento requerido")
        saved = await save_upload(cv_documento, "cv_egresados")
        egresado.cv_documento = saved
        await set_extra(db, egresado.id, "cv_documento", saved)
        await db.commit()
        return {"success": True, "message": "Hoja de vida subida correctamente", "cv_documento": saved}

    try:
        datos = await request.json()
    except Exception:
        datos = {}
    hoja = dict(egresado.hoja_vida or {})
    for key in ("experiencias", "educacion", "habilidades", "certificaciones"):
        if key in datos:
            hoja[key] = datos[key]
    egresado.hoja_vida = hoja
    if "cv_documento" in datos and datos["cv_documento"]:
        egresado.cv_documento = datos["cv_documento"]
    await db.commit()
    return {"success": True, "message": "Hoja de vida actualizada", "hoja_vida": hoja}


# ── Convocatorias ─────────────────────────────────────────────────────────
def _filtros_convocatorias(q, busqueda=None, modalidad=None, tipo_contrato=None,
                           ciudad=None, salario_min=None, salario_max=None, empresa=None,
                           categoria_id=None, categorias_ids=None, experiencia=None,
                           fecha_from=None, fecha_to=None):
    if busqueda:
        like = f"%{busqueda}%"
        q = q.where(or_(ConvocatoriaTable.titulo.ilike(like),
                        ConvocatoriaTable.descripcion.ilike(like),
                        ConvocatoriaTable.ubicacion.ilike(like)))
    if modalidad:
        q = q.where(ConvocatoriaTable.modalidad == modalidad)
    if tipo_contrato:
        q = q.where(ConvocatoriaTable.tipo_contrato == tipo_contrato)
    if ciudad:
        q = q.where(ConvocatoriaTable.ubicacion.ilike(f"%{ciudad}%"))
    if salario_min is not None:
        q = q.where(or_(ConvocatoriaTable.salario_max.is_(None),
                        ConvocatoriaTable.salario_max >= salario_min))
    if salario_max is not None:
        q = q.where(or_(ConvocatoriaTable.salario_min.is_(None),
                        ConvocatoriaTable.salario_min <= salario_max))
    if fecha_from:
        try:
            q = q.where(ConvocatoriaTable.fecha_publicacion >= datetime.fromisoformat(fecha_from))
        except Exception:
            pass
    if fecha_to:
        try:
            q = q.where(ConvocatoriaTable.fecha_publicacion <= datetime.fromisoformat(fecha_to))
        except Exception:
            pass
    return q


async def _listar(db: AsyncSession, egresado_id: str, page: int, page_size: int,
                  orden: str | None = None, **filtros):
    base = select(ConvocatoriaTable).where(
        ConvocatoriaTable.estado == "aprobada",
        ConvocatoriaTable.is_deleted.is_(False),
    )
    base = _filtros_convocatorias(base, **filtros)
    total = int(await db.scalar(select(func.count()).select_from(base.subquery())) or 0)
    if orden == "salario":
        base = base.order_by(ConvocatoriaTable.salario_max.desc().nullslast())
    elif orden == "antiguos":
        base = base.order_by(ConvocatoriaTable.fecha_publicacion.asc().nullslast())
    else:
        base = base.order_by(ConvocatoriaTable.fecha_publicacion.desc().nullslast(),
                             ConvocatoriaTable.created_at.desc())
    rows = (await db.execute(base.offset((page - 1) * page_size).limit(page_size))).scalars().all()
    empresa_ids = {r.empresa_id for r in rows}
    empresas = {}
    if empresa_ids:
        for e in (await db.execute(select(EmpresaTable).where(
                EmpresaTable.id.in_(empresa_ids)))).scalars().all():
            empresas[e.id] = e
    conv_ids = [r.id for r in rows]
    posts = {}
    guardados = set()
    if conv_ids:
        for p in (await db.execute(select(PostulacionTable).where(
                PostulacionTable.egresado_id == egresado_id,
                PostulacionTable.convocatoria_id.in_(conv_ids)))).scalars().all():
            posts[p.convocatoria_id] = p
        guardados = {g.convocatoria_id for g in (await db.execute(select(EgresadoGuardadoTable).where(
            EgresadoGuardadoTable.egresado_id == egresado_id,
            EgresadoGuardadoTable.convocatoria_id.in_(conv_ids)))).scalars().all()}
    items = [convocatoria_to_dict(c, empresas.get(c.empresa_id),
                                  ya_postulado=c.id in posts,
                                  ya_guardado=c.id in guardados,
                                  postulacion_estado=posts[c.id].estado if c.id in posts else None)
             for c in rows]
    return items, total


@_route("get", "/convocatorias")
async def listar_convocatorias(
    page: int = Query(1, ge=1), page_size: int = Query(12, ge=1, le=100),
    busqueda: str | None = None, sort: str | None = None,
    categoria_id: str | None = None, categorias_ids: str | None = None,
    modalidad: str | None = None, tipo_contrato: str | None = None,
    ciudad: str | None = None, salario_min: float | None = None,
    salario_max: float | None = None, empresa: str | None = None,
    experiencia: str | None = None,
    fecha_publicacion_from: str | None = None, fecha_publicacion_to: str | None = None,
    current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    egresado = await get_egresado_for_user(db, current_user.id)
    cats = [c for c in (categorias_ids or "").split(",") if c] or ([categoria_id] if categoria_id else None)
    items, total = await _listar(
        db, egresado.id, page, page_size, orden=sort,
        busqueda=busqueda, modalidad=modalidad, tipo_contrato=tipo_contrato,
        ciudad=ciudad, salario_min=salario_min, salario_max=salario_max,
        empresa=empresa, categoria_id=categoria_id, categorias_ids=cats,
        experiencia=experiencia, fecha_from=fecha_publicacion_from,
        fecha_to=fecha_publicacion_to,
    )
    return {"success": True, "data": items, "pagination": pagination(total, page, page_size)}


@_route("get", "/convocatorias/recomendadas")
async def convocatorias_recomendadas(page: int = Query(1, ge=1), page_size: int = Query(12, ge=1, le=50),
                                     current_user=Depends(get_current_user),
                                     db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    items, total = await _listar(db, egresado.id, page, page_size)
    # Prioriza coincidencias con las carreras/habilidades del egresado
    carreras = (await db.execute(select(CarreraTable.nombre).join(
        EgresadoCarreraTable, EgresadoCarreraTable.carrera_id == CarreraTable.id).where(
        EgresadoCarreraTable.egresado_id == egresado.id))).scalars().all()
    tags = {str(t).lower() for t in (egresado.habilidades_tags or [])}
    claves = {c.lower() for c in carreras} | tags

    def score(item):
        texto = " ".join([item.get("titulo", ""), item.get("descripcion", ""),
                          " ".join(item.get("categorias_nombres") or [])]).lower()
        return sum(1 for key in claves if key and key in texto)

    items.sort(key=score, reverse=True)
    for item in items:
        item["es_recomendada_por_carrera"] = score(item) > 0
    return {"success": True, "data": items, "pagination": pagination(total, page, page_size)}


@_route("get", "/convocatorias/{convocatoria_id}")
async def detalle_convocatoria(convocatoria_id: str, current_user=Depends(get_current_user),
                               db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    conv = await db.get(ConvocatoriaTable, convocatoria_id)
    if not conv or conv.is_deleted:
        raise HTTPException(404, detail="Convocatoria no encontrada")
    conv.vistas = (conv.vistas or 0) + 1
    empresa = await db.get(EmpresaTable, conv.empresa_id)
    post = (await db.execute(select(PostulacionTable).where(
        PostulacionTable.egresado_id == egresado.id,
        PostulacionTable.convocatoria_id == conv.id))).scalars().first()
    guardado = (await db.execute(select(EgresadoGuardadoTable).where(
        EgresadoGuardadoTable.egresado_id == egresado.id,
        EgresadoGuardadoTable.convocatoria_id == conv.id))).scalars().first() is not None
    await db.commit()
    data = convocatoria_to_dict(conv, empresa, ya_postulado=post is not None,
                                ya_guardado=guardado,
                                postulacion_estado=post.estado if post else None)
    if post:
        data["postulacion"] = postulacion_to_dict(post, conv, empresa)
    return data


@_route("post", "/convocatorias/{convocatoria_id}/postular")
async def postular(convocatoria_id: str, request: Request,
                   cv_documento: Optional[UploadFile] = File(default=None),
                   current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    conv = await db.get(ConvocatoriaTable, convocatoria_id)
    if not conv or conv.is_deleted or conv.estado != "aprobada":
        raise HTTPException(404, detail="Convocatoria no disponible")
    if conv.fecha_cierre and conv.fecha_cierre < datetime.now(timezone.utc):
        raise HTTPException(400, detail="El plazo de postulación ha vencido")
    exists = (await db.execute(select(PostulacionTable).where(
        PostulacionTable.egresado_id == egresado.id,
        PostulacionTable.convocatoria_id == conv.id))).scalars().first()
    if exists:
        raise HTTPException(409, detail="Ya te has postulado a esta convocatoria")

    cv_data = egresado.cv_documento
    cv_explicit = False
    try:
        if request.headers.get("content-type", "").startswith("multipart/form-data"):
            form = await request.form()
            if cv_documento is not None:
                cv_data = await save_upload(cv_documento, "cv_postulaciones")
                cv_explicit = True
            file_field = form.get("archivo") or form.get("cv")
            if file_field and hasattr(file_field, "filename") and file_field.filename:
                cv_data = await save_upload(file_field, "cv_postulaciones")
                cv_explicit = True
    except Exception:
        pass

    post = PostulacionTable(
        egresado_id=egresado.id, convocatoria_id=conv.id, empresa_id=conv.empresa_id,
        estado="postulado", cv_url=(cv_data or {}).get("ruta") if isinstance(cv_data, dict) else None,
        cv_nombre=(cv_data or {}).get("nombre") if isinstance(cv_data, dict) else None,
        cv_size_mb=None, documentos=[],
        cv_explicitly_uploaded=cv_explicit,
    )
    db.add(post)
    conv.total_postulaciones = (conv.total_postulaciones or 0) + 1
    await notificar(db, titulo="Nueva postulación",
                    mensaje=f"{egresado.nombre} {egresado.apellido} se postuló a {conv.titulo}",
                    rol="empresa", metadata={"convocatoria_id": conv.id, "postulacion_id": post.id})
    await db.commit()
    return {"success": True, "message": "Postulación enviada exitosamente", "id": post.id,
            "postulacion_id": post.id, "estado": "postulado"}


# ── Postulaciones ─────────────────────────────────────────────────────────
@_route("get", "/postulaciones")
async def mis_postulaciones(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
                            estado: str | None = None, current_user=Depends(get_current_user),
                            db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    q = select(PostulacionTable).where(PostulacionTable.egresado_id == egresado.id)
    if estado:
        q = q.where(PostulacionTable.estado == estado)
    total = int(await db.scalar(select(func.count()).select_from(q.subquery())) or 0)
    posts = (await db.execute(q.order_by(PostulacionTable.created_at.desc())
                              .offset((page - 1) * page_size).limit(page_size))).scalars().all()
    conv_ids = {p.convocatoria_id for p in posts}
    emp_ids = {p.empresa_id for p in posts}
    convs = {c.id: c for c in (await db.execute(select(ConvocatoriaTable).where(
        ConvocatoriaTable.id.in_(conv_ids)))).scalars().all()} if conv_ids else {}
    emps = {e.id: e for e in (await db.execute(select(EmpresaTable).where(
        EmpresaTable.id.in_(emp_ids)))).scalars().all()} if emp_ids else {}
    items = [postulacion_to_dict(p, convs.get(p.convocatoria_id), emps.get(p.empresa_id), egresado)
             for p in posts]
    return {"success": True, "data": items, "pagination": pagination(total, page, page_size)}


@_route("post", "/postulaciones/{postulacion_id}/documentos")
async def subir_documento_postulacion(postulacion_id: str, archivo: UploadFile = File(...),
                                      current_user=Depends(get_current_user),
                                      db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    post = await db.get(PostulacionTable, postulacion_id)
    if not post or post.egresado_id != egresado.id:
        raise HTTPException(404, detail="Postulación no encontrada")
    created = post.created_at
    if created and created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    if created and datetime.now(timezone.utc) - created > timedelta(hours=24):
        raise HTTPException(400, detail="Solo puedes modificar el CV dentro de las primeras 24h")
    saved = await save_upload(archivo, "cv_postulaciones")
    post.cv_url = saved["ruta"]
    post.cv_nombre = saved["nombre"]
    post.cv_size_mb = round(len(await archivo.read()) / (1024 * 1024), 2) if False else post.cv_size_mb
    post.cv_explicitly_uploaded = True
    docs = list(post.documentos or [])
    docs.append({**saved, "subido_at": iso(datetime.now(timezone.utc))})
    post.documentos = docs
    await db.commit()
    return {"success": True, "message": "Documento subido correctamente", "documento": saved,
            "cv_url": post.cv_url, "cv_nombre": post.cv_nombre}


@_route("post", "/postulaciones/{postulacion_id}/cancelar")
async def cancelar_postulacion(postulacion_id: str, current_user=Depends(get_current_user),
                               db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    post = await db.get(PostulacionTable, postulacion_id)
    if not post or post.egresado_id != egresado.id:
        raise HTTPException(404, detail="Postulación no encontrada")
    if post.estado not in ("postulado", "considerado"):
        raise HTTPException(400, detail="Esta postulación ya no se puede cancelar")
    post.estado = "cancelado"
    post.cancelada_por_egresado = True
    post.motivo_cancelacion = "Cancelada por el egresado"
    await db.commit()
    return {"success": True, "message": "Postulación cancelada"}


# ── Guardados / conteos ───────────────────────────────────────────────────
@_route("get", "/guardados")
async def listar_guardados(page: int = Query(1, ge=1), page_size: int = Query(12, ge=1, le=100),
                           current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    q = select(ConvocatoriaTable).join(
        EgresadoGuardadoTable, EgresadoGuardadoTable.convocatoria_id == ConvocatoriaTable.id).where(
        EgresadoGuardadoTable.egresado_id == egresado.id,
        ConvocatoriaTable.is_deleted.is_(False))
    total = int(await db.scalar(select(func.count()).select_from(q.subquery())) or 0)
    rows = (await db.execute(q.order_by(EgresadoGuardadoTable.created_at.desc())
                             .offset((page - 1) * page_size).limit(page_size))).scalars().all()
    emp_ids = {c.empresa_id for c in rows}
    emps = {e.id: e for e in (await db.execute(select(EmpresaTable).where(
        EmpresaTable.id.in_(emp_ids)))).scalars().all()} if emp_ids else {}
    items = [convocatoria_to_dict(c, emps.get(c.empresa_id), ya_guardado=True) for c in rows]
    return {"success": True, "data": items, "pagination": pagination(total, page, page_size)}


@_route("post", "/guardados/{convocatoria_id}")
async def guardar_convocatoria(convocatoria_id: str, current_user=Depends(get_current_user),
                               db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    conv = await db.get(ConvocatoriaTable, convocatoria_id)
    if not conv or conv.is_deleted:
        raise HTTPException(404, detail="Convocatoria no encontrada")
    exists = (await db.execute(select(EgresadoGuardadoTable).where(
        EgresadoGuardadoTable.egresado_id == egresado.id,
        EgresadoGuardadoTable.convocatoria_id == conv.id))).scalars().first()
    if not exists:
        db.add(EgresadoGuardadoTable(egresado_id=egresado.id, convocatoria_id=conv.id))
        await db.commit()
    return {"success": True, "message": "Convocatoria guardada", "guardado": True}


@_route("delete", "/guardados/{convocatoria_id}")
async def quitar_guardado(convocatoria_id: str, current_user=Depends(get_current_user),
                          db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    row = (await db.execute(select(EgresadoGuardadoTable).where(
        EgresadoGuardadoTable.egresado_id == egresado.id,
        EgresadoGuardadoTable.convocatoria_id == convocatoria_id))).scalars().first()
    if row:
        await db.delete(row)
        await db.commit()
    return {"success": True, "message": "Guardado eliminado", "guardado": False}


@_route("get", "/conteos")
async def conteos(current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    postulaciones_activas = int(await db.scalar(select(func.count()).select_from(PostulacionTable).where(
        PostulacionTable.egresado_id == egresado.id,
        PostulacionTable.estado.in_(["postulado", "considerado", "contrato_pendiente"]))) or 0)
    desde = datetime.now(timezone.utc) - timedelta(days=7)
    ya_postuladas = select(PostulacionTable.convocatoria_id).where(
        PostulacionTable.egresado_id == egresado.id)
    convocatorias_nuevas = int(await db.scalar(select(func.count()).select_from(ConvocatoriaTable).where(
        ConvocatoriaTable.estado == "aprobada",
        ConvocatoriaTable.is_deleted.is_(False),
        ConvocatoriaTable.fecha_publicacion >= desde,
        ~ConvocatoriaTable.id.in_(ya_postuladas))) or 0)
    activas = (await db.execute(select(EncuestaDefinicionTable.id).where(
        EncuestaDefinicionTable.rol_destino == "egresado",
        EncuestaDefinicionTable.activa.is_(True)))).scalars().all()
    estado = (await db.execute(select(EncuestaEstadoEgresadoTable).where(
        EncuestaEstadoEgresadoTable.egresado_id == egresado.id))).scalars().first()
    respondidas = (estado.estados or {}) if estado else {}
    encuestas_pendientes = sum(1 for eid in activas if not respondidas.get(eid))
    return {"postulaciones_activas": postulaciones_activas,
            "convocatorias_nuevas": convocatorias_nuevas,
            "encuestas_pendientes": encuestas_pendientes}


# ── Encuesta de pertinencia (CNA) ─────────────────────────────────────────
@_route("post", "/encuesta-pertinencia")
async def enviar_encuesta_pertinencia(datos: dict, current_user=Depends(get_current_user),
                                      db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    row = EncuestaPertinenciaTable(
        egresado_id=egresado.id,
        satisfaccion_general=datos.get("satisfaccion_general"),
        nivel_pertinencia=datos.get("nivel_pertinencia"),
        competencias_mas_utilizadas=datos.get("competencias_mas_utilizadas") or [],
        competencias_faltantes=datos.get("competencias_faltantes") or [],
        sugerencias_mejora=datos.get("sugerencias_mejora"),
        interes_participacion_docente=bool(datos.get("interes_participacion_docente")),
        interes_mentor=bool(datos.get("interes_mentor")),
        interes_investigador=bool(datos.get("interes_investigador")),
        campos_dinamicos=datos.get("campos_dinamicos") or {},
    )
    db.add(row)
    egresado.encuesta_completada = True
    await db.commit()
    return {"success": True, "message": "¡Gracias por responder la encuesta!", "id": row.id}


# ── IA / recomendaciones ──────────────────────────────────────────────────
@_route("get", "/ia/sugerencias-carrera")
async def sugerencias_carrera(current_user=Depends(get_current_user),
                              db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    carreras = (await db.execute(select(CarreraTable.nombre).join(
        EgresadoCarreraTable, EgresadoCarreraTable.carrera_id == CarreraTable.id).where(
        EgresadoCarreraTable.egresado_id == egresado.id))).scalars().all()
    nombre_carrera = carreras[0] if carreras else (egresado.programa_academico or "tu programa")
    tags = [t for t in (egresado.habilidades_tags or []) if t]
    convs = (await db.execute(select(ConvocatoriaTable).where(
        ConvocatoriaTable.estado == "aprobada",
        ConvocatoriaTable.is_deleted.is_(False)).order_by(
        ConvocatoriaTable.fecha_publicacion.desc().nullslast()).limit(3))).scalars().all()
    return {"success": True, "data": {
        "analisis_perfil": (
            f"Tu perfil como egresado de {nombre_carrera} tiene una base sólida. "
            f"Refuerza tus habilidades en {', '.join(tags[:3]) or 'herramientas digitales y comunicación'} "
            "para aumentar tu empleabilidad."
        ),
        "areas_fortalecer": ["Habilidades digitales", "Inglés técnico", "Comunicación asertiva"],
        "cursos_recomendados": [
            "Fundamentos de análisis de datos",
            "Inglés para el trabajo profesional",
            "Gestión de proyectos ágiles",
        ],
        "tendencias_mercado": [
            "Transformación digital en el sector productivo",
            "Trabajo híbrido y competencias digitales",
            "Sostenibilidad y economía circular",
        ],
        "convocatorias_recomendadas": [{"id": c.id, "titulo": c.titulo} for c in convs],
    }}


# ── Perfil público ────────────────────────────────────────────────────────
def _valor_campo(campo: CampoDinamicoTable, egresado: EgresadoTable, extras: dict):
    nombre = campo.nombre
    if hasattr(egresado, nombre):
        return getattr(egresado, nombre)
    return extras.get(nombre)


@_route("get", "/perfil-publico/config")
async def obtener_config_perfil_publico(current_user=Depends(get_current_user),
                                        db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    extras = await get_extras(db, egresado.id)
    campos = (await db.execute(select(CampoDinamicoTable).where(
        CampoDinamicoTable.tipo_formulario == "graduate",
        CampoDinamicoTable.is_active.is_(True)).order_by(
        CampoDinamicoTable.paso, CampoDinamicoTable.orden))).scalars().all()
    config_rows = (await db.execute(select(PerfilPublicoConfigTable).where(
        PerfilPublicoConfigTable.egresado_id == egresado.id))).scalars().all()
    cfg = {r.campo_id: r for r in config_rows}
    config = []
    for campo in campos:
        row = cfg.get(campo.id)
        config.append({
            "campo_config": {
                "id": campo.id, "nombre": campo.nombre, "etiqueta": campo.etiqueta,
                "tipo": campo.tipo, "seccion": campo.seccion, "paso": campo.paso,
                "orden": campo.orden, "opciones": campo.opciones or [],
                "sub_campos": [], "placeholder": campo.placeholder,
                "descripcion": campo.descripcion,
            },
            "visible": row.visible if row else True,
            "orden": row.orden if row else campo.orden,
            "valor": _valor_campo(campo, egresado, extras),
        })
    pasos = (await db.execute(select(PasoConfigTable).where(
        PasoConfigTable.tipo_formulario == "graduate").order_by(PasoConfigTable.paso))).scalars().all()
    secciones = (await db.execute(select(SeccionConfigTable).where(
        SeccionConfigTable.tipo_formulario == "graduate",
        SeccionConfigTable.is_active.is_(True)).order_by(SeccionConfigTable.orden))).scalars().all()
    return {
        "config": config,
        "pasos": [{"id": p.id, "paso": p.paso, "tipo_formulario": p.tipo_formulario,
                   "titulo": p.titulo, "descripcion": p.descripcion, "icono": p.icono} for p in pasos],
        "secciones": [{"id": s.id, "tipo_formulario": s.tipo_formulario, "titulo": s.titulo,
                       "paso": s.paso, "orden": s.orden, "descripcion": s.descripcion,
                       "icono": s.icono, "is_active": s.is_active} for s in secciones],
    }


@_route("put", "/perfil-publico/config")
async def guardar_config_perfil_publico(payload: dict, current_user=Depends(get_current_user),
                                        db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    configs = payload.get("configs") or []
    existing = {r.campo_id: r for r in (await db.execute(select(PerfilPublicoConfigTable).where(
        PerfilPublicoConfigTable.egresado_id == egresado.id))).scalars().all()}
    for item in configs:
        campo_id = item.get("campo_id")
        if not campo_id:
            continue
        row = existing.get(campo_id)
        if row:
            row.visible = bool(item.get("visible", True))
            row.orden = int(item.get("orden", 0))
        else:
            db.add(PerfilPublicoConfigTable(
                egresado_id=egresado.id, campo_id=campo_id,
                visible=bool(item.get("visible", True)), orden=int(item.get("orden", 0))))
    await db.commit()
    return {"success": True, "count": len(configs)}


# ── Cloudinary signature (compatibilidad con egresadoApi) ─────────────────
@_route("get", "/cloudinary-signature")
async def firma_cloudinary(folder: str = "bolsa_empleo/general", public_id: str | None = None,
                           current_user=Depends(get_current_user)):
    return cloudinary_signature(folder, public_id)


# ── Contratos ─────────────────────────────────────────────────────────────
@_route("get", "/contratos")
async def mis_contratos(estado: str | None = None, page: int = Query(1, ge=1),
                        page_size: int = Query(15, ge=1, le=100),
                        current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    q = select(ContratoTable).where(ContratoTable.egresado_id == egresado.id)
    counts_q = select(ContratoTable.estado, func.count()).where(
        ContratoTable.egresado_id == egresado.id).group_by(ContratoTable.estado)
    conteo = {row[0]: int(row[1]) for row in (await db.execute(counts_q)).all()}
    if estado:
        q = q.where(ContratoTable.estado == estado)
    total = int(await db.scalar(select(func.count()).select_from(q.subquery())) or 0)
    rows = (await db.execute(q.order_by(ContratoTable.created_at.desc())
                             .offset((page - 1) * page_size).limit(page_size))).scalars().all()
    emp_ids = {c.empresa_id for c in rows}
    emps = {e.id: e for e in (await db.execute(select(EmpresaTable).where(
        EmpresaTable.id.in_(emp_ids)))).scalars().all()} if emp_ids else {}
    items = [contrato_to_dict(c, empresa=emps.get(c.empresa_id)) for c in rows]
    return {"success": True, "data": items, "pagination": pagination(total, page, page_size),
            "conteo_por_estado": conteo}


@_route("get", "/contratos/{contrato_id}")
async def detalle_contrato(contrato_id: str, current_user=Depends(get_current_user),
                           db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    contrato = await db.get(ContratoTable, contrato_id)
    if not contrato or contrato.egresado_id != egresado.id:
        raise HTTPException(404, detail="Contrato no encontrado")
    empresa = await db.get(EmpresaTable, contrato.empresa_id)
    conv = await db.get(ConvocatoriaTable, contrato.convocatoria_id) if contrato.convocatoria_id else None
    return contrato_to_dict(contrato, detalle=True, conv=conv, empresa=empresa, egresado=egresado)


@_route("post", "/contratos/{contrato_id}/aceptar")
async def aceptar_contrato(contrato_id: str, body: dict | None = None,
                           current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    contrato = await db.get(ContratoTable, contrato_id)
    if not contrato or contrato.egresado_id != egresado.id:
        raise HTTPException(404, detail="Contrato no encontrado")
    if contrato.estado != "pendiente":
        raise HTTPException(400, detail="El contrato ya no está pendiente")
    contrato.estado = "aceptado"
    contrato.fecha_respuesta_egresado = datetime.now(timezone.utc)
    if body and body.get("mensaje"):
        contrato.mensaje_egresado = body["mensaje"]
    if contrato.postulacion_id:
        post = await db.get(PostulacionTable, contrato.postulacion_id)
        if post:
            post.estado = "contrato_aceptado"
    await db.commit()
    return {"success": True, "message": "Contrato aceptado exitosamente"}


@_route("post", "/contratos/{contrato_id}/rechazar")
async def rechazar_contrato(contrato_id: str, body: dict, current_user=Depends(get_current_user),
                            db: AsyncSession = Depends(get_db)):
    motivo = (body or {}).get("motivo", "").strip()
    if len(motivo) < 10:
        raise HTTPException(422, detail="El motivo debe tener al menos 10 caracteres")
    egresado = await get_egresado_for_user(db, current_user.id)
    contrato = await db.get(ContratoTable, contrato_id)
    if not contrato or contrato.egresado_id != egresado.id:
        raise HTTPException(404, detail="Contrato no encontrado")
    if contrato.estado != "pendiente":
        raise HTTPException(400, detail="El contrato ya no está pendiente")
    contrato.estado = "rechazado_egresado"
    contrato.fecha_respuesta_egresado = datetime.now(timezone.utc)
    contrato.motivo_rechazo_egresado = motivo
    if contrato.postulacion_id:
        post = await db.get(PostulacionTable, contrato.postulacion_id)
        if post:
            post.estado = "contrato_rechazado"
    await db.commit()
    return {"success": True, "message": "Contrato rechazado"}


@_route("get", "/contratos/{contrato_id}/pdf")
async def contrato_pdf(contrato_id: str, current_user=Depends(get_current_user),
                       db: AsyncSession = Depends(get_db)):
    egresado = await get_egresado_for_user(db, current_user.id)
    contrato = await db.get(ContratoTable, contrato_id)
    if not contrato or contrato.egresado_id != egresado.id:
        raise HTTPException(404, detail="Contrato no encontrado")
    empresa = await db.get(EmpresaTable, contrato.empresa_id)
    lines = [
        f"Código: {contrato.codigo_unico}",
        f"Egresado: {contrato.egresado_nombre or (egresado.nombre + ' ' + egresado.apellido)}",
        f"Empresa: {contrato.empresa_razon_social or (empresa.razon_social if empresa else '')}",
        f"Convocatoria: {contrato.convocatoria_titulo or ''}",
        f"Cargo: {contrato.cargo or ''}",
        f"Tipo de contrato: {contrato.tipo_contrato or ''}",
        f"Estado: {contrato.estado}",
        f"Fecha de oferta: {iso(contrato.fecha_oferta) or ''}",
        f"Fecha de inicio: {iso(contrato.fecha_inicio) or ''}",
        f"Fecha de fin: {iso(contrato.fecha_fin) or ''}",
        "",
        "Documento generado por el Sistema de Bolsa de Empleo UniPutumayo.",
    ]
    pdf = simple_pdf("Contrato laboral", lines)
    return Response(content=pdf, media_type="application/pdf",
                    headers={"Content-Disposition": f'inline; filename="{contrato.codigo_unico}.pdf"'})
