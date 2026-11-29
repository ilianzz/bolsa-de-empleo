// lib/useAuthFetch.ts

/**
 * Hook utilitario: retorna `true` cuando el auth context ya resolvió
 * y hay un usuario autenticado con token disponible en la cookie.
 *
 * Úsalo como guardia en tus `useEffect` de carga de datos para
 * garantizar que el interceptor de Axios ya tiene el Bearer token
 * disponible antes del primer request.
 *
 * Ejemplo:
 *  const isReady = useAuthReady();
 *  useEffect(() => {
 *    if (!isReady) return; // Si no está listo, no hace nada
 *    cargar();
 *  }, [isReady, cargar]);
 */
import { useAuth } from "@/context/AuthContext";

// Devuelve `true` cuando hay un usuario autenticado.
// httpOnly: no se puede leer access_token via JS, se confía en isAuthenticated
export function useAuthReady(): boolean {
    const { isAuthenticated, isLoading } = useAuth();
    if (isLoading) return false;
    return isAuthenticated;
}
