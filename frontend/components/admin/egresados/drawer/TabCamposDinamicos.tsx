"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Tag, Pencil, Save, Loader2, X } from "lucide-react";
import { CampoDinamicoItem } from "@/lib/adminApi";
import { EgresadoPerfilCompletoResponse } from "@/lib/admin/types";
import { sileo } from "@/lib/sileo";
import api from "@/lib/api";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";

const ROOT_FIELDS = new Set([
    "nombre",
    "apellido",
    "tipo_documento",
    "numero_documento",
    "email",
    "celular",
    "foto_perfil",
    "linkedin",
]);

function getCampoValue(d: EgresadoPerfilCompletoResponse, nombre: string): unknown {
    const datosExtra = d.datos_extra || {};
    const flat = (d as Record<string, unknown>)[nombre];
    if (datosExtra[nombre] !== undefined && datosExtra[nombre] !== null) return datosExtra[nombre];
    if (flat !== undefined && flat !== null) return flat;
    return "";
}

function buildDraftValues(d: EgresadoPerfilCompletoResponse, campos: CampoDinamicoItem[]): Record<string, unknown> {
    const draft: Record<string, unknown> = {};
    campos.forEach((campo) => {
        draft[campo.nombre] = getCampoValue(d, campo.nombre);
    });
    return draft;
}

export function TabCamposDinamicos({ d, campos, egresadoId }: { d: EgresadoPerfilCompletoResponse; campos: CampoDinamicoItem[]; egresadoId: string }) {
    const [editando, setEditando] = useState(false);
    const [valores, setValores] = useState<Record<string, unknown>>(() => buildDraftValues(d, campos.filter((c) => c.is_active)));
    const [guardando, setGuardando] = useState(false);

    const camposAdm = useMemo(() => (
        campos
            .filter((c) => c.is_active)
            .map((c) => ({
                ...c,
                editable_por_usuario: ROOT_FIELDS.has(c.nombre) ? false : c.editable_por_usuario,
            }))
    ), [campos]);

    // Reset form when d or camposAdm change by using a key on the renderer
    const formKey = `${d.id}-${camposAdm.map(c => c.nombre).join(',')}`;

    const getValor = (nombre: string): unknown => valores[nombre] !== undefined ? valores[nombre] : getCampoValue(d, nombre);

    const guardar = async () => {
        setGuardando(true);
        try {
            const payload: Record<string, unknown> = {};
            camposAdm
                .filter((campo) => campo.editable_por_usuario !== false)
                .forEach((campo) => {
                    payload[campo.nombre] = valores[campo.nombre] ?? getValor(campo.nombre);
                });

            await api.patch(`/admin/egresados/${egresadoId}/campos-dinamicos`, payload);
            sileo.success({ description: "Campo actualizado." });
            setEditando(false);
        } catch {
            sileo.error({ description: "Error al guardar el campo." });
        } finally {
            setGuardando(false);
        }
    };

    if (camposAdm.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-gray-300">
                <Tag size={32} className="mb-2" />
                <p className="text-sm text-gray-400 text-center">
                    No hay campos adicionales configurados.<br />
                    <span className="text-[10px]">Ve a <strong>Campos</strong> para crear campos para egresados.</span>
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-[10px] text-gray-400">
                    Estos campos son configurados por el administrador. El modo edición solo habilita los valores editables.
                </p>
                {!editando ? (
                    <button
                        type="button"
                        onClick={() => setEditando(true)}
                        className="inline-flex items-center gap-2 rounded-lg border border-brand-dark/20 px-3 py-1.5 text-xs font-semibold text-brand-dark hover:bg-brand-dark/5 transition"
                    >
                        <Pencil size={13} /> Editar
                    </button>
                ) : (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => { setEditando(false); setValores(buildDraftValues(d, camposAdm)); }}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-500 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted transition"
                        >
                            <X size={13} /> Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={guardar}
                            disabled={guardando}
                            className="inline-flex items-center gap-2 rounded-lg bg-brand-dark px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004536] disabled:opacity-50 transition"
                        >
                            {guardando ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Guardar
                        </button>
                    </div>
                )}
            </div>

            <DynamicFieldRenderer
                key={formKey}
                fields={camposAdm}
                values={valores}
                onChange={(name, value) => setValores((prev) => ({ ...prev, [name]: value }))}
                showLabels={true}
                readOnly={!editando}
            />
        </div>
    );
}
