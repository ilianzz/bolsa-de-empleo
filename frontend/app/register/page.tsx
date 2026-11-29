"use client";

import Link from "next/link";
import {
    GraduationCap,
    ArrowLeft,
    ArrowRight,
    CheckCircle,
    Loader2,
    Building2,
} from "lucide-react";
import { type ReactNode, useState, useCallback } from "react";

import { useRegisterForm } from "./useRegisterForm";
import RoleSelector from "@/components/register/RoleSelector";
import EmpresaStep from "@/components/register/EmpresaStep";
import EgresadoStep1 from "@/components/register/EgresadoStep1";
import SuccessScreen from "@/components/register/SuccessScreen";

type Role = "egresado" | "empresa";

function RegisterHeader({ selectedRole }: { selectedRole: Role | null }) {
    const description = !selectedRole
        ? "Selecciona tu perfil para comenzar el proceso de vinculación."
        : selectedRole === "egresado"
            ? "Completa tu perfil profesional para acceder a ofertas exclusivas."
            : "Vincula tu empresa para encontrar el mejor talento UniPutumayo.";

    return (
        <div className="text-center mb-8">
            <h2 className="text-gray-900 text-3xl md:text-4xl font-extrabold tracking-tight leading-none">
                {!selectedRole ? "Únete a nuestra Comunidad" : selectedRole === "egresado" ? "Registro de Egresado" : "Registro de Empresa"}
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto mt-3">
                {description}
            </p>
        </div>
    );
}

function RoleHeader({
    role,
    onBack,
}: {
    role: Role;
    onBack: () => void;
}) {
    const isEgresado = role === "egresado";

    return (
        <div className="flex items-center justify-between border-b pb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                {isEgresado ? (
                    <GraduationCap className="text-primary-green" />
                ) : (
                    <Building2 className="text-primary-green" />
                )}
                {isEgresado ? "Registro de Egresado" : "Registro de Empresa"}
            </h2>

            <button
                type="button"
                onClick={onBack}
                className="text-sm text-gray-500 hover:text-primary-green flex items-center gap-1 transition-colors"
            >
                <ArrowLeft size={16} />
                {"Cambiar rol"}
            </button>
        </div>
    );
}

function NavigationButtons({
    currentStep,
    isLastStep,
    isSubmitting,
    onPrev,
    onNext,
}: {
    currentStep: number;
    isLastStep: boolean;
    isSubmitting: boolean;
    onPrev: () => void;
    onNext: () => void;
}) {

    if (isLastStep) {
        return (
            <div className="flex justify-end pt-5">
                <button
                    type="button"
                    onClick={onNext}
                    disabled={isSubmitting}
                    className="inline-flex items-center px-6 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-dark hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-dark disabled:opacity-50 transition-colors"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="animate-spin mr-2 h-4 w-4" />
                            {"Registrando..."}
                        </>
                    ) : (
                        <>
                            {"Registrarse"}
                            <CheckCircle className="ml-2 h-4 w-4" />
                        </>
                    )}
                </button>
            </div>
        );
    }

    return (
        <div className="flex justify-between pt-5">
            {currentStep > 1 ? (
                <button
                    type="button"
                    onClick={onPrev}
                    disabled={isSubmitting}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green disabled:opacity-50 transition-colors"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {"Atras"}
                </button>
            ) : (
                <span />
            )}

            <button
                type="button"
                onClick={onNext}
                disabled={isSubmitting}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-green hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green disabled:opacity-50 transition-colors"
            >
                {"Siguiente"}
                <ArrowRight className="ml-2 h-4 w-4" />
            </button>
        </div>
    );
}

export default function RegisterPage() {
    const {
        dispatchPage,
        currentStep,
        selectedRole,
        isSubmitting,
        submitSuccess,
        errors,
        camposVerificados,
        formData,
        empresaData,
        handleFormDataBulkChange,
        nextStep,
        prevStep,
        dynamicFields,
        handleDynamicChange,
        isLastStep,
    } = useRegisterForm();

    const handleSelectRole = (role: Role | null) =>
        dispatchPage({ type: "SET_ROLE", role });

    const [isSolicitudRegistro, setIsSolicitudRegistro] = useState(false);

    const handleVerificado = (campo: string, verificado: boolean) =>
        dispatchPage({ type: "SET_CAMPO_VERIFICADO", campo, verificado });

    const handleRegistroExitoso = useCallback(() => {
        setIsSolicitudRegistro(true);
        dispatchPage({ type: "SET_SUCCESS" });
    }, [dispatchPage]);

    if (submitSuccess) {
        return <SuccessScreen selectedRole={selectedRole} empresaData={empresaData} isSolicitud={isSolicitudRegistro} />;
    }

    let content: ReactNode;

    if (!selectedRole) {
        content = <RoleSelector onSelectRole={handleSelectRole} />;
    } else {
        content = (
            <div className="space-y-6">
                <RoleHeader role={selectedRole} onBack={() => handleSelectRole(null)} />

                {selectedRole === "egresado" ? (
                    <EgresadoStep1
                        formData={formData}
                        errors={errors}
                        camposVerificados={camposVerificados}
                        onFormDataChange={handleFormDataBulkChange}
                        onVerificado={handleVerificado}
                        onRegistroExitoso={handleRegistroExitoso}
                    />
                ) : (
                    <>
                        <EmpresaStep
                            step={currentStep}
                            formData={empresaData}
                            errors={errors}
                            dynamicFields={dynamicFields}
                            onDynamicChange={handleDynamicChange}
                        />
                        <NavigationButtons
                            currentStep={currentStep}
                            isLastStep={isLastStep}
                            isSubmitting={isSubmitting}
                            onPrev={prevStep}
                            onNext={nextStep}
                        />
                    </>
                )}

                <div className="mt-4 text-center">
                    <p className="text-sm text-gray-500">
                        {"¿Ya tienes cuenta? Inicia sesion aqui".includes("? ") ? (
                            <>
                                {"¿Ya tienes cuenta? Inicia sesion aqui".split("? ")[0]}?{" "}
                                <Link
                                    href="/login?rol=egresado"
                                    className="font-medium text-primary-green hover:text-green-600 transition-colors"
                                >
                                    {"¿Ya tienes cuenta? Inicia sesion aqui".split("? ")[1]}
                                </Link>
                            </>
                        ) : (
                            <Link
                                href="/login?rol=egresado"
                                className="font-medium text-primary-green hover:text-green-600 transition-colors"
                            >
                                {"¿Ya tienes cuenta? Inicia sesion aqui"}
                            </Link>
                        )}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-gray-50 flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8">
            <div className="w-full max-w-5xl mx-auto">
                <RegisterHeader selectedRole={selectedRole} />

                <div className="bg-white py-8 px-4 shadow-xl sm:rounded-2xl sm:px-8 border border-gray-500 min-h-[31.25rem] flex flex-col justify-center">
                    {content}
                </div>
            </div>
        </main>
    );
}
