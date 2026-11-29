// IMPORTACIONES
import React from "react";
import { Shield, Key, CheckCircle2 } from "lucide-react";
import { Step } from "./types";

// INTERFAZ
interface ChangePasswordHeaderProps {
    step: Step;
    onClose?: () => void;
    canClose: boolean;
}

// COMPONENTE PRINCIPAL
export const ChangePasswordHeader: React.FC<ChangePasswordHeaderProps> = ({ step, onClose, canClose }) => {
    return (
        <div 
            className="relative overflow-hidden text-white bg-gradient-to-br from-primary-blue to-brand-dark"
        >
            {/* Contenedor de fondo */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-4 right-4 size-32 rounded-full border-4 border-white/20" />
                <div className="absolute -top-8 -right-8 size-24 rounded-full border-2 border-white/10" />
            </div>

            <div className="relative p-6">
                {/* Contenedor de información */}
                <div className="flex items-center gap-4 mb-4">
                    <div className="size-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        {step === "validate" && <Shield size={24} />}
                        {step === "change" && <Key size={24} />}
                        {step === "success" && <CheckCircle2 size={24} />}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold">
                            {step === "validate" && "Verificación de Identidad"}
                            {step === "change" && "Nueva Contrase\u00f1a"}
                            {step === "success" && "\u00a1Contrase\u00f1a Actualizada!"}
                        </h2>
                        <p className="text-sm text-white/80">
                            {step === "validate" && "Confirma tu identidad para continuar"}
                            {step === "change" && "Crea una contrase\u00f1a segura"}
                            {step === "success" && "Tu cuenta est\u00e1 ahora protegida"}
                        </p>
                    </div>
                </div>

                {/* Contenedor de progreso */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <div className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${step === "validate" || step === "change" || step === "success" ? "bg-white shadow-lg" : "bg-white/30"}`} />
                        <div className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${step === "change" || step === "success" ? "bg-white shadow-lg" : "bg-white/30"}`} />
                        <div className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${step === "success" ? "bg-white shadow-lg" : "bg-white/30"}`} />
                    </div>
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Verificar</span>
                        <span>Cambiar</span>
                        <span>Completar</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
