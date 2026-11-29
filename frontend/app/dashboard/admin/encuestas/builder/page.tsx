"use client";

import React, { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
    Loader2, Eye, Layers, Layout, Plus, Save, ArrowLeft,
    Edit2, Trash2, GripVertical, ToggleLeft, ToggleRight, Hash
} from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { sileo } from "@/lib/sileo";

import { Button } from "@/components/ui/button";
import AdminLayout from "@/components/admin/AdminLayout";
import FieldModal from "@/components/admin/campos-dinamicos/FieldModal";
import PasoModal from "@/components/admin/campos-dinamicos/PasoModal";
import SeccionModal from "@/components/admin/campos-dinamicos/SeccionModal";
import ElimConfirmModal from "@/components/admin/campos-dinamicos/ElimConfirmModal";
import FormPreview from "@/components/admin/campos-dinamicos/FormPreview";
import { useEncuestasBuilder } from "./hooks/useEncuestasBuilder";
import { CampoDinamicoItem, CampoDinamicoPayload, SeccionConfigItem, EncuestaCampoConfig } from "@/lib/adminApi";
import { TIPOS } from "../../campos-dinamicos/constants";

function mapCampoToDinamico(campo: {
    key: string; label: string; type: string; required?: boolean; options?: string[];
    placeholder?: string; descripcion?: string; ancho?: number; alto?: number; orden?: number;
    paso?: number; seccion?: string; is_active?: boolean; editable_por_usuario?: boolean; requiere_verificacion?: boolean;
}, tipoForm: string, idx: number): CampoDinamicoItem {
    return {
        id: campo.key || `temp-${idx}`,
        tipo_formulario: tipoForm as CampoDinamicoItem["tipo_formulario"],
        nombre: campo.key,
        etiqueta: campo.label,
        tipo: campo.type,
        obligatorio: campo.required ?? false,
        opciones: campo.options || [],
        is_active: campo.is_active !== false,
        orden: campo.orden || idx + 1,
        ancho: campo.ancho || 12,
        alto: campo.alto || 1,
        paso: campo.paso || 1,
        editable_por_usuario: campo.editable_por_usuario !== false,
        requiere_verificacion: campo.requiere_verificacion === true,
        placeholder: campo.placeholder || "",
        seccion: campo.seccion || "",
        sub_campos: [],
    };
}

