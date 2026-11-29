/**
 * Admin Contratos API – listado global de contratos del sistema.
 */
export const adminContratosApi = {
    listarContratos: async (params?: {
        estado?: string;
        q?: string;
        sort_order?: "asc" | "desc";
        page?: number;
        page_size?: number;
    }) => {
        const { default: api } = await import("@/lib/api");
        const searchParams = new URLSearchParams();
        if (params?.estado) searchParams.append("estado", params.estado);
        if (params?.q) searchParams.append("q", params.q);
        if (params?.sort_order) searchParams.append("sort_order", params.sort_order);
        searchParams.append("page", String(params?.page || 1));
        searchParams.append("page_size", String(params?.page_size || 20));

        const res = await api.get(`/admin/contratos?${searchParams.toString()}`);
        const { pagination } = res.data;
        return {
            items: res.data.data || [],
            total: pagination?.total ?? 0,
            page: pagination?.page ?? 1,
            pages: pagination?.total_pages ?? 1,
            conteo_por_estado: res.data.conteo_por_estado || {},
        };
    },

    getContratoDetalle: async (contratoId: string) => {
        const { default: api } = await import("@/lib/api");
        const res = await api.get(`/admin/contratos/${contratoId}`);
        return res.data;
    },

    descargarContratoPDF: async (contratoId: string, filename: string) => {
        const { default: api } = await import("@/lib/api");
        const res = await api.get(`/admin/contratos/${contratoId}/pdf`, {
            responseType: "blob",
        });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    },
};
