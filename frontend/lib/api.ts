// IMPORTACIONES
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import Cookies from "js-cookie";
import { sileo } from "sileo";

// FUNCIÓN AUXILIAR: Extraer mensaje de error de forma segura
// Convierte cualquier tipo de error en un string válido para mostrar
export function extractErrorMessage(error: unknown): string {
    // Si es un error de Axios
    if (axios.isAxiosError(error) && error.response?.data) {
        const data = error.response.data as Record<string, unknown>;

        // Si es un string, devolverlo
        if (typeof data === "string") return data;

        // Si tiene campo message (string)
        if (data.message && typeof data.message === "string") return data.message;

        // Si tiene campo detail
        if (data.detail) {
            // Si detail es un string
            if (typeof data.detail === "string") return data.detail;

            // Si detail es un array (errores de validación Pydantic)
            if (Array.isArray(data.detail)) {
                const mensajes = (data.detail as Array<unknown>).map((err) => {
                    if (typeof err === "string") return err;
                    const e = err as Record<string, any>;
                    if (e?.msg && typeof e.msg === "string") {
                        const campo = Array.isArray(e.loc) ? e.loc.filter((s: string) => s !== "body").join(".") : "";
                        return campo ? `[${campo}] ${e.msg}` : e.msg;
                    }
                    return "Error de validación";
                });
                return mensajes.join(", ");
            }
        }
    }

    // Si es un Error normal con message
    if (error instanceof Error && error.message) {
        return error.message;
    }

    // Fallback genérico
    return "Ocurrió un error inesperado";
}

export function showEmptyDataNotification(message?: string) {
    if (typeof window !== "undefined") {
        sileo.info({
            description: message || "No se encontraron datos disponibles.",
        });
    }
}

export function showConnectionError(error: unknown) {
    if (typeof window !== "undefined") {
        const msg = extractErrorMessage(error);
        if (error && typeof error === 'object' && 'code' in error && (error as any).code === 'ECONNABORTED') {
            sileo.error({ description: "La conexión está tardando demasiado. Por favor, verifica tu conexión e inténtalo de nuevo." });
        } else if (!(error as any)?.response) {
            sileo.error({ description: msg || "Error de conexión. No se pudo conectar con el servidor." });
        } else {
            sileo.error({ description: msg || "Ocurrió un error al procesar la solicitud." });
        }
    }
}

// ── CONFIGURACIÓN HEXAGONAL FASE 2 ──
// Gateway multiplexa /api/v1/core|connect|insight → S1|S2|S3
// Si NEXT_PUBLIC_GATEWAY_URL o NEXT_PUBLIC_HEX_ENABLED=1 → enruta por servicio, si no fallback monolito
const SERVICE_ROUTES_FASE2: Record<string, string> = {
    '/carousel': 'core', '/videos': 'core', '/archivos': 'connect', '/uploads': 'connect',
    '/admin/convocatorias': 'connect',
    '/stats': 'insight', '/admin/cna': 'insight',
    '/admin/estadisticas': 'insight',
};

function resolveServiceHex(path: string): string {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const sorted = Object.keys(SERVICE_ROUTES_FASE2).sort((a, b) => b.length - a.length);
    for (const prefix of sorted) {
        if (normalized === prefix || normalized.startsWith(`${prefix}/`)) return SERVICE_ROUTES_FASE2[prefix];
    }
    // Por defecto S1 CORE (auth, convocatorias, postulaciones, CMS, etc)
    // Fase 6: carousel/videos SSOT en S1 Postgres; solo archivos/uploads en S2
    // Convocatorias administrativas de lectura se enrutan a S2 CONNECT.
    // Las rutas transaccionales /convocatorias siguen siendo propiedad de S1 CORE.
    return 'core';
}

export function getHexApiRoute(path: string, gatewayBase: string): { baseURL: string; url: string } {
    const relativePath = path
        .replace(/^\/?api\/v1(?:\/|$)/, "")
        .replace(/^\/+/, "");
    const hasServicePrefix = /^(core|connect|insight)(?:\/|$)/.test(relativePath);
    const baseURL = gatewayBase.replace(/\/+$/, "");

    return {
        baseURL: hasServicePrefix ? `${baseURL}/` : `${baseURL}/${resolveServiceHex(relativePath)}/`,
        url: relativePath,
    };
}

