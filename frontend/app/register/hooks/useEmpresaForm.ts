"use client";

import React from "react";
import { useState } from "react";
import api, { extractErrorMessage } from "@/lib/api";
import { sileo } from "@/lib/sileo";
import { EmpresaFormData } from "@/components/register/types";
import { CampoDinamicoItem } from "@/lib/adminApi";
import type { PageState, PageAction } from "./useFormState";

// ========== HOOK ==========
export function useEmpresaForm(page: PageState, dispatchPage: React.Dispatch<PageAction>) {
    const [empresaData, setEmpresaData] = useState<EmpresaFormData>({
        email: "",
        razon_social: "",
        nit: "",
        sector: "",
        nombre_contacto: "",
        cargo_contacto: "",
        telefono: "",
        datosAdicionales: {},
    });

    const handleEmpresaChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setEmpresaData((prev) => ({ ...prev, [name]: value }));
        if (page.errors[name]) dispatchPage({ type: "CLEAR_ERROR", field: name });
    };

    const handleDynamicChange = (name: string, value: unknown) => {
        const FIELD_MAPPING: Record<string, string> = {
            razon_social: "razon_social",
            nombre_contacto: "nombre_contacto",
            cargo_contacto: "cargo_contacto",
            email_contacto: "email_contacto",
        };

        const ROOT_FIELDS_EMPRESA = ["email", "razon_social", "nit", "sector", "nombre_contacto", "cargo_contacto", "telefono"];

        const normalizedField = FIELD_MAPPING[name] || name;
        const isRootField = ROOT_FIELDS_EMPRESA.includes(name);

        if (isRootField) {
            setEmpresaData((prev) => ({ ...prev, [name]: value as string }));
        } else {
            setEmpresaData((prev) => ({
                ...prev,
                datosAdicionales: { ...prev.datosAdicionales, [name]: value },
            }));
        }

        if (page.errors[name]) dispatchPage({ type: "CLEAR_ERROR", field: name });
        if (page.errors[normalizedField]) dispatchPage({ type: "CLEAR_ERROR", field: normalizedField });
    };

    const submitEmpresaForm = async () => {
        dispatchPage({ type: "SET_SUBMITTING", value: true });

        const formDataToSend = new FormData();
        formDataToSend.append("email", empresaData.email);
        formDataToSend.append("razon_social", empresaData.razon_social);
        formDataToSend.append("nit", empresaData.nit);
        if (empresaData.sector) formDataToSend.append("sector", empresaData.sector);
        formDataToSend.append("nombre_contacto", empresaData.nombre_contacto);
        if (empresaData.cargo_contacto) formDataToSend.append("cargo_contacto", empresaData.cargo_contacto);
        if (empresaData.telefono) formDataToSend.append("telefono", empresaData.telefono);
        formDataToSend.append("datos_adicionales", JSON.stringify(empresaData.datosAdicionales || {}));

        try {
            await api.post("auth/register/empresa", formDataToSend);
            sileo.success({ description: "Empresa registrada exitosamente. Espera la aprobación del administrador." });
            dispatchPage({ type: "SET_SUCCESS" });
            window.dispatchEvent(new CustomEvent('badges-update'));
        } catch (error: unknown) {
            const msg = extractErrorMessage(error) || "Error al registrar empresa";
            sileo.error({ description: msg });
        } finally {
            dispatchPage({ type: "SET_SUBMITTING", value: false });
        }
    };

    return {
        empresaData,
        handleEmpresaChange,
        handleDynamicChange,
        submitEmpresaForm,
    };
}
