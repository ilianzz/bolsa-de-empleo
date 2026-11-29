// IMPORTACIONES
import React from "react";
import { CheckCircle2 } from "lucide-react";

// INTERFAZ
interface SuccessStepProps {
    onContinue: () => void;
}

// COMPONENTE PRINCIPAL
export const SuccessStep: React.FC<SuccessStepProps> = ({ onContinue }) => {
    return (
        <div className="text-center space-y-6 py-6 animate-in fade-in zoom-in-95 duration-500">
            {/* Contenedor de éxito */}
            <div className="size-20 mx-auto rounded-full flex items-center justify-center animate-pulse bg-primary-green/10">
                <CheckCircle2 size={40} className="text-primary-green" />
            </div>
            {/* Contenedor de información */}
            <div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">¡Contraseña actualizada con éxito!</h3>
                <p className="text-gray-600">Tu cuenta está ahora protegida con tu nueva contraseña segura.</p>
            </div>
            {/* Contenedor de botón */}
            <button
                type="button"
                onClick={onContinue}
                className="w-full py-3 px-4 font-bold text-white rounded-xl transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 shadow-lg bg-emerald-600 hover:bg-emerald-700"
            >
                Continuar a tu dashboard
            </button>
        </div>
    );
};
