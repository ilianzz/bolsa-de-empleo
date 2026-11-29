"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import { empresaAdminApi } from "@/lib/admin/empresas";
import { campoDinamicoApi, CampoDinamicoItem, EmpresaAdminItem, PasoConfigItem, SeccionConfigItem } from "@/lib/adminApi";
import { ModalShell } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";

interface CrearEmpresaModalProps {
    onClose: () => void;
    onCreada: () => void;
    empresa?: EmpresaAdminItem | null;
}

export function CrearEmpresaModal({ onClose, onCreada, empresa }: CrearEmpresaModalProps) {
    const [dynamicFields, setDynamicFields] = useState<CampoDinamicoItem[]>([]);
    const [pasosConfig, setPasosConfig] = useState<PasoConfigItem[]>([]);
    const [seccionesConfig, setSeccionesConfig] = useState<SeccionConfigItem[]>([]);
    const [formValues, setFormValues] = useState<Record<string, unknown>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [guardando, setGuardando] = useState(false);
    const [cargandoCampos, setCargandoCampos] = useState(true);

    const buildInitialValues = useCallback((empresaData: EmpresaAdminItem) => {
        const extraData = {
            ...((empresaData as unknown as Record<string, unknown>).datos_adicionales as Record<string, unknown> || {}),
            ...(empresaData.campos_dinamicos || {}),
        };

        return {
            ...extraData,
            razon_social: empresaData.razon_social || "",
            nit: empresaData.nit || "",
            email_contacto: empresaData.email_contacto || String(extraData.email_contacto || extraData.email || ""),
            nombre_contacto: empresaData.nombre_contacto || String(extraData.nombre_contacto || ""),
            cargo_contacto: empresaData.cargo_contacto || String(extraData.cargo_contacto || ""),
            telefono: empresaData.telefono || String(extraData.telefono || ""),
            ciudad: empresaData.ciudad || String(extraData.ciudad || ""),
            departamento: empresaData.departamento || String(extraData.departamento || ""),
            descripcion: empresaData.descripcion || String(extraData.descripcion || ""),
        };
    }, []);

    useEffect(() => {
        campoDinamicoApi.obtenerConfiguracion("company").then((configuracion) => {
            const config = configuracion as {
                campos?: CampoDinamicoItem[];
                pasos?: PasoConfigItem[];
                secciones?: SeccionConfigItem[];
            };

            const campos = Array.isArray(config.campos) ? config.campos : [];
            const pasos = Array.isArray(config.pasos) ? config.pasos : [];
            const secciones = Array.isArray(config.secciones) ? config.secciones : [];

            const activos = campos
                .filter((c) => c.is_active && c.nombre !== "sector")
                .map((c) => {
                    if (c.nombre === "cargo_contacto") {
                        return { ...c, editable_por_usuario: true };
                    }
                    if (c.nombre === "telefono") {
                        return { ...c, tipo: "number", placeholder: "3201234567" };
                    }
                    return c;
                });
            setDynamicFields(activos);
            setPasosConfig(pasos);
            setSeccionesConfig(secciones);

            if (empresa) {
                setFormValues(buildInitialValues(empresa));
            }
        }).catch(() => {}).finally(() => setCargandoCampos(false));
    }, [buildInitialValues, empresa]);

    const handleDynamicChange = useCallback((name: string, value: unknown) => {
        setFormValues((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => {
            if (prev[name]) {
                const rest = { ...prev };
                delete rest[name];
                return rest;
            }
            return prev;
        });
    }, []);

    const validar = (): boolean => {
        const errs: Record<string, string> = {};
        const razonSocial = String(formValues.razon_social || "").trim();
        const nit = String(formValues.nit || "").trim();
        const email = String(formValues.email_contacto || formValues.email || "").trim();
        if (!razonSocial) errs.razon_social = "La razón social es obligatoria";
        if (!nit) errs.nit = "El NIT es obligatorio";
        if (!email) errs.email_contacto = "El email de contacto es obligatorio";
        setErrors(errs);
        if (Object.keys(errs).length > 0) {
            sileo.warning({ description: "Completa los campos obligatorios antes de guardar." });
        }
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async () => {
        if (!validar()) return;
        setGuardando(true);
        try {
            const payload = { ...formValues };
            if (!payload.email_contacto && payload.email) {
                payload.email_contacto = payload.email;
            }
            if (empresa) {
                await empresaAdminApi.actualizar(empresa.id, payload);
                sileo.success({ description: "Empresa actualizada exitosamente." });
            } else {
                await empresaAdminApi.crear(payload);
                sileo.success({
                    description: "Empresa creada con estado Aprobada. La contraseña de acceso es el NIT registrado.",
                });
            }
            onCreada();
            onClose();
        } catch (e) {
            const msg = extractErrorMessage(e) || "Error al guardar la empresa.";
            sileo.error({ description: msg });
            setErrors({ _general: msg });
        } finally {
            setGuardando(false);
        }
    };

    const isEditing = !!empresa;
    const sortedPasos = [...pasosConfig].sort((a, b) => a.paso - b.paso);
    const visiblePasos = sortedPasos.length > 0
        ? sortedPasos
        : [{ id: "step-1", paso: 1, titulo: "Información general", descripcion: "", tipo_formulario: "company" as const }];

    return (
        <ModalShell
            open={true}
            onClose={onClose}
            title={isEditing ? "Editar Empresa" : "Nueva Empresa"}
            maxWidth="8xl"
            footer={
                <div className="flex justify-end gap-2 w-full">
                    <button type="button" onClick={onClose}
                        className="cursor-pointer px-4 py-2 text-xs rounded-lg border border-gray-500 text-gray-600 hover:bg-white transition-colors">
                        Cancelar
                    </button>
                    <Button type="button" onClick={handleSubmit}
                        disabled={guardando || cargandoCampos}
                        className="text-xs">
                        {guardando && <Loader2 size={12} className="animate-spin" />}
                        {isEditing ? "Guardar Cambios" : "Crear Empresa"}
                    </Button>
                </div>
            }
        >
            {errors._general && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                    {errors._general}
                </div>
            )}
            {cargandoCampos ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="animate-spin text-gray-400" />
                </div>
            ) : (
                <div className="space-y-10">
                    {visiblePasos.map((paso) => {
                        const pasoFields = dynamicFields
                            .filter((campo) => campo.is_active && campo.paso === paso.paso)
                            .sort((a, b) => a.orden - b.orden);
                        const camposDelPaso = dynamicFields.filter((campo) => campo.paso === paso.paso);
                        const seccionesDelPaso = seccionesConfig
                            .filter((seccion) => seccion.paso === paso.paso)
                            .sort((a, b) => a.orden - b.orden);
                        const tieneSecciones = seccionesDelPaso.length > 0;

                        if (pasoFields.length === 0 && camposDelPaso.length === 0) {
                            return null;
                        }

                        return (
                            <section key={paso.id} className="space-y-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#18668f] text-white font-black shadow-sm shadow-[#18668f]/20">
                                        {paso.paso}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="inline-flex items-center rounded-full border border-[#18668f]/15 bg-[#18668f]/8 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.24em] text-[#18668f]">
                                            Paso {paso.paso}
                                        </p>
                                        <h3 className="mt-2 text-xl font-black uppercase tracking-tight text-gray-900">
                                            {paso.titulo}
                                        </h3>
                                        {paso.descripcion && (
                                            <p className="mt-1 text-sm font-medium italic text-gray-500">
                                                {paso.descripcion}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-5 rounded-2xl border border-gray-200 bg-gray-50/60 p-4 sm:p-6">
                                    {tieneSecciones && (
                                        <div className="space-y-5">
                                            {seccionesDelPaso.map((seccion) => {
                                                const camposSeccion = pasoFields.filter((campo) => campo.seccion === seccion.titulo);
                                                if (camposSeccion.length === 0) return null;

                                                return (
                                                    <div
                                                        key={seccion.id}
                                                        className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm"
                                                    >
                                                        <div className="flex items-start gap-3 border-l-4 border-[#18668f] pl-3">
                                                            <div className="min-w-0 flex-1">
                                                                <h4 className="text-sm font-black uppercase tracking-wider text-gray-800">
                                                                    {seccion.titulo}
                                                                </h4>
                                                            </div>
                                                        </div>
                                                        <DynamicFieldRenderer fields={camposSeccion} values={formValues} onChange={handleDynamicChange} errors={errors} />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {pasoFields.some((campo) => !campo.seccion) && (
                                        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm">
                                            <DynamicFieldRenderer fields={pasoFields.filter((campo) => !campo.seccion)} values={formValues} onChange={handleDynamicChange} errors={errors} />
                                        </div>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}
        </ModalShell>
    );
}
