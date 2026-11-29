"use client";

import React from "react";
import { useState } from "react";
import api from "@/lib/api";
import { sileo } from "@/lib/sileo";
import { RegisterFormData } from "@/components/register/types";
import { TIPOS_DOCUMENTO } from "@/components/register/constants";
import type { PageState, PageAction } from "./useFormState";

// ========== HOOK ==========
export function useEgresadoForm(page: PageState, dispatchPage: React.Dispatch<PageAction>) {
    const [formData, setFormData] = useState<RegisterFormData>({
        nombres: "",
        apellidos: "",
        email: "",
        tipoDocumento: "CC",
        numeroDocumento: "",
        celular: "",
        nivelEstudio: "",
        tituloObtenido: "",
        institucionGraduacion: "UniPutumayo",
        fechaGraduacion: "",
        experienciaAnios: "0",
        experienciaMeses: "0",
        usarAnios: false,
        usarMeses: false,
        resumenProfesional: "",
        idiomas: [],
        habilidades: [],
        infografia: null,
        aceptaTratamientoDatos: false,
        aceptaTerminosCondiciones: false,
        datosAdicionales: {},
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === "checkbox") {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData((prev) => ({ ...prev, [name]: checked }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }
        if (page.errors[name]) dispatchPage({ type: "CLEAR_ERROR", field: name });
        if (page.camposVerificados[name]) dispatchPage({ type: "SET_CAMPO_VERIFICADO", campo: name, verificado: false });
    };

    const handleFormDataBulkChange = (updates: Partial<RegisterFormData>) => {
        setFormData((prev) => ({ ...prev, ...updates }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            if (file.size > 3.4 * 1024 * 1024) {
                sileo.error({ description: "El archivo no debe exceder los 3.4 MB." });
                return;
            }
            setFormData((prev) => ({ ...prev, infografia: file }));
            if (page.errors.infografia) dispatchPage({ type: "CLEAR_ERROR", field: "infografia" });
        }
    };

    const removeFile = () => setFormData((prev) => ({ ...prev, infografia: null }));

    const handleHabilidadKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
        }
    };

    const submitForm = async () => {
        dispatchPage({ type: "SET_SUBMITTING", value: true });

        try {
            const formDataToSend = new FormData();
            formDataToSend.append("nombre", formData.nombres);
            formDataToSend.append("apellidos", formData.apellidos);
            formDataToSend.append("email", formData.email);
            formDataToSend.append("tipo_documento", formData.tipoDocumento);
            formDataToSend.append("numero_documento", formData.numeroDocumento);
            formDataToSend.append("celular", formData.celular);

            const anios = formData.usarAnios ? parseInt(formData.experienciaAnios) || 0 : 0;
            const meses = formData.usarMeses ? parseInt(formData.experienciaMeses) || 0 : 0;
            const totalMeses = anios * 12 + meses;
            formDataToSend.append("experiencia_anios", "0");
            formDataToSend.append("experiencia_meses", totalMeses.toString());

            formDataToSend.append("resumen_profesional", formData.resumenProfesional);
            formDataToSend.append("idiomas", JSON.stringify(formData.idiomas));
            formDataToSend.append("habilidades_tags", JSON.stringify(formData.habilidades));
            formDataToSend.append("datos_adicionales", JSON.stringify(formData.datosAdicionales));
            formDataToSend.append("acepta_tratamiento_datos", String(!!formData.aceptaTratamientoDatos));
            formDataToSend.append("acepta_terminos", String(!!formData.aceptaTerminosCondiciones));

            if (formData.infografia) {
                formDataToSend.append("cv_documento", formData.infografia);
            }

            await api.post("auth/register/egresado", formDataToSend, {
                headers: { "Content-Type": undefined },
            });

            dispatchPage({ type: "SET_SUCCESS" });
            window.dispatchEvent(new CustomEvent('badges-update'));
        } catch (error: unknown) {
            const axiosError = error as { response?: { data?: Record<string, unknown> } };
            const data = axiosError.response?.data;

            let msg = "";
            if (data?.message) {
                if (typeof data.message === "string") {
                    msg = data.message;
                } else if (typeof data.message === "object" && data.message !== null && "message" in data.message) {
                    msg = String(data.message.message) || JSON.stringify(data.message);
                } else {
                    msg = JSON.stringify(data.message);
                }
            }
            if (!msg && data?.detail) {
                msg = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
            }
            if (!msg || msg === "{}" || msg === "null") {
                msg = "Error al registrar. Por favor verifica los datos e intenta de nuevo.";
            }

            sileo.error({ description: msg });
        } finally {
            dispatchPage({ type: "SET_SUBMITTING", value: false });
        }
    };

    return {
        formData,
        handleChange,
        handleFormDataBulkChange,
        handleFileChange,
        removeFile,
        handleHabilidadKeyDown,
        submitForm,
    };
}
