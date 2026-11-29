// IMPORTACIONES
import api, { clearSession } from "./api";
import Cookies from "js-cookie";
import type { TokenResponse, UserProfile } from "./types";

// INTERFACES Y TIPOS
export interface LoginCredentials {
    email: string;
    password: string;
}

// FUNCIONES DE AUTENTICACIÓN

// Realiza el proceso de inicio de sesión:
// 1. Envía credenciales al backend.
// 2. Si 2FA requerido, lanza error especial con temp_token (capturar en UI)
// 3. Valida rol, persiste tokens (httpOnly ya seteados por backend + js fallback)
export async function login(
    credentials: LoginCredentials, 
    expectedRole?: string | null,
    rememberMe: boolean = false
): Promise<{ user: UserProfile } | { requires2FA: true; temp_token: string }> {
    const response = await api.post<any>("/auth/login", credentials);
    const data = response.data as any;
    // Caso 2FA: backend retorna 202 con {requires_2fa:true, temp_token}
    if (data?.requires_2fa || data?.requires2FA || response.status === 202) {
        return { requires2FA: true, temp_token: data.temp_token };
    }
    // Caso normal 200
    if (expectedRole && data.rol !== expectedRole) {
        throw new Error(`Acceso denegado: Esta cuenta no pertenece a un ${expectedRole}.`);
    }
    const cookieOptions: Cookies.CookieAttributes = { 
        sameSite: "Strict",
        secure: process.env.NODE_ENV === 'production',
        path: "/"
    };
    const accessExpires = rememberMe ? 7 : undefined;
    const refreshExpires = rememberMe ? 30 : undefined;
    // Guardar fallback js-cookie (httpOnly ya viene en Set-Cookie del backend)
    if (data.access_token) {
        Cookies.set("access_token", data.access_token, { ...cookieOptions, expires: accessExpires });
        Cookies.set("refresh_token", data.refresh_token, { ...cookieOptions, expires: refreshExpires });
    }
    const { data: userProfile } = await api.get<UserProfile>("auth/me");
    Cookies.set("user", JSON.stringify(userProfile), { ...cookieOptions, expires: accessExpires });
    return { user: userProfile };
}

// Verificación segundo factor (cuando login retorna requires_2FA)
export async function verify2FA(temp_token: string, code: string, rememberMe: boolean = false): Promise<{ user: UserProfile }> {
    const { data } = await api.post<{ access_token: string; refresh_token: string; rol: string }>(
        "/auth/2fa/verify",
        { temp_token, code }
    );
    const cookieOptions: Cookies.CookieAttributes = { 
        sameSite: "Strict",
        secure: process.env.NODE_ENV === 'production',
        path: "/"
    };
    const accessExpires = rememberMe ? 7 : undefined;
    Cookies.set("access_token", data.access_token, { ...cookieOptions, expires: accessExpires });
    Cookies.set("refresh_token", data.refresh_token, { ...cookieOptions, expires: accessExpires });
    const { data: userProfile } = await api.get<UserProfile>("auth/me");
    Cookies.set("user", JSON.stringify(userProfile), { ...cookieOptions, expires: accessExpires });
    return { user: userProfile };
}

// Helpers 2FA para admin
export async function setup2FA() {
    const { data } = await api.post("/auth/2fa/setup");
    return data as { secret: string; otpauth_url: string; qr_base64: string | null };
}
export async function enable2FA(code: string) {
    const { data } = await api.post("/auth/2fa/enable", { code });
    return data as { backup_codes: string[] };
}
export async function disable2FA(code: string) {
    const { data } = await api.post("/auth/2fa/disable", { code });
    return data;
}
export async function get2FAStatus() {
    const { data } = await api.get("/auth/2fa/status");
    return data as { is_2fa_enabled: boolean; has_secret: boolean; rol: string };
}

// Revoca la sesión en backend y elimina inmediatamente las credenciales locales.
export async function logout() {
    const access = Cookies.get("access_token");
    const refresh = Cookies.get("refresh_token");
    clearSession();

    await api.post(
        "/auth/logout",
        refresh ? { refresh_token: refresh } : {},
        { headers: access ? { Authorization: `Bearer ${access}` } : undefined },
    );
}

// Obtiene la información actualizada del perfil del usuario directamente del backend.
export async function getCurrentUser(): Promise<UserProfile> {
    const { data } = await api.get<UserProfile>("auth/me");
    return data;
}

// UTILIDADES DE SESIÓN

// Intenta leer y parsear la información del usuario almacenada en las cookies.
// Retorna null si no existe o si el JSON es inválido.
export function getUserFromCookie(): UserProfile | null {
    try {
        const raw = Cookies.get("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function hasAuthSession(): boolean {
    return Boolean(
        Cookies.get("access_token") ||
        Cookies.get("refresh_token") ||
        getUserFromCookie()
    );
}

// Determina la ruta del panel de control (Dashboard) basándose en el rol del usuario.
export function getDashboardByRole(rol: string): string {
    switch (rol) {
        case "admin":
        case "consultor":
            return "/dashboard/admin";
        case "egresado":
            return "/dashboard/egresado";
        case "empresa":
            return "/dashboard/empresa";
        case "dev":
            return "/dev";
        default:
            return "/";
    }
}