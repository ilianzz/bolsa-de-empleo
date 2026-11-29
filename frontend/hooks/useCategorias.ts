// hooks/useCategorias.ts - Optimizado con TanStack Query
import { useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { publicApi } from "@/lib/publicApi";

export interface Categoria {
    id: string;
    nombre: string;
    slug: string;
    icono?: string;
    color?: string;
    is_active: boolean;
}

interface UseCategoriasReturn {
    categorias: Categoria[];
    loading: boolean;
    error: string | null;
    getCategoriaById: (id: string) => Categoria | undefined;
    getCategoriaBySlug: (slug: string) => Categoria | undefined;
    refetch: () => void;
}

export function useCategorias(): UseCategoriasReturn {
    const { data: categorias = [], isLoading: loading, error, refetch } = useQuery({
        queryKey: ["categorias-publicas"],
        queryFn: async () => {
            const data = await publicApi.getCategorias();
            const arr = Array.isArray(data) ? data : [];
            return arr.filter((c: Categoria) => c.is_active);
        },
        staleTime: 1000 * 60 * 10, // 10 min cache
        gcTime: 1000 * 60 * 30,
        refetchOnWindowFocus: false,
    });

    // Map para lookup O(1) sin re-crear en cada render
    const categoriaMap = useMemo(() => {
        const map = new Map<string, Categoria>();
        const slugMap = new Map<string, Categoria>();
        for (const c of categorias) {
            map.set(c.id, c);
            slugMap.set(c.slug, c);
        }
        return { map, slugMap };
    }, [categorias]);

    const getCategoriaById = useCallback(
        (id: string) => categoriaMap.map.get(id),
        [categoriaMap]
    );

    const getCategoriaBySlug = useCallback(
        (slug: string) => categoriaMap.slugMap.get(slug),
        [categoriaMap]
    );

    return {
        categorias,
        loading,
        error: error ? "No se pudieron cargar las categorías" : null,
        getCategoriaById,
        getCategoriaBySlug,
        refetch: () => { refetch(); },
    };
}
