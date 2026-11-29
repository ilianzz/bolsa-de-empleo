"use client";

// Hooks importados
import { useFormState, useDynamicFields } from "./hooks/useFormState";
import { useEgresadoForm } from "./hooks/useEgresadoForm";
import { useEmpresaForm } from "./hooks/useEmpresaForm";
import { useFormValidation } from "./hooks/useFormValidation";
import { useAutoSave, clearSavedData } from "@/hooks/useAutoSave";
import { useCallback, useEffect } from "react";

// ========== 主 Hook ==========
export function useRegisterForm() {
    // Estado de página
    const { page, dispatchPage } = useFormState();
    const { currentStep, selectedRole, isSubmitting, submitSuccess, errors, camposVerificados } = page;

    // Campos dinámicos
    const { dynamicFields, pasosConfig, steps, totalSteps } = useDynamicFields(selectedRole);
    const isLastStep = currentStep === totalSteps;

    // Hooks específicos por rol
    const egresado = useEgresadoForm(page, dispatchPage);
    const empresa = useEmpresaForm(page, dispatchPage);
    const { validateStep } = useFormValidation();

    // Auto-save para egresado
    useAutoSave({
        key: "egresado",
        data: egresado.formData,
        enabled: selectedRole === "egresado" && !submitSuccess,
        onRestore: (savedData) => {
            egresado.handleFormDataBulkChange(savedData);
        },
    });

    // Auto-save para empresa
    useAutoSave({
        key: "empresa",
        data: empresa.empresaData,
        enabled: selectedRole === "empresa" && !submitSuccess,
        onRestore: (savedData) => {
            // Restaurar datos de empresa
            Object.entries(savedData).forEach(([key, value]) => {
                if (key !== "datosAdicionales") {
                    empresa.handleEmpresaChange({
                        target: { name: key, value, type: "text" },
                    } as React.ChangeEvent<HTMLInputElement>);
                }
            });
        },
    });

    // Limpiar auto-save al enviar exitosamente
    useEffect(() => {
        if (submitSuccess) {
            if (selectedRole === "egresado") clearSavedData("egresado");
            if (selectedRole === "empresa") clearSavedData("empresa");
        }
    }, [submitSuccess, selectedRole]);

    // Validación y navegación
    const nextStep = useCallback(() => {
        const validationErrors = validateStep({
            currentStep,
            selectedRole,
            dynamicFields,
            formData: egresado.formData,
            empresaData: empresa.empresaData,
        });

        if (Object.keys(validationErrors).length > 0) {
            dispatchPage({ type: "SET_ERRORS", errors: validationErrors });
            return;
        }

        if (currentStep < totalSteps) {
            dispatchPage({ type: "SET_STEP", step: currentStep + 1 });
        } else {
            if (selectedRole === "egresado") egresado.submitForm();
            else empresa.submitEmpresaForm();
        }
    }, [currentStep, selectedRole, totalSteps, dynamicFields, egresado.formData, empresa.empresaData, validateStep, dispatchPage, egresado.submitForm, empresa.submitEmpresaForm]);

    const prevStep = useCallback(() => {
        if (currentStep > 1) dispatchPage({ type: "SET_STEP", step: currentStep - 1 });
    }, [currentStep, dispatchPage]);

    // Retorno
    return {
        dispatchPage,
        currentStep,
        selectedRole,
        isSubmitting,
        submitSuccess,
        errors,
        camposVerificados,
        formData: egresado.formData,
        empresaData: empresa.empresaData,
        handleChange: egresado.handleChange,
        handleEmpresaChange: empresa.handleEmpresaChange,
        handleFileChange: egresado.handleFileChange,
        removeFile: egresado.removeFile,
        handleFormDataBulkChange: egresado.handleFormDataBulkChange,
        handleHabilidadKeyDown: egresado.handleHabilidadKeyDown,
        nextStep,
        prevStep,
        submitForm: egresado.submitForm,
        submitEmpresaForm: empresa.submitEmpresaForm,
        dynamicFields,
        handleDynamicChange: empresa.handleDynamicChange,
        pasosConfig,
        totalSteps,
        isLastStep,
        steps,
    };
}
