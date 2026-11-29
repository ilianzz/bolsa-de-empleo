"use client";

import { RegisterFormData, EmpresaFormData } from "@/components/register/types";
import { CampoDinamicoItem } from "@/lib/adminApi";
import { TIPOS_DOCUMENTO } from "@/components/register/constants";

// ========== TIPOS ==========
interface ValidateParams {
    currentStep: number;
    selectedRole: "egresado" | "empresa" | null;
    dynamicFields: CampoDinamicoItem[];
    formData: RegisterFormData;
    empresaData: EmpresaFormData;
}

// ========== HOOK ==========
export function useFormValidation() {
    const validateStep = ({
        currentStep,
        selectedRole,
        dynamicFields,
        formData,
        empresaData,
    }: ValidateParams): Record<string, string> => {
        const newErrors: Record<string, string> = {};
        const isEgresado = selectedRole === "egresado";

        const currentStepFields = dynamicFields.filter((f) => f.paso === currentStep);

        const ROOT_FIELDS = [
            "nombre", "apellido", "nombres", "apellidos",
            "tipo_documento", "tipoDocumento", "numero_documento", "numeroDocumento",
            "email", "celular", "razon_social", "nit", "sector",
            "nombre_contacto", "cargo_contacto", "telefono",
        ];

        const rootFieldsSet = new Set(ROOT_FIELDS);
        currentStepFields.forEach((field) => {
            const isRootField = rootFieldsSet.has(field.nombre);
            const val = isEgresado
                ? isRootField
                    ? (formData as unknown as Record<string, unknown>)[field.nombre]
                    : formData.datosAdicionales[field.nombre]
                : isRootField
                    ? (empresaData as unknown as Record<string, unknown>)[field.nombre]
                    : empresaData.datosAdicionales[field.nombre];

            if (field.obligatorio) {
                if (val === undefined || val === null || (typeof val === "string" && !val.trim())) {
                    newErrors[field.nombre] = `${field.etiqueta} es requerido`;
                }
            }

            if (val && typeof val === "string") {
                if (field.nombre === "email") {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(val)) {
                        newErrors.email = "Correo electrónico inválido";
                    }
                }

                if (field.nombre === "numeroDocumento") {
                    const config = (TIPOS_DOCUMENTO as Record<string, { pattern: RegExp; alphanumeric?: boolean }>)[formData.tipoDocumento];
                    if (config && !config.pattern.test(val)) {
                        newErrors.numeroDocumento = config.alphanumeric ? "Formato inválido" : "Solo números";
                    }
                }

                if (field.nombre === "celular" || field.nombre === "telefono") {
                    if (!/^\d{7,15}$/.test(val.replace(/\s/g, ""))) {
                        newErrors[field.nombre] = "Número de teléfono inválido";
                    }
                }

                if (field.nombre === "nit" && !/^\d+$/.test(val.replace(/[-.]/g, ""))) {
                    newErrors.nit = "NIT inválido (solo números)";
                }
            }
        });

        return newErrors;
    };

    return { validateStep };
}
