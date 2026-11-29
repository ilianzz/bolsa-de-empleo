// IMPORTACIONES
import React from "react";
import { CheckCircle2, Key, EyeOff, Eye, Zap, RefreshCw, ArrowLeft, Loader2 } from "lucide-react";
import { PasswordCriteria } from "./types";
import { PasswordCriterion } from "./PasswordCriterion";

// INTERFAZ
interface ChangeStepProps {
    newPassword: string;
    confirmPassword: string;
    showPasswords: { new: boolean; confirm: boolean };
    passwordCriteria: PasswordCriteria;
    isLoading: boolean;
    isPasswordStrong: boolean;
    onPasswordChange: (field: 'newPassword' | 'confirmPassword', value: string) => void;
    onToggleVisibility: (field: 'new' | 'confirm') => void;
    onBack: () => void;
    onSubmit: (e: React.FormEvent) => void;
}

// COMPONENTE PRINCIPAL
export const ChangeStep: React.FC<ChangeStepProps> = ({
    newPassword,
    confirmPassword,
    showPasswords,
    passwordCriteria,
    isLoading,
    isPasswordStrong,
    onPasswordChange,
    onToggleVisibility,
    onBack,
    onSubmit
}) => {
    return (
        <div className="animate-in fade-in slide-in-from-right-3 duration-400">
            <div className="mb-6 flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
                <CheckCircle2 size={20} className="text-green-600 shrink-0" />
                <div>
                    <p className="text-sm font-semibold text-green-800">Identidad verificada correctamente</p>
                    <p className="text-xs text-green-700">Ahora puedes crear tu nueva contraseña segura.</p>
                </div>
            </div>
            {/* Contenedor de formulario */}
            <form onSubmit={onSubmit} className="space-y-5">
                <div>
                    <label htmlFor="new-password" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                        <Key size={16} /> Nueva contraseña
                    </label>
                    <div className="relative">
                        <input
                            id="new-password"
                            type={showPasswords.new ? "text" : "password"}
                            value={newPassword}
                            onChange={(e) => onPasswordChange('newPassword', e.target.value)}
                            placeholder="Crea una contraseña segura..."
                            required
                            className={`w-full px-4 py-3 pr-12 border rounded-xl focus:outline-none focus:ring-2 text-sm shadow-sm transition-all duration-200 ${isPasswordStrong ? 'border-primary-green' : 'border-gray-500'}`}
                        />
                        <button
                            type="button"
                            onClick={() => onToggleVisibility('new')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded transition-colors"
                        >
                            {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>
                {/* Contenedor de criterios de seguridad */}
                {newPassword && (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                        <p className="text-xs font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <Zap size={12} /> Criterios de seguridad:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <PasswordCriterion met={passwordCriteria.minLength} text="Mínimo 8 caracteres" />
                            <PasswordCriterion met={passwordCriteria.hasUpper} text="Una mayúscula (A-Z)" />
                            <PasswordCriterion met={passwordCriteria.hasLower} text="Una minúscula (a-z)" />
                            <PasswordCriterion met={passwordCriteria.hasNumber} text="Un número (0-9)" />
                            <PasswordCriterion met={passwordCriteria.hasSpecial} text="Un carácter especial (!@#...)" />
                            <PasswordCriterion met={passwordCriteria.different} text="Diferente a la temporal" />
                        </div>
                    </div>
                )}
                {/* Contenedor de confirmación de contraseña */}
                <div>
                    <label htmlFor="confirm-password" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                        <RefreshCw size={16} /> Confirmar nueva contraseña
                    </label>
                    <div className="relative">
                        <input
                            id="confirm-password"
                            type={showPasswords.confirm ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => onPasswordChange('confirmPassword', e.target.value)}
                            placeholder="Repite la nueva contraseña..."
                            required
                            className={`w-full px-4 py-3 pr-12 border rounded-xl focus:outline-none focus:ring-2 text-sm shadow-sm transition-all duration-200 ${confirmPassword && newPassword === confirmPassword ? 'border-primary-green' : confirmPassword && newPassword !== confirmPassword ? 'border-red-500' : 'border-gray-500'}`}
                        />
                        <button
                            type="button"
                            onClick={() => onToggleVisibility('confirm')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded transition-colors"
                        >
                            {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>
                
                <div className="flex gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onBack}
                        className="flex-1 py-3 px-4 border border-gray-500 hover:bg-gray-50 text-gray-700 font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
                    >
                        <ArrowLeft size={18} /> Atrás
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading || !isPasswordStrong || newPassword !== confirmPassword}
                        className="flex-2 py-3 px-4 font-bold text-white rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center gap-2 shadow-lg bg-emerald-600 hover:bg-emerald-700"
                    >
                        {isLoading ? <><Loader2 size={18} className="animate-spin" /> Guardando...</> : <><CheckCircle2 size={18} /> Guardar contraseña</>}
                    </button>
                </div>
            </form>
        </div>
    );
};