function BuilderContent() {
    const h = useEncuestasBuilder();

    if (h.loading) {
        return (
            <AdminLayout title="Builder de Encuestas" subtitle="Cargando...">
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="animate-spin text-brand-dark" size={40} />
                </div>
            </AdminLayout>
        );
    }

    const emptyCanvas = h.displayPasos.length === 0;

    const camposDinamicos = h.campos.map((c, i) => mapCampoToDinamico(c, h.tipoForm, i));

    const handleDragEnd = (result: any) => {
        if (!result.destination) return;
        const { source, destination, draggableId } = result;
        if (source.droppableId === destination.droppableId && source.index === destination.index) return;

        const getGroupMeta = (droppableId: string) => {
            if (droppableId.startsWith("seccion-")) {
                const secId = droppableId.replace("seccion-", "");
                const sec = h.secciones.find((s) => s.id === secId);
                return sec ? { paso: sec.paso, seccion: sec.titulo } : null;
            }
            if (droppableId.startsWith("sin-seccion-")) {
                const paso = Number(droppableId.replace("sin-seccion-", ""));
                return Number.isFinite(paso) ? { paso, seccion: "" } : null;
            }
            return null;
        };

        const sourceGroup = getGroupMeta(source.droppableId);
        const destinationGroup = getGroupMeta(destination.droppableId);
        if (!sourceGroup || !destinationGroup) return;

        const grouped = new Map<string, EncuestaCampoConfig[]>();
        const groupOrder: string[] = [];

        const ensureGroup = (key: string) => {
            if (!grouped.has(key)) {
                grouped.set(key, []);
                groupOrder.push(key);
            }
            return grouped.get(key)!;
        };

        const buildKey = (paso: number, seccion: string) => `${paso}::${seccion || "__sin_seccion__"}`;

        const orderedSteps = [...new Set([...h.displayPasos.map((p) => p.paso), ...h.campos.map((c) => c.paso || 1)])].sort((a, b) => a - b);
        for (const paso of orderedSteps) {
            const stepSections = h.secciones.filter((s) => s.paso === paso).sort((a, b) => (a.orden || 0) - (b.orden || 0));
            const names = new Set(stepSections.map((s) => s.titulo));
            const withoutSection = h.campos.filter((c) => (c.paso || 1) === paso && (!c.seccion || !names.has(c.seccion))).sort((a, b) => (a.orden || 0) - (b.orden || 0));
            ensureGroup(buildKey(paso, "")).push(...withoutSection);
            for (const sec of stepSections) {
                ensureGroup(buildKey(paso, sec.titulo)).push(...h.campos.filter((c) => (c.paso || 1) === paso && c.seccion === sec.titulo).sort((a, b) => (a.orden || 0) - (b.orden || 0)));
            }
        }

        const sourceKey = buildKey(sourceGroup.paso, sourceGroup.seccion);
        const destinationKey = buildKey(destinationGroup.paso, destinationGroup.seccion);
        const sourceItems = [...(grouped.get(sourceKey) || [])];
        const destItems = sourceKey === destinationKey ? sourceItems : [...(grouped.get(destinationKey) || [])];

        const movingItem = sourceItems[source.index] || h.campos.find((c) => c.key === draggableId);
        if (!movingItem) return;

        sourceItems.splice(source.index, 1);
        const sameGroup = sourceKey === destinationKey;
        const insertionIndex = sameGroup && destination.index > source.index ? destination.index - 1 : destination.index;
        destItems.splice(Math.max(0, Math.min(insertionIndex, destItems.length)), 0, {
            ...movingItem,
            paso: destinationGroup.paso,
            seccion: destinationGroup.seccion,
        });

        grouped.set(sourceKey, sourceItems);
        grouped.set(destinationKey, destItems);

        const reordered = groupOrder.flatMap((key) => grouped.get(key) || []).map((campo, idx) => ({
            ...campo,
            orden: idx + 1,
        }));

        h.setCampos(reordered);
    };

    return (
        <AdminLayout
            title={`${h.encuestaId ? "Editar encuesta" : "Crear encuesta"} — ${h.rolDestino}`}
            subtitle="Crea todo desde cero usando pasos, secciones y campos."
        >
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-4 rounded-2xl border border-gray-500 bg-surface p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
                    <button
                        type="button"
                        onClick={() => h.router.back()}
                        className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-500 bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-muted"
                    >
                        <ArrowLeft size={16} /> Volver
                    </button>
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <button type="button" onClick={() => h.openPasoModal()} className="inline-flex items-center gap-2 rounded-xl border border-gray-500 bg-surface px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-surface-muted">
                            <Layers size={16} /> Paso
                        </button>
                        <button type="button" onClick={() => h.openSeccionModal(1)} className="inline-flex items-center gap-2 rounded-xl border border-gray-500 bg-surface px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-surface-muted">
                            <Layout size={16} /> Sección
                        </button>
                        <Button type="button" onClick={() => h.openFieldModal()}>
                            <Plus size={16} /> Campo
                        </Button>
                        <Button
                            type="button"
                            onClick={() => h.setPreviewMode(true)}
                            disabled={h.camposPreview.length === 0}
                            variant="preview"
                            className="gap-2 px-4 py-2.5 rounded-xl font-bold"
                        >
                            <Eye size={18} /> Vista Previa
                        </Button>
                        <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider hidden sm:inline ${
                                h.draftStatus === "saved" ? "text-emerald-600" :
                                h.draftStatus === "saving" ? "text-amber-600" :
                                h.draftStatus === "unsaved" ? "text-amber-600" : "text-gray-400"
                            }`}>
                                {h.draftStatus === "saved" && "✓ Borrador guardado"}
                                {h.draftStatus === "saving" && "⟳ Guardando..."}
                                {h.draftStatus === "unsaved" && "✎ Sin guardar"}
                            </span>
                            <Button
                                type="button"
                                onClick={h.saveSurvey}
                                disabled={h.saving || !h.encuestaNombre.trim()}
                            >
                                {h.saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                                {h.saving ? "Guardando..." : h.encuestaId ? "Guardar cambios" : "Crear encuesta"}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Encuesta info */}
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-gray-500 bg-surface p-6 shadow-sm">
                    <div className="flex-1 min-w-0 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-brand-dark/5 p-3">
                                <Eye size={22} className="text-brand-dark" />
                            </div>
                            <div className="flex-1">
                                <input
                                    value={h.encuestaNombre}
                                    onChange={(e) => h.setEncuestaNombre(e.target.value)}
                                    placeholder="Nombre de la encuesta"
                                    className="w-full border-none bg-transparent text-xl font-bold outline-none placeholder:text-muted-foreground/40"
                                />
                            </div>
                            <span className="shrink-0 rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                                v{h.encuestaVersion}
                            </span>
                        </div>
                        <textarea
                            value={h.encuestaDescripcion}
                            onChange={(e) => h.setEncuestaDescripcion(e.target.value)}
                            placeholder="Descripción de la encuesta (opcional)"
                            rows={2}
                            className="w-full resize-none border-none bg-transparent text-sm outline-none placeholder:text-muted-foreground/40"
                        />
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => h.setEncuestaActiva((prev) => !prev)}
                            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                                h.encuestaActiva
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                    : "border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100"
                            }`}
                        >
                            {h.encuestaActiva ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                            {h.encuestaActiva ? "Activa" : "Inactiva"}
                        </button>
                        <button
                            type="button"
                            onClick={() => h.setEncuestaVersion((prev) => prev + 1)}
                            className="flex items-center gap-2 rounded-xl border border-gray-500 bg-surface px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-surface-muted"
                        >
                            <Hash size={16} /> Versión +1
                        </button>
                    </div>
                </div>

                {/* Canvas */}
                {emptyCanvas ? (
                    <div className="rounded-3xl border border-dashed border-gray-500 bg-surface p-12 text-center shadow-sm">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-dark/5 text-brand-dark">
                            <Layers size={28} />
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tight text-foreground">Lienzo vacío</h2>
                        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
                            Empieza desde cero con Paso, Sección o Campo.
                        </p>
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
                            <Button type="button" onClick={() => h.openPasoModal()}>
                                <Layers size={16} /> Paso
                            </Button>
                            <button type="button" onClick={() => h.openSeccionModal(1)} className="inline-flex items-center gap-2 rounded-xl border border-gray-500 bg-surface px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-surface-muted">
                                <Layout size={16} /> Sección
                            </button>
                            <button type="button" onClick={() => h.openFieldModal()} className="inline-flex items-center gap-2 rounded-xl border border-gray-500 bg-surface px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-surface-muted">
                                <Plus size={16} /> Campo
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <DragDropContext onDragEnd={handleDragEnd}>
                            {h.displayPasos.map((pConfig) => (
                                <StepContainer
                                    key={`step-${pConfig.paso}`}
                                    pConfig={pConfig}
                                    campos={h.campos}
                                    secciones={h.secciones}

                                    onOpenPaso={() => {
                                        const idx = h.pasos.findIndex((p) => p.paso === pConfig.paso);
                                        h.openPasoModal(idx >= 0 ? idx : undefined);
                                    }}
                                    onDeletePaso={() => {
                                        const idx = h.pasos.findIndex((p) => p.paso === pConfig.paso);
                                        if (idx >= 0) h.setDeleteTarget({ type: "paso", index: idx });
                                        else sileo.error({ description: "Este paso virtual no puede eliminarse." });
                                    }}
                                    onOpenSeccion={(pasoNum, idx) => h.openSeccionModal(pasoNum, idx)}
                                    onDeleteSeccion={(idx) => h.setDeleteTarget({ type: "seccion", index: idx })}
                                    onEditCampo={(idx) => h.openFieldModal(idx, pConfig.paso)}
                                    onDeleteCampo={(idx) => h.setDeleteTarget({ type: "campo", index: idx })}
                                    ICONOS_DISPONIBLES={h.ICONOS_DISPONIBLES}
                                />
                            ))}
                        </DragDropContext>
                    </div>
                )}
            </div>

            {/* Modals */}
            <FieldModal
                isOpen={h.fieldModal}
                onClose={() => h.setFieldModal(false)}
                editId={h.fieldEditIdx !== null ? `campo-${h.fieldEditIdx}` : null}
                tipoForm={h.tipoForm}
                form={(() => {
                    const f = h.fieldForm;
                    return {
                        tipo_formulario: h.tipoForm,
                        nombre: f.key,
                        etiqueta: f.label,
                        tipo: f.type,
                        obligatorio: f.required ?? false,
                        opciones: f.options || [],
                        is_active: f.is_active !== false,
                        orden: f.orden || 1,
                        ancho: f.ancho || 12,
                        alto: f.alto || 1,
                        paso: f.paso || 1,
                        editable_por_usuario: f.editable_por_usuario !== false,
                        requiere_verificacion: f.requiere_verificacion === true,
                        placeholder: f.placeholder || "",
                        seccion: f.seccion || "",
                        descripcion: f.descripcion || "",
                    } as CampoDinamicoPayload;
                })()}
                setForm={(updater) => {
                    const prev = h.fieldForm;
                    const next = typeof updater === "function"
                        ? updater({
                            tipo_formulario: h.tipoForm,
                            nombre: prev.key,
                            etiqueta: prev.label,
                            tipo: prev.type,
                            obligatorio: prev.required ?? false,
                            opciones: prev.options || [],
                            is_active: prev.is_active !== false,
                            orden: prev.orden || 1,
                            ancho: prev.ancho || 12,
                            alto: prev.alto || 1,
                            paso: prev.paso || 1,
                            editable_por_usuario: prev.editable_por_usuario !== false,
                            requiere_verificacion: prev.requiere_verificacion === true,
                            placeholder: prev.placeholder || "",
                            seccion: prev.seccion || "",
                        } as CampoDinamicoPayload)
                        : (updater as CampoDinamicoPayload);
                    h.setFieldForm({
                        key: next.nombre,
                        label: next.etiqueta,
                        type: next.tipo,
                        required: next.obligatorio,
                        options: next.opciones,
                        is_active: next.is_active,
                        orden: next.orden,
                        ancho: next.ancho,
                        alto: next.alto,
                        paso: next.paso,
                        editable_por_usuario: next.editable_por_usuario,
                        requiere_verificacion: next.requiere_verificacion,
                        placeholder: next.placeholder,
                        seccion: next.seccion,
                        descripcion: next.descripcion || "",
                    });
                }}
                guardando={false}
                onSave={h.saveField}
                steps={h.pasos.map((p) => p.paso)}
                pasosConfig={h.pasos.map((p) => ({ id: `paso-${p.paso}`, paso: p.paso, tipo_formulario: h.tipoForm, titulo: p.titulo, descripcion: p.descripcion, icono: p.icono, is_active: p.is_active } as any))}
                secciones={h.secciones}
                tipos={h.TIPOS}
            />

            <PasoModal
                isOpen={h.pasoModal}
                onClose={() => h.setPasoModal(false)}
                pasoEditId={h.pasoEditIdx !== null ? `paso-${h.pasoEditIdx}` : null}
                pasoForm={{
                    paso: h.pasoForm.paso,
                    tipo_formulario: h.tipoForm,
                    titulo: h.pasoForm.titulo,
                    descripcion: h.pasoForm.descripcion || "",
                    icono: h.pasoForm.icono || "Layout",
                    is_active: h.pasoForm.is_active !== false,
                } as any}
                setPasoForm={(updater) => {
                    const next = typeof updater === "function"
                        ? updater(h.pasoForm as any)
                        : updater;
                    h.setPasoForm({
                        paso: next.paso,
                        titulo: next.titulo,
                        descripcion: next.descripcion,
                        icono: next.icono,
                        is_active: next.is_active,
                    });
                }}
                guardandoPaso={false}
                onSavePaso={h.savePaso}
                iconosDisponibles={h.ICONOS_DISPONIBLES}
            />

            <SeccionModal
                isOpen={h.seccionModal}
                onClose={() => h.setSeccionModal(false)}
                seccionEditId={h.seccionEditIdx !== null ? `seccion-${h.seccionEditIdx}` : null}
                seccionForm={{
                    tipo_formulario: h.seccionForm.tipo_formulario,
                    titulo: h.seccionForm.titulo,
                    paso: h.seccionForm.paso,
                    orden: h.seccionForm.orden,
                    is_active: h.seccionForm.is_active,
                }}
                setSeccionForm={(updater) => {
                    const next = typeof updater === "function"
                        ? updater({
                            tipo_formulario: h.seccionForm.tipo_formulario,
                            titulo: h.seccionForm.titulo,
                            paso: h.seccionForm.paso,
                            orden: h.seccionForm.orden,
                            is_active: h.seccionForm.is_active,
                        })
                        : updater;
                    h.setSeccionForm((prev) => ({
                        ...prev,
                        titulo: next.titulo,
                        paso: next.paso,
                        orden: next.orden,
                        is_active: next.is_active ?? true,
                    }));
                }}
                guardandoSeccion={false}
                onSaveSeccion={h.saveSeccion}
            />

            <ElimConfirmModal
                isOpen={!!h.deleteTarget}
                onClose={() => h.setDeleteTarget(null)}
                onConfirm={h.confirmDelete}
                title={`¿Eliminar ${h.deleteTarget?.type}?`}
                message={`Este ${h.deleteTarget?.type} se eliminará del builder.`}
            />

            <FormPreview
                isOpen={h.previewMode}
                onClose={() => h.setPreviewMode(false)}
                tipoForm={h.tipoForm}
                encuestaNombre={h.encuestaNombre}
                encuestaDescripcion={h.encuestaDescripcion}
                campos={camposDinamicos.filter((c) => c.is_active)}
                pasos={h.displayPasos.map((p) => ({
                    id: `paso-${p.paso}`,
                    paso: p.paso,
                    tipo_formulario: h.tipoForm,
                    titulo: p.titulo,
                    descripcion: p.descripcion || "",
                    icono: p.icono || "Layout",
                    is_active: p.is_active !== false,
                }))}
            />
        </AdminLayout>
    );
}

