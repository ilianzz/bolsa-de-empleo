import api from "../api";
import { CarouselItem } from "../types";
import { VideoItem, VideoPayload } from "./types";

function toArray<T>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === "object") {
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.data)) return obj.data as T[];
        if (Array.isArray(obj.items)) return obj.items as T[];
    }
    return [];
}

export const carouselApi = {
    getCarouselItems: async () => {
        const response = await api.get<CarouselItem[] | { data: CarouselItem[] }>("carousel/");
        return toArray<CarouselItem>(response.data);
    },

    createCarouselItem: async (formData: FormData) => {
        const response = await api.post<CarouselItem>("carousel/", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    updateCarouselItem: async (id: string, formData: FormData) => {
        const response = await api.put<CarouselItem>(`carousel/${id}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    deleteCarouselItem: async (id: string) => {
        await api.delete(`/carousel/${id}`);
    },

    reorderCarouselItems: async (items: { id: string; orden: number }[]) => {
        await api.post("/carousel/reorder", { items });
    },
};

export const videoApi = {
    getVideos: async () => {
        const response = await api.get<VideoItem[] | { data: VideoItem[] }>("/videos");
        return toArray<VideoItem>(response.data);
    },

    createVideo: async (data: VideoPayload) => {
        const response = await api.post<VideoItem>("/videos", data);
        return response.data;
    },

    updateVideo: async (id: string, data: Partial<VideoPayload>) => {
        const response = await api.put<VideoItem>(`/videos/${id}`, data);
        return response.data;
    },

    deleteVideo: async (id: string) => {
        await api.delete(`/videos/${id}`);
    },

    reorderVideos: async (items: { id: string; orden: number }[]) => {
        await api.post("/videos/reorder", { items });
    },
};