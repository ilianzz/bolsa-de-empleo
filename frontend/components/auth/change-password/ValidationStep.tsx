// IMPORTACIONES
import React from "react";
import { AlertTriangle, Mail, Lock, EyeOff, Eye, Shield, ArrowRight, Loader2 } from "lucide-react";

// INTERFAZ
interface ValidationStepProps {
    email: string;
    currentPassword: string;
    showPassword: boolean;
    isLoading: boolean;
    onPasswordChange: (value: string) => void;
    onToggleVisibility: () => void;
    onSubmit: (e: React.FormEvent) => void;
}

// COMPONENTE PRINCIPAL
export const ValidationStep: React.FC<ValidationStepProps> = ({
    email,
    currentPassword,
    showPassword,
    isLoading,
    onPasswordChange,
    onToggleVisibility,
    onSubmit
}) => {
    return (
        <div className="animate-in fade-in slide-in-from-right-3 duration-400">
            {/* Contenedor de alerta */}
            <div className="mb-6 flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <AlertTriangle size={20} className="text-amber-600 shrink-0" />
                <div>
                    <p className="text-sm font-semibold text-amber-800">Cambio de contraseña requerido</p>
                    <p className="text-xs text-amber-700">Por seguridad, debes cambiar tu contraseña temporal inicial.</p>
                </div>
            </div>
            {/* Contenedor de formulario */}
            <form onSubmit={onSubmit} className="space-y-5">
                <div>
                    <label htmlFor="email-field" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                        <Mail size={16} /> Correo electrónico
                    </label>
                    <input
                        id="email-field"
                        type="email"
                        value={email}
                        disabled
                        className="w-full px-4 py-3 border border-gray-500 rounded-xl bg-gray-50 text-gray-600 text-sm shadow-sm"
                    />
                </div>
                {/* Contenedor de contraseña temporal */}
                <div>
                    <label htmlFor="current-password" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                        <Lock size={16} /> Contraseña temporal
                    </label>
                    <div className="relative">
                        <input
                            id="current-password"
                            type={showPassword ? "text" : "password"}
                            value={currentPassword}
                            onChange={(e) => onPasswordChange(e.target.value)}
                            placeholder="Ingresa la contraseña que recibiste por correo"
                            required
                            className={`w-full px-4 py-3 pr-12 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-blue text-sm shadow-sm transition-all duration-200 ${currentPassword ? 'border-primary-blue' : 'border-gray-500'}`}
                        />
                        <button
                            type="button"
                            onClick={onToggleVisibility}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded transition-colors"
                        >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>
                {/* Contenedor de botón */}
                <button
                    type="submit"
                    disabled={isLoading || !currentPassword}
                    className="w-full py-4 font-bold text-white rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center gap-2 shadow-lg bg-emerald-600 hover:bg-emerald-700"
                >
                    {isLoading ? <><Loader2 size={20} className="animate-spin" /> Verificando...</> : <><Shield size={20} /> Verificar identidad <ArrowRight size={20} /></>}
                </button>
            </form>
        </div>
    );
};
