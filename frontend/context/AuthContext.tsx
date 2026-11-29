"use client";

// IMPORTACIONES
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
} from "react";
import axios from "axios";
import { login as apiLogin, logout as apiLogout, getUserFromCookie, getDashboardByRole, verify2FA as apiVerify2FA } from "@/lib/auth";
import { getCurrentUser, hasAuthSession } from "@/lib/auth";
import { clearSession } from "@/lib/api";
import type { UserProfile, Rol } from "@/lib/types";
import Cookies from "js-cookie";

// INTERFACES Y TIPOS
interface AuthContextType {
    user: UserProfile | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string, expectedRole?: string | null, rememberMe?: boolean) => Promise<void>;
    verify2FA: (code: string) => Promise<void>;
    logout: () => void;
    hasRole: (...roles: Rol[]) => boolean;
    refreshUser: () => Promise<void>;
}
// CREACIÓN DEL CONTEXTO
const AuthContext = createContext<AuthContextType | null>(null);

// ESTADOS
interface AuthState {
    user: UserProfile | null;
    isLoading: boolean;
}

// ACCIONES
type AuthAction =
    | { type: "SET_USER"; payload: UserProfile | null }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "LOGIN_SUCCESS"; payload: UserProfile };

// REDUCER
function authReducer(state: AuthState, action: AuthAction): AuthState {
    switch (action.type) {
        case "SET_USER":
            return { ...state, user: action.payload };
        case "SET_LOADING":
            return { ...state, isLoading: action.payload };
        case "LOGIN_SUCCESS":
            return { ...state, user: action.payload, isLoading: false };
        default:
            return state;
    }
}

// COMPONENTE PRINCIPAL
export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [state, dispatch] = React.useReducer(authReducer, {
        user: null,
        isLoading: true,
    });

    // Al montar, intenta recuperar el usuario desde cookie o backend (compatible httpOnly)
    useEffect(() => {
        const stored = getUserFromCookie();
        if (!hasAuthSession()) {
            dispatch({ type: "SET_LOADING", payload: false });
            return;
        }
        if (stored) {
            dispatch({ type: "LOGIN_SUCCESS", payload: stored });
        }
        // Validar siempre contra backend via httpOnly cookie o Bearer (withCredentials)
        getCurrentUser()
            .then((u) => {
                dispatch({ type: "LOGIN_SUCCESS", payload: u });
                Cookies.set("user", JSON.stringify(u), {
                    sameSite: "Strict",
                    secure: process.env.NODE_ENV === "production",
                    path: "/",
                });
            })
            .catch((error: unknown) => {
                if (axios.isAxiosError(error) && error.response?.status === 401) {
                    clearSession();
                    dispatch({ type: "SET_USER", payload: null });
                }
                if (!stored) {
                    dispatch({ type: "SET_LOADING", payload: false });
                } else {
                    // Si había stored pero backend dio 401, limpiar y marcar no autenticado
                    // No limpiamos stored para evitar flicker, pero marcamos loading false
                    dispatch({ type: "SET_LOADING", payload: false });
                }
            });
    }, []);

    const refreshUser = useCallback(async () => {
        if (!hasAuthSession()) {
            clearSession();
            dispatch({ type: "SET_USER", payload: null });
            return;
        }
        try {
            const u = await getCurrentUser();
            dispatch({ type: "SET_USER", payload: u });
            Cookies.set("user", JSON.stringify(u), {
                sameSite: "Strict",
                secure: process.env.NODE_ENV === "production",
            });
        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                clearSession();
                dispatch({ type: "SET_USER", payload: null });
            }
        }
    }, []);

    // LOGIN
    const login = useCallback(
        async (email: string, password: string, expectedRole?: string | null, rememberMe: boolean = false) => {
            const data: any = await apiLogin({ email, password }, expectedRole, rememberMe);
            if ((data as any).requires2FA) {
                // Guardar temp_token para segundo paso
                sessionStorage.setItem("2fa_temp_token", (data as any).temp_token);
                sessionStorage.setItem("2fa_remember", String(rememberMe));
                // Redirigir a verificación 2FA (o dejar que la UI lo maneje via throw)
                // Lanzamos error especial para que la página de login muestre el modal
                throw { requires2FA: true, temp_token: (data as any).temp_token };
            }
            dispatch({ type: "LOGIN_SUCCESS", payload: (data as any).user });
            window.location.href = getDashboardByRole((data as any).user.rol);
        },
        []
    );

    const verify2FA = useCallback(async (code: string) => {
        const temp_token = sessionStorage.getItem("2fa_temp_token");
        const remember = sessionStorage.getItem("2fa_remember") === "true";
        if (!temp_token) throw new Error("Sesión 2FA expirada, inicia de nuevo");
        const data = await apiVerify2FA(temp_token, code, remember);
        sessionStorage.removeItem("2fa_temp_token");
        sessionStorage.removeItem("2fa_remember");
        dispatch({ type: "LOGIN_SUCCESS", payload: data.user });
        window.location.href = getDashboardByRole(data.user.rol);
    }, []);

    // LOGOUT
    const logout = useCallback(() => {
        dispatch({ type: "SET_USER", payload: null });
        void apiLogout()
            .catch((error: unknown) => {
                console.error("No se pudo revocar la sesión en el servidor:", error);
            })
            .finally(() => {
                window.location.replace("/");
            });
    }, []);

    // VERIFICAR ROL
    const hasRole = useCallback(
        (...roles: Rol[]) => !!state.user && roles.includes(state.user.rol),
        [state.user]
    );

    // RENDERIZADO
    return (
        <AuthContext.Provider
            value={{
                user: state.user,
                isLoading: state.isLoading,
                isAuthenticated: !!state.user,
                login,
                verify2FA,
                logout,
                hasRole,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// HOOK PARA USAR EL CONTEXTO DE AUTENTICACIÓN
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
    return ctx;
}
