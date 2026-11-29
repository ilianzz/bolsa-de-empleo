"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import { encuestaAdminApi, EncuestaCampoConfig, EncuestaDefinicionItem, EncuestaPasoConfig, SeccionConfigItem } from "@/lib/adminApi";
import { TIPOS, ICONOS_DISPONIBLES } from "../../../campos-dinamicos/constants";
import { useEncuestaDraft } from "@/hooks/useEncuestaDraft";

const emptyField: EncuestaCampoConfig = {
    key: "", label: "", type: "text", required: false, options: [],
    placeholder: "", descripcion: "", ancho: 12, alto: 1, orden: 0, paso: 1,
    seccion: "", is_active: true, editable_por_usuario: true, requiere_verificacion: false,
};

export function useEncuestasBuilder() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const encuestaId = searchParams.get("id");
    const rolParam = searchParams.get("rol") || "egresado";
    const rolDestino = rolParam === "empresa" ? "empresa" : "egresado";

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [encuestaNombre, setEncuestaNombre] = useState("");
    const [encuestaDescripcion, setEncuestaDescripcion] = useState("");
    const [encuestaActiva, setEncuestaActiva] = useState(true);
    const [encuestaVersion, setEncuestaVersion] = useState(1);
    const [pasos, setPasos] = useState<EncuestaPasoConfig[]>([]);
    const [campos, setCampos] = useState<EncuestaCampoConfig[]>([]);
    const [secciones, setSecciones] = useState<SeccionConfigItem[]>([]);
    const [previewMode, setPreviewMode] = useState(false);

    const [fieldModal, setFieldModal] = useState(false);
    const [fieldEditIdx, setFieldEditIdx] = useState<number | null>(null);
    const [fieldForm, setFieldForm] = useState<EncuestaCampoConfig>({ ...emptyField });

    const [pasoModal, setPasoModal] = useState(false);
    const [pasoEditIdx, setPasoEditIdx] = useState<number | null>(null);
    const [pasoForm, setPasoForm] = useState<EncuestaPasoConfig>({ paso: 1, titulo: "", descripcion: "", icono: "Layout", is_active: true });

    const [seccionModal, setSeccionModal] = useState(false);
    const [seccionEditIdx, setSeccionEditIdx] = useState<number | null>(null);
    const [seccionForm, setSeccionForm] = useState<SeccionConfigItem>({ id: "", tipo_formulario: "graduate_survey", titulo: "", paso: 1, orden: 1, is_active: true });

    const [deleteTarget, setDeleteTarget] = useState<{ type: "campo" | "seccion" | "paso"; index: number } | null>(null);

    const draft = useEncuestaDraft({
        encuestaId, rolDestino, enabled: !loading,
        nombre: encuestaNombre, descripcion: encuestaDescripcion,
        activa: encuestaActiva, version: encuestaVersion,
        pasos, campos, secciones,
    });

    const { getSavedDraft, clearDraft } = draft;

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                if (encuestaId) {
                    // Check for existing draft first
                    const savedDraft = getSavedDraft();
                    if (savedDraft && savedDraft.encuestaId === encuestaId) {
                        const restore = window.confirm(
                            "Se encontró un borrador guardado de esta encuesta. ¿Deseas restaurarlo?\n\n" +
                            `Guardado: ${new Date(savedDraft.savedAt).toLocaleString("es-CO")}\n\n` +
                            "Selecciona 'Aceptar' para restaurar el borrador o 'Cancelar' para descartarlo."
                        );
                        if (restore) {
                            setEncuestaNombre(savedDraft.nombre);
                            setEncuestaDescripcion(savedDraft.descripcion || "");
                            setEncuestaActiva(savedDraft.activa);
                            setEncuestaVersion(savedDraft.version);
                            setPasos(savedDraft.pasos || []);
                            setCampos(savedDraft.campos.length > 0 ? savedDraft.campos : []);
                            setSecciones(savedDraft.secciones || []);
                            return;
                        } else {
                            clearDraft();
                        }
                    }

                    const items = await encuestaAdminApi.listar(rolDestino);
                    const item = items.find((i) => i.id === encuestaId);
                    if (!item) {
                        sileo.error({ description: "Encuesta no encontrada." });
                        router.replace(`/dashboard/admin/encuestas/${rolDestino === "empresa" ? "empresas" : "egresados"}`);
                        return;
                    }
                    setEncuestaNombre(item.nombre);
                    setEncuestaDescripcion(item.descripcion || "");
                    setEncuestaActiva(item.activa);
                    setEncuestaVersion(item.version);
                    setPasos(item.pasos || []);
                    setCampos(item.campos.length > 0 ? item.campos : []);
                    setSecciones(item.secciones || []);
                } else {
                    // Check draft for a new survey
                    const savedDraft = getSavedDraft();
                    if (savedDraft && !savedDraft.encuestaId) {
                        const restore = window.confirm(
                            "Se encontró un borrador de una encuesta nueva. ¿Deseas restaurarlo?\n\n" +
                            `Título: "${savedDraft.nombre || "Sin título"}"\n` +
                            `Guardado: ${new Date(savedDraft.savedAt).toLocaleString("es-CO")}\n\n` +
                            "Selecciona 'Aceptar' para restaurar el borrador o 'Cancelar' para descartarlo."
                        );
                        if (restore) {
                            setEncuestaNombre(savedDraft.nombre);
                            setEncuestaDescripcion(savedDraft.descripcion || "");
                            setEncuestaActiva(savedDraft.activa);
                            setEncuestaVersion(savedDraft.version);
                            setPasos(savedDraft.pasos || []);
                            setCampos(savedDraft.campos.length > 0 ? savedDraft.campos : []);
                            setSecciones(savedDraft.secciones || []);
                            return;
                        } else {
                            clearDraft();
                        }
                    }
                }
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [encuestaId, rolDestino, router, getSavedDraft, clearDraft]);

    const tipoForm: "graduate_survey" | "employer_survey" = rolDestino === "empresa" ? "employer_survey" : "graduate_survey";

    const displayPasos = useMemo(() => {
        const fromCampos = Array.from(new Set(campos.map((c) => c.paso || 1)));
        const fromPasos = pasos.map((p) => p.paso);
        const all = Array.from(new Set([...fromPasos, ...fromCampos])).sort((a, b) => a - b);
        return all.map((stepNum) => {
            const real = pasos.find((p) => p.paso === stepNum);
            return real || { paso: stepNum, titulo: "Información General", descripcion: "", icono: "Layout" as const, is_active: true };
        });
    }, [campos, pasos]);

    const camposPreview = useMemo(() => campos.filter((c) => c.is_active !== false), [campos]);

    const buildPayload = useCallback(() => ({
        nombre: encuestaNombre.trim(),
        rol_destino: rolDestino,
        descripcion: encuestaDescripcion.trim() || null,
        pasos,
        campos,
        secciones,
        activa: encuestaActiva,
        version: encuestaVersion,
    }), [encuestaNombre, encuestaDescripcion, pasos, campos, secciones, encuestaActiva, encuestaVersion, rolDestino]);

    const saveSurvey = useCallback(async () => {
        if (!encuestaNombre.trim()) {
            sileo.error({ description: "El nombre de la encuesta es obligatorio." });
            return;
        }
        setSaving(true);
        try {
            const payload = buildPayload();
            if (encuestaId) {
                    await encuestaAdminApi.actualizar(encuestaId, payload);
                    clearDraft();
                    sileo.success({ description: "Encuesta actualizada correctamente." });
                } else {
                    const created = await encuestaAdminApi.crear(payload);
                    clearDraft();
                router.replace(`/dashboard/admin/encuestas/builder?id=${created.id}&rol=${rolDestino}`);
                sileo.success({ description: "Encuesta creada correctamente." });
            }
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "No se pudo guardar la encuesta." });
        } finally {
            setSaving(false);
        }
    }, [encuestaNombre, buildPayload, encuestaId, rolDestino, router, draft]);

    const openFieldModal = useCallback((idx?: number, pasoInicial?: number) => {
        if (idx !== undefined && idx >= 0 && idx < campos.length) {
            setFieldEditIdx(idx);
            setFieldForm({ ...campos[idx] });
        } else {
            setFieldEditIdx(null);
            setFieldForm({
                ...emptyField,
                paso: pasoInicial ?? (pasos.length > 0 ? pasos[0].paso : 1),
                orden: campos.length > 0 ? Math.max(...campos.map((c) => c.orden || 0)) + 1 : 1,
            });
        }
        setFieldModal(true);
    }, [campos, pasos]);

    const saveField = async () => {
        if (!fieldForm.key.trim() || !fieldForm.label.trim()) {
            sileo.error({ description: "La clave y etiqueta del campo son obligatorias." });
            return;
        }
        if (fieldEditIdx !== null && fieldEditIdx >= 0 && fieldEditIdx < campos.length) {
            setCampos((prev) => prev.map((c, i) => (i === fieldEditIdx ? { ...fieldForm } : c)));
        } else {
            setCampos((prev) => [...prev, { ...fieldForm }]);
        }
        setFieldModal(false);
        setFieldEditIdx(null);
    };

    const openPasoModal = useCallback((idx?: number) => {
        if (idx !== undefined && idx >= 0 && idx < pasos.length) {
            setPasoEditIdx(idx);
            setPasoForm({ ...pasos[idx] });
        } else {
            setPasoEditIdx(null);
            const maxPaso = displayPasos.length > 0 ? Math.max(...displayPasos.map((p) => p.paso)) : 0;
            setPasoForm({ paso: maxPaso + 1, titulo: "", descripcion: "", icono: "Layout", is_active: true });
        }
        setPasoModal(true);
    }, [pasos, displayPasos]);

    const savePaso = async () => {
        if (!pasoForm.titulo.trim()) {
            sileo.error({ description: "El título del paso es obligatorio." });
            return;
        }
        if (pasoEditIdx !== null && pasoEditIdx >= 0 && pasoEditIdx < pasos.length) {
            setPasos((prev) => prev.map((p, i) => (i === pasoEditIdx ? { ...pasoForm } : p)));
        } else {
            setPasos((prev) => [...prev, { ...pasoForm }]);
        }
        setPasoModal(false);
        setPasoEditIdx(null);
    };

    const openSeccionModal = useCallback((pasoNum: number, idx?: number) => {
        if (idx !== undefined && idx >= 0 && idx < secciones.length) {
            setSeccionEditIdx(idx);
            setSeccionForm({ ...secciones[idx] });
        } else {
            setSeccionEditIdx(null);
            const delPaso = secciones.filter((s) => s.paso === pasoNum);
            setSeccionForm({
                id: `temp-${Date.now()}`,
                tipo_formulario: tipoForm,
                titulo: "",
                paso: pasoNum,
                orden: delPaso.length > 0 ? Math.max(...delPaso.map((s) => s.orden)) + 1 : 1,
                is_active: true,
            });
        }
        setSeccionModal(true);
    }, [secciones, tipoForm]);

    const saveSeccion = async () => {
        if (!seccionForm.titulo.trim()) {
            sileo.error({ description: "El título de la sección es obligatorio." });
            return;
        }
        if (seccionEditIdx !== null && seccionEditIdx >= 0 && seccionEditIdx < secciones.length) {
            setSecciones((prev) => prev.map((s, i) => (i === seccionEditIdx ? { ...seccionForm } : s)));
        } else {
            setSecciones((prev) => [...prev, { ...seccionForm }]);
        }
        setSeccionModal(false);
        setSeccionEditIdx(null);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        if (deleteTarget.type === "campo") {
            setCampos((prev) => prev.filter((_, i) => i !== deleteTarget.index));
        } else if (deleteTarget.type === "paso") {
            setPasos((prev) => prev.filter((_, i) => i !== deleteTarget.index));
        } else if (deleteTarget.type === "seccion") {
            setSecciones((prev) => prev.filter((_, i) => i !== deleteTarget.index));
        }
        setDeleteTarget(null);
    };

    return {
        loading, saving, encuestaNombre, setEncuestaNombre,
        encuestaDescripcion, setEncuestaDescripcion,
        encuestaActiva, setEncuestaActiva,
        encuestaVersion, setEncuestaVersion,
        pasos, setPasos,
        campos, setCampos,
        secciones, setSecciones,
        previewMode, setPreviewMode,
        displayPasos, camposPreview,
        fieldModal, fieldEditIdx, fieldForm, setFieldForm,
        pasoModal, pasoEditIdx, pasoForm, setPasoForm,
        seccionModal, seccionEditIdx, seccionForm, setSeccionForm,
        deleteTarget, setDeleteTarget,
        tipoForm, rolDestino, encuestaId,
        TIPOS, ICONOS_DISPONIBLES,
        openFieldModal, saveField, setFieldModal,
        openPasoModal, savePaso, setPasoModal,
        openSeccionModal, saveSeccion, setSeccionModal,
        confirmDelete, saveSurvey, router,
        draftStatus: draft.status,
    };
}