// CONFIGURACIÓN DINÁMICA DE URL
const getApiUrl = () => {
    const isHex = typeof window !== 'undefined'
        ? (process.env.NEXT_PUBLIC_HEX_ENABLED === '1' || !!process.env.NEXT_PUBLIC_GATEWAY_URL)
        : !!process.env.GATEWAY_URL;

    // Modo hexagonal (Fase 2+): gateway multiplexor
    if (isHex) {
        const gatewayUrl = typeof window !== 'undefined'
            ? (process.env.NEXT_PUBLIC_GATEWAY_URL || process.env.NEXT_PUBLIC_BACKEND_URL || '/api/v1')
            : (process.env.GATEWAY_URL || process.env.BACKEND_URL || 'http://gateway:80');
        // Si gatewayUrl ya es /api/v1, el caller añadirá /core|connect|insight via interceptor
        if (typeof window !== 'undefined' && (gatewayUrl === '/api/v1' || !gatewayUrl)) return '/api/v1';
        return gatewayUrl.replace(/\/$/, '');
    }

    // Fallback monolito Fase 0
    const backendUrl = typeof window !== "undefined"
        ? (process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL || "/api/v1")
        : (process.env.BACKEND_URL || "http://backend:8000");

    if (typeof window !== "undefined") {
        if (backendUrl === "/api/v1" || !backendUrl) return "/api/v1";
        return backendUrl.replace(/\/$/, "");
    }
    return (backendUrl || "http://backend:8000").replace(/\/$/, "") + "/api/v1";
};

// Instancia base de Axios con timeout optimizado (10s default, 30s dashboard, 60s exports)
const api = axios.create({
    timeout: 15000,
    withCredentials: true,
    headers: {
        "X-Requested-With": "XMLHttpRequest",
    },
});

// ── INTERCEPTOR ÚNICO DE REQUEST (unificado para evitar doble overhead) ──
let cachedApiUrl: string | null = null;
const getCachedApiUrl = () => {
    if (cachedApiUrl) return cachedApiUrl;
    cachedApiUrl = getApiUrl();
    return cachedApiUrl;
};

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const isBrowser = typeof window !== "undefined";
    const isHex = isBrowser
        ? (process.env.NEXT_PUBLIC_HEX_ENABLED === '1' || !!process.env.NEXT_PUBLIC_GATEWAY_URL)
        : !!process.env.GATEWAY_URL;

    if (isHex) {
        // Hexagonal Fase 2: multiplexa por servicio según ruta
        const gatewayBase = (typeof window !== 'undefined'
            ? (process.env.NEXT_PUBLIC_GATEWAY_URL || '/api/v1')
            : (process.env.GATEWAY_URL || 'http://gateway:80/api/v1')).replace(/\/$/, '');
        if (!/^[a-z][a-z\d+.-]*:\/\//i.test(config.url || "")) {
            const route = getHexApiRoute(config.url || "", gatewayBase);
            config.baseURL = route.baseURL;
            config.url = route.url;
        }
    } else if (!config.baseURL || config.baseURL === "" || (isBrowser && config.baseURL.includes("backend:8000"))) {
        const url = getCachedApiUrl();
        config.baseURL = isBrowser && url.includes("backend:8000") ? "/api/v1/" : url + "/";
    }
    if (isBrowser && process.env.NEXT_PUBLIC_DEBUG_API === "1") {
        console.log(`[API] ${config.method?.toUpperCase()} ${config.url} (baseURL: ${config.baseURL})`);
    }
    // Timeouts optimizados
    const urlStr = config.url || "";
    if (urlStr.includes("reporte") || urlStr.includes("export")) {
        config.timeout = 60000;
    } else if (urlStr.includes("dashboard") || urlStr.includes("stats") || urlStr.includes("cna")) {
        config.timeout = 30000;
    } else if (urlStr.includes("popular-terms") || urlStr.includes("categorias") || urlStr.includes("carousel") || urlStr.includes("videos")) {
        config.timeout = 10000;
    } else {
        config.timeout = 15000;
    }
    // Auth header
    const token = Cookies.get("access_token");
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.headers && !config.headers['Content-Type']) {
        if (!(config.data instanceof FormData)) {
            config.headers['Content-Type'] = 'application/json';
        }
    }
    return config;
});

// INTERCEPTORES DE RESPUESTA (RESPONSE)

let isRefreshing = false;
let pendingRequests: Array<(token: string) => void> = [];

