"use client";

// IMPORTACIONES
import { useReducer } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Mail, KeyRound, Lock, ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { sileo } from "@/lib/sileo";
import api, { extractErrorMessage } from "@/lib/api";

// TIPOS
type Step = "email" | "code" | "password" | "success";

// ESTADO INICIAL
const initialState = {
    step: "email" as Step,
    isLoading: false,
    email: "",
    code: "",
    newPassword: "",
    confirmPassword: "",
};

// TIPOS
type State = typeof initialState;
type Action = 
    | { type: 'SET_STEP'; value: Step }
    | { type: 'SET_LOADING'; value: boolean }
    | { type: 'SET_EMAIL'; value: string }
    | { type: 'SET_CODE'; value: string }
    | { type: 'SET_NEW_PASSWORD'; value: string }
    | { type: 'SET_CONFIRM_PASSWORD'; value: string }
    | { type: 'RESET_CODE' };

// REDUCER
function reducer(state: State, action: Action): State {
    switch (action.type) {
        case 'SET_STEP': return { ...state, step: action.value };
        case 'SET_LOADING': return { ...state, isLoading: action.value };
        case 'SET_EMAIL': return { ...state, email: action.value };
        case 'SET_CODE': return { ...state, code: action.value };
        case 'SET_NEW_PASSWORD': return { ...state, newPassword: action.value };
        case 'SET_CONFIRM_PASSWORD': return { ...state, confirmPassword: action.value };
        case 'RESET_CODE': return { ...state, step: 'email', code: '' };
        default: return state;
    }
}

