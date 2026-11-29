// lib/publicApi.ts

// IMPORTACIONES
import { AxiosRequestConfig } from "axios";
import api from "./api";
import { Convocatoria, CarouselItem } from "./types";

// INTERFACES Y TIPOS
interface ConvocatoriasResponse {
    items: Convocatoria[];
    total: number;
    page: number;
    size: number;
    pages: number;
}

export interface PublicVideoItem {
    id: string;
    titulo: string;
    descripcion?: string;
    youtube_url: string;
}

// CLIENTE PUBLIC API
export const publicApi = {
    // Obtiene una lista paginada de convocatorias laborales activas.
    // Permite filtrar por categoría, modalidad, ciudad y término de búsqueda.
    getConvocatorias: async (
        page: number = 1,
        pageSize: number = 12,
        filters: {
            categoria_id?: string;
            area?: string;
            modalidad?: string;
            tipo_contrato?: string;
            ciudad?: string;
            busqueda?: string;
            salario_min?: number;
            salario_max?: number;
            empresa?: string;
            experiencia?: string;
            fecha_publicacion_from?: string;
            fecha_publicacion_to?: string;
            salario_range?: string;
            sort?: string;
        } = {},
        config?: AxiosRequestConfig
    ) => {
        const response = await api.get<{ data: Convocatoria[]; pagination: { total: number; page: number; page_size: number; total_pages: number } }>("convocatorias", {
            ...config,
            params: {
                page,
                page_size: pageSize,
                ...filters,
            }
        });
        
        // Mapeo a la estructura antigua esperada por el frontend
        return {
            items: response.data.data,
            total: response.data.pagination.total,
            page: response.data.pagination.page,
            size: response.data.pagination.page_size,
            pages: response.data.pagination.total_pages
        };
    },

    // Obtiene el detalle completo de una convocatoria específica por su ID.
    getDetalle: async (id: string, config?: AxiosRequestConfig) => {
        const response = await api.get<Convocatoria>(`convocatorias/${id}`, config);
        return response.data;
    },

    // Alias para obtener el detalle de una convocatoria (utilizado en rutas específicas).
    getConvocatoriaDetalle: async (id: string, config?: AxiosRequestConfig) => {
        const response = await api.get<Convocatoria>(`convocatorias/${id}`, config);
        return response.data;
    },

    // Obtiene los elementos configurados para el carrusel de la página de inicio.
    getCarousel: async (config?: AxiosRequestConfig) => {
        const response = await api.get<CarouselItem[] | { data: CarouselItem[] }>("carousel/public", config);
        const raw: unknown = response.data;
        if (Array.isArray(raw)) return raw as CarouselItem[];
        if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) return (raw as Record<string, unknown>).data as CarouselItem[];
        return [];
    },

    // Obtiene la lista de videos informativos públicos de YouTube.
    getPublicVideos: async (config?: AxiosRequestConfig) => {
        const response = await api.get<PublicVideoItem[] | { data: PublicVideoItem[] }>("videos/public", config);
        const raw: unknown = response.data;
        if (Array.isArray(raw)) return raw as PublicVideoItem[];
        if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) return (raw as Record<string, unknown>).data as PublicVideoItem[];
        return [];
    },

    // Obtiene todas las categorías de convocatorias disponibles.
    getCategorias: async (config?: AxiosRequestConfig) => {
        const response = await api.get<{ id: string; nombre: string; slug: string; is_active: boolean; count?: number }[] | { data: { id: string; nombre: string; slug: string; is_active: boolean; count?: number }[] }>("convocatorias/categorias", config);
        const raw: unknown = response.data;
        if (Array.isArray(raw)) return raw as { id: string; nombre: string; slug: string; is_active: boolean; count?: number }[];
        if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) return (raw as Record<string, unknown>).data as { id: string; nombre: string; slug: string; is_active: boolean; count?: number }[];
        return [];
    },

    // Obtiene términos de búsqueda populares desde el backend.
    getPopularTerms: async (config?: AxiosRequestConfig) => {
        const response = await api.get<string[]>("convocatorias/popular-terms", config);
        return response.data;
    },

    // Obtiene los programas académicos (carreras) de la UniPutumayo.
    getCarreras: async (nivel?: string, config?: AxiosRequestConfig) => {
        const response = await api.get<{ id: string; nombre: string; nivel: string }[] | { data: { id: string; nombre: string; nivel: string }[] }>("carreras/", {
            ...config,
            params: { nivel, only_active: true }
        });
        const raw: unknown = response.data;
        if (Array.isArray(raw)) return raw as { id: string; nombre: string; nivel: string }[];
        if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) return (raw as Record<string, unknown>).data as { id: string; nombre: string; nivel: string }[];
        return [];
    },
};