function StepContainer({
    pConfig, campos, secciones,
    onOpenPaso, onDeletePaso,
    onOpenSeccion, onDeleteSeccion,
    onEditCampo, onDeleteCampo, ICONOS_DISPONIBLES,
}: {
    pConfig: { paso: number; titulo: string; descripcion?: string; icono?: string; is_active?: boolean };
    campos: any[]; secciones: SeccionConfigItem[];
    onOpenPaso: () => void; onDeletePaso: () => void;
    onOpenSeccion: (pasoNum: number, idx?: number) => void;
    onDeleteSeccion: (idx: number) => void;
    onEditCampo: (idx: number) => void;
    onDeleteCampo: (idx: number) => void;
    ICONOS_DISPONIBLES: { name: string; Icon: React.ComponentType<{ size?: number }> }[];
}) {
    const seccionesDelPaso = secciones.filter((s) => s.paso === pConfig.paso).sort((a, b) => (a.orden || 0) - (b.orden || 0));
    const nombresSecciones = new Set(seccionesDelPaso.map((s) => s.titulo));
    const camposSinSeccion = campos.filter((c) => (c.paso || 1) === pConfig.paso && (!c.seccion || !nombresSecciones.has(c.seccion)));
    const seccionesIdxMap = useMemo(() => new Map(secciones.map((s, i) => [s, i])), [secciones]);
    const camposIdxMap = useMemo(() => new Map(campos.map((c, i) => [c, i])), [campos]);

    return (
        <div className="bg-panel-bg rounded-xl border border-gray-500 group/step scroll-mt-24">
            <div className="px-4 py-3 bg-gray-50/50 border-b flex flex-wrap gap-4 flex-col lg:flex-row items-start lg:items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="size-12 rounded-xl bg-white text-brand-dark flex items-center justify-center border shadow-sm group-hover/step:border-emerald-200 transition-colors">
                        {(() => {
                            const iconData = ICONOS_DISPONIBLES.find((i) => i.name === pConfig.icono);
                            const Icon = iconData ? iconData.Icon : Layout;
                            return <Icon size={24} />;
                        })()}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="rounded border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase text-brand-dark">Paso {pConfig.paso}</span>
                            <h3 className="text-lg font-black uppercase text-foreground">{pConfig.titulo || "General"}</h3>
                            <button type="button" onClick={onOpenPaso} className="p-1 text-muted-foreground transition-colors hover:text-brand-dark" title="Configurar paso">
                                <Edit2 size={14} />
                            </button>
                            <button type="button" onClick={onDeletePaso} className="p-1 text-muted-foreground transition-colors hover:text-red-500" title="Eliminar paso">
                                <Trash2 size={14} />
                            </button>
                        </div>
                        <p className="line-clamp-1 text-sm italic text-muted-foreground">{pConfig.descripcion || "Personaliza este paso."}</p>
                    </div>
                </div>
            </div>

            <div className="space-y-6 p-4">
                {seccionesDelPaso.map((sec, secIdx) => (
                    <div key={sec.id} className="space-y-4">
                        <div className="flex items-center justify-between border-l-4 border-blue-700 py-1 pl-4">
                            <h4 className="text-sm font-extrabold uppercase tracking-widest text-blue-800">{sec.titulo}</h4>
                            <div className="flex items-center gap-1">
                                <button type="button" onClick={() => onOpenSeccion(pConfig.paso, seccionesIdxMap.get(sec)!)} className="p-1 text-muted-foreground transition-colors hover:text-blue-600">
                                    <Edit2 size={14} />
                                </button>
                                <button type="button" onClick={() => onDeleteSeccion(seccionesIdxMap.get(sec)!)} className="p-1 text-muted-foreground transition-colors hover:text-red-600">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                        <Droppable droppableId={`seccion-${sec.id || secIdx}`} direction="vertical">
                            {(provided, snapshot) => (
                                <div ref={provided.innerRef} {...provided.droppableProps} className={`relative grid min-h-25 grid-cols-12 gap-4 rounded-2xl border-2 border-dashed p-4 transition-all duration-200 ${snapshot.isDraggingOver ? "border-blue-400 bg-blue-50/30 overflow-visible" : "border-gray-500 bg-gray-50/20 hover:border-emerald-100"}`}>
                                    {snapshot.isDraggingOver && (
                                        <div className="absolute inset-x-4 top-4 bottom-4 pointer-events-none rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/20 z-10" />
                                    )}
                                    {campos.filter((c) => c.seccion === sec.titulo && (c.paso || 1) === sec.paso).map((campo, idx) => {
                                        const realIdx = camposIdxMap.get(campo);
                                        if (realIdx === undefined) return null;
                                        return (
                                            <Draggable key={campo.id || `campo-dynamic-${idx}`} draggableId={String(campo.id)} index={idx}>
                                                {(dragProvided, dragSnap) => (
                                                    <m.div
                                                        ref={dragProvided.innerRef}
                                                        {...dragProvided.draggableProps}
                                                        initial={false}
                                                        animate={{ scale: 1, opacity: 1 }}
                                                        className={`transition-all duration-200 ${dragSnap.isDragging ? "z-50" : ""}`}
                                                        style={{
                                                            ...dragProvided.draggableProps.style,
                                                            gridColumn: `span ${campo.ancho || 12}`,
                                                            zIndex: dragSnap.isDragging ? 9999 : undefined,
                                                        }}
                                                    >
                                                        <CampoCard campo={campo} onEdit={() => onEditCampo(realIdx)} onDelete={() => onDeleteCampo(realIdx)} dragHandleProps={dragProvided.dragHandleProps} isDragging={dragSnap.isDragging} />
                                                    </m.div>
                                                )}
                                            </Draggable>
                                        );
                                    })}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>
                ))}

                {camposSinSeccion.length > 0 && (
                    <div className="space-y-4">
                        <div className="border-l-4 border-gray-300 py-1 pl-4">
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Campos sin sección específica</span>
                        </div>
                        <Droppable droppableId={`sin-seccion-${pConfig.paso}`} direction="vertical">
                            {(provided, snapshot) => (
                                <div ref={provided.innerRef} {...provided.droppableProps} className={`relative grid min-h-25 grid-cols-12 gap-4 rounded-2xl border-2 border-dashed p-4 transition-all duration-200 ${snapshot.isDraggingOver ? "border-emerald-300 bg-emerald-50/30 overflow-visible" : "border-gray-500 bg-gray-50/20 hover:border-emerald-100"}`}>
                                    {snapshot.isDraggingOver && (
                                        <div className="absolute inset-x-4 top-4 bottom-4 pointer-events-none rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50/20 z-10" />
                                    )}
                                    {camposSinSeccion.map((campo, idx) => {
                                        const realIdx = camposIdxMap.get(campo);
                                        if (realIdx === undefined) return null;
                                        return (
                                            <Draggable key={campo.id || `campo-dynamic-${idx}`} draggableId={String(campo.id)} index={idx}>
                                                {(dragProvided, dragSnap) => (
                                                    <m.div
                                                        ref={dragProvided.innerRef}
                                                        {...dragProvided.draggableProps}
                                                        initial={false}
                                                        animate={{ scale: 1, opacity: 1 }}
                                                        className={`transition-all duration-200 ${dragSnap.isDragging ? "z-50" : ""}`}
                                                        style={{
                                                            ...dragProvided.draggableProps.style,
                                                            gridColumn: `span ${campo.ancho || 12}`,
                                                            zIndex: dragSnap.isDragging ? 9999 : undefined,
                                                        }}
                                                    >
                                                        <CampoCard campo={campo} onEdit={() => onEditCampo(realIdx)} onDelete={() => onDeleteCampo(realIdx)} dragHandleProps={dragProvided.dragHandleProps} isDragging={dragSnap.isDragging} />
                                                    </m.div>
                                                )}
                                            </Draggable>
                                        );
                                    })}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>
                )}
            </div>
        </div>
    );
}

function CampoCard({ campo, onEdit, onDelete, dragHandleProps, isDragging }: { campo: any; onEdit: () => void; onDelete: () => void; dragHandleProps?: any; isDragging?: boolean }) {
    const Icon = (() => {
        const found = TIPOS.find((t) => t.value === campo.tipo);
        return found ? found.icon : Layout;
    })();

    return (
        <div className={`group relative p-4 rounded-xl border-2 bg-panel-bg transition-all ${
            isDragging ? "shadow-2xl border-[#18668F] scale-[1.02] ring-2 ring-[#18668F]/20" : "border-gray-500 hover:border-[#18668F]/20 hover:shadow-md"
        }`}>
            <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 bg-blue-50 rounded shrink-0">
                    <Icon size={16} className="text-[#18668F]" />
                </div>
                <span className="text-[13px] font-extrabold text-[#18668F] truncate uppercase tracking-tight">
                    {campo.etiqueta || <span className="italic text-gray-400">Sin etiqueta</span>}
                </span>
                {campo.obligatorio && <span className="text-red-500 text-xs animate-pulse font-black shrink-0">*</span>}
            </div>
            <div className="relative w-full rounded-xl px-4 flex items-center text-sm bg-gray-50 border-2 border-gray-500 h-11">
                <span className="text-gray-400 truncate italic">{campo.placeholder || "Sin placeholder..."}</span>
            </div>
            <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-all flex gap-1 z-20 scale-90 group-hover:scale-100">
                <div {...dragHandleProps} className="p-2 bg-gray-900 text-white rounded-lg shadow-lg cursor-grab active:cursor-grabbing hover:bg-gray-700 transition-colors"><GripVertical size={16} /></div>
                <button type="button" onClick={onEdit} className="p-1.5 bg-[#18668F] text-white rounded-lg shadow-lg hover:bg-blue-800 transition-colors"><Edit2 size={14} /></button>
                <button type="button" onClick={onDelete} className="p-1.5 bg-red-600 text-white rounded-lg shadow-lg hover:bg-red-700 transition-colors"><Trash2 size={14} /></button>
            </div>
        </div>
    );
}

export default function BuilderPage() {
    return (
        <Suspense fallback={
            <div className="p-8 flex flex-col items-center justify-center min-h-100">
                <Loader2 className="animate-spin text-brand-dark mb-4" size={40} />
                <p className="text-gray-500 font-medium">Iniciando builder de encuestas...</p>
            </div>
        }>
            <BuilderContent />
        </Suspense>
    );
}