// Interceptor para manejar respuestas exitosas y errores globales (401, 500, etc.).
api.interceptors.response.use(
    (response) => {
        // NORMALIZACIÓN PROACTIVA:
        // Si el backend envía el formato estándar {success, data, pagination...}
        // nos aseguramos de que si success es true, data nunca sea undefined para evitar crashes.
        if (response.data && typeof response.data === 'object' && 'success' in response.data) {
            if (response.data.success && response.data.data === undefined) {
                response.data.data = []; // Fallback seguro para listas
            }
        }

        if (response.data && typeof response.data === 'object' && 'success' in response.data && response.data.success) {
        }

        return response;
    },
    async (error: AxiosError) => {
        // Si la petición fue cancelada, rechazar normalmente para no colgar componentes
        if (axios.isCancel(error) || error.code === "ERR_CANCELED" || error.code === "ERR_ABORTED" || error.message === "canceled" || error.message === "Request aborted") {
            return Promise.reject(error);
        }

        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // Manejo de error 401 (No autorizado) -> Intentar Refresh
        if (
            error.response?.status === 401 &&
            !originalRequest._retry &&
            !originalRequest.url?.includes("/auth/logout")
        ) {
            if (originalRequest.url?.includes("/auth/login")) {
                return Promise.reject(error);
            }

            const refreshToken = Cookies.get("refresh_token");

            // Si ya se está refrescando, encolar la petición actual
            if (isRefreshing) {
                return new Promise((resolve) => {
                    pendingRequests.push((newToken) => {
                        if (originalRequest.headers) originalRequest.headers.Authorization = `Bearer ${newToken}`;
                        resolve(api(originalRequest));
                    });
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                // El token puede estar solo en la cookie HttpOnly; S1 la valida directamente.
                const { data } = await axios.post(`${getApiUrl()}/auth/refresh`, {
                    ...(refreshToken ? { refresh_token: refreshToken } : {}),
                }, { withCredentials: true });
                const newToken: string = data.access_token;
                Cookies.set("access_token", newToken, { sameSite: "Strict", secure: process.env.NODE_ENV === "production", path: "/" });

                // Ejecutar peticiones en cola con el nuevo token
                pendingRequests.forEach((cb) => cb(newToken));
                pendingRequests = [];

                if (originalRequest.headers) originalRequest.headers.Authorization = `Bearer ${newToken}`;
                return api(originalRequest);
            } catch {
                clearSession();
                // NO redirigir en dev
                return Promise.reject(error);
            } finally {
                isRefreshing = false;
            }
        }

        // Manejo de cuenta eliminada
        const errData = error.response?.data as Record<string, unknown> | undefined;
        if (error.response?.status === 401 && errData?.detail === "Account has been deleted.") {
            clearSession();
            if (typeof window !== "undefined") {
                window.location.href = "/auth/account-deleted";
            }
            return Promise.reject(error);
        }

        // Manejo de rate limit (429)
        if (error.response?.status === 429) {
            const data = error.response?.data as Record<string, unknown>;
            const detail = data?.detail as Record<string, unknown> | undefined;
            const remaining = typeof detail?.remaining_seconds === 'number' ? detail.remaining_seconds : 900;
            const minutes = Math.ceil(remaining / 60);
            if (typeof window !== "undefined") {
                sileo.error({ description: `Demasiadas solicitudes. Intenta de nuevo en ${minutes} min.` });
            }
        }

        // Manejo de errores de servidor y red
        if (error.response?.status === 500) {
            const data = error.response?.data as Record<string, unknown> | undefined;
            const detail = typeof data?.detail === "string" ? data.detail : null;
            if (typeof window !== "undefined") {
                sileo.error({ description: detail || "Error interno del servidor. Intente más tarde." });
            }
        } else if (error.code === 'ECONNABORTED') {
            if (typeof window !== "undefined") sileo.error({ description: "La solicitud tardó demasiado. Intente de nuevo." });
        } else if (!error.response && !axios.isCancel(error) && error.code !== "ERR_CANCELED" && error.code !== "ERR_ABORTED" && error.code !== 'ECONNABORTED') {
            if (typeof window !== "undefined") sileo.error({ description: "Error de conexión. Verifique su internet." });
        }

        return Promise.reject(error);
    }
);

// UTILIDADES DE SESIÓN

// Elimina todos los datos de sesión local.
export function clearSession() {
    Cookies.remove("access_token", { path: "/" });
    Cookies.remove("refresh_token", { path: "/" });
    Cookies.remove("user", { path: "/" });
}

export default api;