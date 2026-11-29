"use client";

// IMPORTACIONES
import { useEffect, useReducer, use } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

// TIPOS
type VerifyState =
    | { status: "loading" }
    | { status: "success"; email: string }
    | { status: "error"; message: string };

type VerifyAction =
    | { type: "SUCCESS"; email: string }
    | { type: "ERROR"; message: string };

// REDUCER
function verifyReducer(_state: VerifyState, action: VerifyAction): VerifyState {
    switch (action.type) {
        case "SUCCESS": return { status: "success", email: action.email };
        case "ERROR": return { status: "error", message: action.message };
    }
}
// COMPONENTE PRINCIPAL
function VerifyAccountContent({ token }: { token: string | undefined }) {
    const router = useRouter();
    const [state, dispatch] = useReducer(verifyReducer, { status: "loading" });

    // VERIFICAR CUENTA
    useEffect(() => {
        if (!token) {
            dispatch({ type: "ERROR", message: "Token de verificación no encontrado en la URL." });
            return;
        }
        // VERIFICAR CUENTA
        const verifyAccount = async () => {
            try {
                const response = await api.post("auth/verify-account", { token });
                if (response.data) {
                    dispatch({ type: "SUCCESS", email: response.data.email || "" });
                }
            } catch (error) {
                const err = error as { response?: { data?: Record<string, any> }; request?: unknown };
                console.error("Error en verificación:", err);

                let message = "Token de verificación inválido o expirado";

                if (err.response?.data) {
                    const data = err.response.data;
                    if (typeof data.message === 'string') {
                        message = data.message;
                    } else if (data.message?.message) {
                        message = data.message.message;
                    } else if (typeof data.detail === 'string') {
                        message = data.detail;
                    } else if (data.detail?.message) {
                        message = data.detail.message;
                    }
                } else if (err.request) {
                    message = "Error de conexión. Verifica que el backend esté ejecutándose.";
                } else {
                    message = "Error al verificar la cuenta. Por favor intenta nuevamente.";
                }

                dispatch({ type: "ERROR", message });
            }
        };
        // VERIFICAR CUENTA
        verifyAccount();
    }, [token]);

    // REDIRECCIONES
    const handleGoToLogin = () => router.push("/login");
    const handleGoToHome = () => router.push("/");

    // ESTADOS
    if (state.status === "loading") {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="bg-panel-bg p-8 rounded-xl shadow-lg max-w-md w-full mx-4 text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
                    <h1 className="text-xl font-semibold text-gray-800 mb-2">Verificando tu cuenta...</h1>
                    <p className="text-gray-600">Por favor espera mientras procesamos tu verificación.</p>
                </div>
            </div>
        );
    }

    // ESTADO DE ÉXITO
    if (state.status === "success") {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="bg-panel-bg p-8 rounded-xl shadow-lg max-w-md w-full mx-4 text-center">
                    <div className="size-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="size-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800 mb-4">¡Cuenta Verificada!</h1>
                    <p className="text-gray-600 mb-6">
                        Tu cuenta ha sido verificada exitosamente.
                        {state.email && (
                            <>
                                <br />
                                <span className="font-medium text-primary-green">{state.email}</span>
                            </>
                        )}
                    </p>
                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={handleGoToLogin}
                            className="w-full bg-primary-green hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition duration-200"
                        >
                            Iniciar Sesión
                        </button>
                        <button
                            type="button"
                            onClick={handleGoToHome}
                            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-4 rounded-lg transition duration-200"
                        >
                            Volver al Inicio
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ESTADO DE ERROR
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
            <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full mx-4 text-center">
                <div className="size-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="size-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-800 mb-4">Error de Verificación</h1>
                <p className="text-gray-600 mb-6">{state.message}</p>
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={handleGoToHome}
                        className="w-full bg-primary-green hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition duration-200"
                    >
                        Volver al Inicio
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push("/register")}
                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-4 rounded-lg transition duration-200"
                    >
                        Registrarse Nuevamente
                    </button>
                </div>
            </div>
        </div>
    );
}

// COMPONENTE PRINCIPAL
export default function VerifyAccountPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
    const { token } = use(searchParams);
    return <VerifyAccountContent token={token} />;
}