// COMPONENTE PRINCIPAL
export default function ForgotPasswordPage() {
    const router = useRouter();
    const [state, dispatch] = useReducer(reducer, initialState);
    const { step, isLoading, email, code, newPassword, confirmPassword } = state;

    // ── Paso 1: Solicitar código ──────────────────────────────────────────────
    const handleRequestCode = async (e: React.FormEvent) => {
        e.preventDefault();
        dispatch({ type: 'SET_LOADING', value: true });
        try {
            await api.post("auth/forgot-password", { email });
            dispatch({ type: 'SET_STEP', value: 'code' });
            sileo.success({ description: "¡Código enviado! Revisa tu correo electrónico." });
        } catch (err) {
            sileo.error({ description: extractErrorMessage(err) || "Error al enviar el correo. Intenta de nuevo." });
        } finally {
            dispatch({ type: 'SET_LOADING', value: false });
        }
    };

    // ── Paso 2: Ir a paso de contraseña ───────────────────────────
    const handleVerifyCode = (e: React.FormEvent) => {
        e.preventDefault();
        if (code.length === 6) {
            dispatch({ type: 'SET_STEP', value: 'password' });
        }
    };

    // ── Paso 3: Validar código almacenado y cambiar contraseña ───────────────────────────
    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            sileo.error({ description: "Las contraseñas no coinciden." });
            return;
        }
        if (newPassword.length < 8) {
            sileo.error({ description: "La contraseña debe tener al menos 8 caracteres." });
            return;
        }
        dispatch({ type: 'SET_LOADING', value: true });
        try {
            await api.post("auth/reset-password", {
                email,
                code: code.trim(),
                new_password: newPassword,
                confirm_password: confirmPassword,
            });
            dispatch({ type: 'SET_STEP', value: 'success' });
        } catch (err) {
            sileo.error({ description: extractErrorMessage(err) || "Código inválido o expirado." });
            dispatch({ type: 'SET_STEP', value: 'code' });
        } finally {
            dispatch({ type: 'SET_LOADING', value: false });
        }
    };
    // RETORNO DE VALORES
    return (
        <div className="min-h-screen bg-panel-bg flex flex-col items-center justify-start pt-16 md:pt-25 pb-12 px-4 sm:px-6 lg:px-8">

            {/* Título */}
            <div className="w-full max-w-md">
                <h2 className="mt-5 text-center text-3xl font-extrabold text-gray-900">
                    Recuperar contraseña
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    {step === "email" && "Ingresa tu correo para recibir un código de verificación"}
                    {step === "code" && "Ingresa el código que enviamos a tu correo"}
                    {step === "password" && "Escribe tu nueva contraseña"}
                    {step === "success" && "¡Proceso completado!"}
                </p>

                {/* Indicador de pasos */}
                {step !== "success" && (
                    <div className="flex gap-2 mt-4 px-4">
                        <div className={`flex-1 h-1 rounded-full transition-colors ${step === "email" || step === "code" || step === "password" ? "bg-primary-green" : "bg-gray-200"}`} />
                        <div className={`flex-1 h-1 rounded-full transition-colors ${step === "code" || step === "password" ? "bg-primary-green" : "bg-gray-200"}`} />
                        <div className={`flex-1 h-1 rounded-full transition-colors ${step === "password" ? "bg-primary-green" : "bg-gray-200"}`} />
                    </div>
                )}
            </div>

            {/* Card */}
            <div className="mt-8 w-full max-w-md">
                <div className="bg-panel-bg py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-gray-500">

                    {/* ── PASO 1: Email ── */}
                    {step === "email" && (
                        <form className="space-y-6" onSubmit={handleRequestCode}>
                            <p className="text-sm text-gray-500 leading-relaxed">
                                Te enviaremos un código de 6 dígitos a tu correo para que puedas crear una nueva contraseña.
                            </p>

                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                    Correo electrónico
                                </label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        disabled={isLoading}
                                        placeholder="tu@gmail.com"
                                        value={email}
                                        onChange={(e) => dispatch({ type: 'SET_EMAIL', value: e.target.value })}
                                        className="focus:ring-primary-green focus:border-primary-green block w-full pl-10 sm:text-sm border border-gray-500 rounded-md py-2 disabled:bg-gray-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            <div>
                                <button
                                    type="submit"
                                    disabled={isLoading || !email}
                                    className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-green hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <><Loader2 className="h-4 w-4 animate-spin" /> Enviando...</>
                                    ) : (
                                        "Enviar código de verificación"
                                    )}
                                </button>
                            </div>

                            <div className="text-center">
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-1 text-sm font-medium text-primary-green hover:text-green-600"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Volver al inicio de sesión
                                </Link>
                            </div>
                        </form>
                    )}

                    {/* ── PASO 2: Validar Código ── */}
                    {step === "code" && (
                        <form className="space-y-6" onSubmit={handleVerifyCode}>
                            <div className="rounded-md bg-blue-50 border border-blue-200 p-3">
                                <p className="text-sm text-blue-700">
                                    Código enviado a <strong>{email}</strong>. Expira en 15 minutos.
                                </p>
                            </div>

                            {/* Código */}
                            <div>
                                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2 text-center">
                                    Digita tu código de verificación
                                </label>
                                <div>
                                    <input
                                        id="code"
                                        type="text"
                                        value={code}
                                        onChange={(e) => dispatch({ type: 'SET_CODE', value: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                                        placeholder="000000"
                                        required
                                        maxLength={6}
                                        className="focus:ring-primary-green focus:border-primary-green block w-full sm:text-sm border-gray-500 rounded-md py-4 text-center text-4xl tracking-[0.5em] font-bold"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => dispatch({ type: 'RESET_CODE' })}
                                    className="flex-1 py-2 px-4 border border-gray-500 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green transition-colors"
                                >
                                    ← Atrás
                                </button>
                                <button
                                    type="submit"
                                    disabled={code.length < 6}
                                    className="flex-grow flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-green hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    Continuar →
                                </button>
                            </div>

                            <div className="text-center">
                                <button
                                    type="button"
                                    onClick={() => handleRequestCode({ preventDefault: () => { } } as React.FormEvent<Element>)}
                                    disabled={isLoading}
                                    className="text-sm text-gray-500 hover:text-primary-green transition-colors"
                                >
                                    ¿No recibiste el código? Reenviar
                                </button>
                            </div>
                        </form>
                    )}

                    {/* ── PASO 3: Nueva contraseña ── */}
                    {step === "password" && (
                        <form className="space-y-6" onSubmit={handleResetPassword}>

                            {/* Nueva contraseña */}
                            <div>
                                <label htmlFor="new-password" className="block text-sm font-medium text-gray-700">
                                    Nueva contraseña
                                </label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        id="new-password"
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => dispatch({ type: 'SET_NEW_PASSWORD', value: e.target.value })}
                                        placeholder="Mínimo 8 caracteres"
                                        required
                                        minLength={8}
                                        disabled={isLoading}
                                        className="focus:ring-primary-green focus:border-primary-green block w-full pl-10 sm:text-sm border-gray-500 rounded-md py-2 disabled:bg-gray-50"
                                    />
                                </div>
                            </div>

                            {/* Confirmar contraseña */}
                            <div>
                                <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700">
                                    Confirmar contraseña
                                </label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        id="confirm-password"
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => dispatch({ type: 'SET_CONFIRM_PASSWORD', value: e.target.value })}
                                        placeholder="Repite la contraseña"
                                        required
                                        disabled={isLoading}
                                        className="focus:ring-primary-green focus:border-primary-green block w-full pl-10 sm:text-sm border-gray-500 rounded-md py-2 disabled:bg-gray-50"
                                    />
                                </div>
                                {confirmPassword && newPassword !== confirmPassword && (
                                    <p className="mt-1 text-xs text-red-600">Las contraseñas no coinciden</p>
                                )}
                                {confirmPassword && newPassword === confirmPassword && newPassword.length >= 8 && (
                                    <p className="mt-1 text-xs text-green-600">✓ Las contraseñas coinciden</p>
                                )}
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => dispatch({ type: 'SET_STEP', value: 'code' })}
                                    className="flex-1 py-2 px-4 border border-gray-500 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green transition-colors"
                                >
                                    ← Atrás
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLoading || !newPassword || newPassword !== confirmPassword}
                                    className="flex-grow flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-green hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <><Loader2 className="h-4 w-4 animate-spin" /> Guardando...</>
                                    ) : (
                                        "Cambiar contraseña"
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* ── ÉXITO ── */}
                    {step === "success" && (
                        <div className="text-center space-y-5">
                            <div className="flex justify-center">
                                <div className="size-16 bg-green-100 rounded-full flex items-center justify-center">
                                    <CheckCircle className="size-8 text-green-600" />
                                </div>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">¡Contraseña actualizada!</h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    Tu contraseña ha sido restablecida correctamente. Ya puedes iniciar sesión.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => router.push("/login")}
                                className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-green hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-green transition-colors"
                            >
                                Ir al inicio de sesión
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
