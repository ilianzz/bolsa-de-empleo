"use client";

// IMPORTACIONES
import { useReducer } from "react";
import api, { extractErrorMessage } from "@/lib/api";
import { ModalShell } from "@/components/ui/modal";
import { sileo } from "@/lib/sileo";
import { Lock } from "lucide-react";
import { Step, PasswordCriteria } from "./change-password/types";
import { ChangePasswordHeader } from "./change-password/ChangePasswordHeader";
import { ValidationStep } from "./change-password/ValidationStep";
import { ChangeStep } from "./change-password/ChangeStep";
import { SuccessStep } from "./change-password/SuccessStep";

// INTERFAZ
interface ChangePasswordModalProps {
    email: string;
    onSuccess: () => void;
    canClose?: boolean;
}

// ESTADO INICIAL
const initialState = {
    step: "validate" as Step,
    isLoading: false,
    showPasswords: {
        current: false,
        new: false,
        confirm: false
    },
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
};

// ACCIONES
type Action = 
    | { type: 'SET_STEP'; payload: Step }
    | { type: 'SET_LOADING'; payload: boolean }
    | { type: 'TOGGLE_PASSWORD'; payload: keyof typeof initialState.showPasswords }
    | { type: 'SET_PASSWORD'; field: 'currentPassword' | 'newPassword' | 'confirmPassword'; value: string }
    | { type: 'RESET' };

// REDUCER
function reducer(state: typeof initialState, action: Action): typeof initialState {
    switch (action.type) {
        case 'SET_STEP': return { ...state, step: action.payload };
        case 'SET_LOADING': return { ...state, isLoading: action.payload };
        case 'TOGGLE_PASSWORD': return { 
            ...state, 
            showPasswords: { ...state.showPasswords, [action.payload]: !state.showPasswords[action.payload] } 
        };
        case 'SET_PASSWORD': return { ...state, [action.field]: action.value };
        case 'RESET': return initialState;
        default: return state;
    }
}

// COMPONENTE PRINCIPAL
export default function ChangePasswordModal({ email, onSuccess, canClose = false }: ChangePasswordModalProps) {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { step, isLoading, showPasswords, currentPassword, newPassword, confirmPassword } = state;
    
    const passwordCriteria: PasswordCriteria = {
        minLength: newPassword.length >= 8,
        hasLower: /[a-z]/.test(newPassword),
        hasUpper: /[A-Z]/.test(newPassword),
        hasNumber: /\d/.test(newPassword),
        hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
        different: newPassword !== currentPassword
    };

    const isPasswordStrong = () => {
        return Object.values(passwordCriteria).every(criterion => criterion);
    };

    // VALIDAR CONTRASEÑA TEMPORAL
    const handleValidate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentPassword.trim()) return;

        dispatch({ type: 'SET_LOADING', payload: true });
        try {
            await api.post("auth/validate-password", {
                email,
                password: currentPassword,
            });
            
            dispatch({ type: 'SET_STEP', payload: "change" });
            sileo.success({ 
                title: "Identidad verificada",
                description: "Ahora puedes crear tu nueva contraseña" 
            });
        } catch (err: unknown) {
            sileo.error({ 
                title: "Error de verificación",
                description: extractErrorMessage(err) || "La contraseña temporal es incorrecta." 
            });
        } finally {
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    };

    // CAMBIAR CONTRASEÑA
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            sileo.error({ description: "Las contraseñas no coinciden." });
            return;
        }
        
        if (!isPasswordStrong()) {
            sileo.error({ 
                title: "Contraseña insegura",
                description: "La contraseña debe cumplir todos los criterios de seguridad." 
            });
            return;
        }
        // CAMBIAR CONTRASEÑA
        dispatch({ type: 'SET_LOADING', payload: true });
        try {
            await api.post("auth/change-password", {
                email,
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword,
            });
            
            dispatch({ type: 'SET_STEP', payload: "success" });
            sileo.success({ 
                title: "¡Contraseña actualizada!",
                description: "Tu contraseña ha sido cambiada exitosamente" 
            });
            
            setTimeout(() => {
                onSuccess();
            }, 2000);
            
        } catch (err: unknown) {
            const error = err as { response?: { data?: { message?: string } } };
            const detail = error.response?.data?.message || "Error al cambiar la contraseña.";
            sileo.error({ 
                title: "Error al cambiar contraseña",
                description: detail 
            });
        } finally {
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    };

    return (
        <ModalShell
            open={true}
            onClose={canClose ? onSuccess : () => {}}
            maxWidth="lg"
        >
            <ChangePasswordHeader step={step} canClose={canClose} onClose={onSuccess} />
            <div className="p-6">
                {step === "validate" && (
                    <ValidationStep
                        email={email}
                        currentPassword={currentPassword}
                        showPassword={showPasswords.current}
                        isLoading={isLoading}
                        onPasswordChange={(value) => dispatch({ type: 'SET_PASSWORD', field: 'currentPassword', value })}
                        onToggleVisibility={() => dispatch({ type: 'TOGGLE_PASSWORD', payload: 'current' })}
                        onSubmit={handleValidate}
                    />
                )}
                {step === "change" && (
                    <ChangeStep
                        newPassword={newPassword}
                        confirmPassword={confirmPassword}
                        showPasswords={showPasswords}
                        passwordCriteria={passwordCriteria}
                        isLoading={isLoading}
                        isPasswordStrong={isPasswordStrong()}
                        onPasswordChange={(field, value) => dispatch({ type: 'SET_PASSWORD', field, value })}
                        onToggleVisibility={(field) => dispatch({ type: 'TOGGLE_PASSWORD', payload: field })}
                        onBack={() => dispatch({ type: 'SET_STEP', payload: 'validate' })}
                        onSubmit={handleChangePassword}
                    />
                )}
                {step === "success" && (
                    <SuccessStep onContinue={onSuccess} />
                )}
            </div>
            {step !== "success" && (
                <div className="text-center">
                    <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                        <Lock size={10} /> Este proceso es obligatorio por tu seguridad
                    </p>
                </div>
            )}
        </ModalShell>
    );
}
