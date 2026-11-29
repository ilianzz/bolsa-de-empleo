"use client";

import React, { useEffect, useState } from "react";
import type { EmpresaFormData } from "./types";
import { CampoDinamicoItem, categoriaApi } from "@/lib/adminApi";
import type { CategoriaItem } from "@/lib/adminApi";
import DynamicFieldRenderer from "./DynamicFieldRenderer";
import RegisterHelpBox from "./RegisterHelpBox";
import { ShieldCheck } from "lucide-react";

interface EmpresaStepProps {
    step: number;
    formData: EmpresaFormData;
    errors: Record<string, string>;
    dynamicFields: CampoDinamicoItem[];
    onDynamicChange: (name: string, value: unknown) => void;
}

export default function EmpresaStep({ step, formData, errors, dynamicFields, onDynamicChange }: EmpresaStepProps) {

    const [categorias, setCategorias] = useState<CategoriaItem[]>([]);

    useEffect(() => {
        categoriaApi.listarPublicas().then((d) => setCategorias(Array.isArray(d) ? d : [])).catch(() => setCategorias([]));
    }, []);

    const stepFields = dynamicFields
        .filter(f => f.paso === step)
        .filter(f => f.nombre !== "email_contacto")
        .map(f => {
            if (f.nombre === "sector" && Array.isArray(categorias) && categorias.length > 0) {
                return { ...f, opciones: (Array.isArray(categorias) ? categorias : []).map(c => c.nombre) };
            }
            if (f.nombre === "cargo_contacto") {
                return { ...f, editable_por_usuario: true };
            }
            return f;
        });

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">

            <div className="bg-white rounded-3xl">
                <DynamicFieldRenderer
                    fields={stepFields}
                    values={{
                        ...(() => {
                            const { datosAdicionales, ...rest } = formData;
                            return rest;
                        })(),
                        ...formData.datosAdicionales
                    }}
                    onChange={onDynamicChange}
                    errors={errors}
                />
            </div>

            {step === 1 && (
                <RegisterHelpBox
                    icon={ShieldCheck}
                    variant="warning"
                    title={"Validación de Seguridad"}
                    content={"Al registrarte como empresa, un administrador revisará tus datos antes de activar tu cuenta para garantizar la seguridad de nuestros egresados."}
                />
            )}
        </div>
    );
}
