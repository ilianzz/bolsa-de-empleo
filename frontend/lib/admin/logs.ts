import api from "../api";

export interface AuditLogItem {
    id: string;
    action: string;
    action_label: string;
    severity: string;
    timestamp: string;
    description: string;
    user_email: string;
    user_id?: string | null;
    ip_address?: string | null;
    user_agent?: string | null;
    target_name?: string | null;
    target_collection?: string | null;
    target_label: string;
    target_id?: string | null;
    details?: Record<string, unknown> | null;
    rewrites?: {
        deleted_log_id: string;
        deleted_log_action: string;
        deleted_log_timestamp: string;
        deleted_by: string;
    } | null;
}

export interface LogsListParams {
    page?: number;
    page_size?: number;
    action?: string;
    days?: number;
    q?: string;
}

export interface LogsListResponse {
    items: AuditLogItem[];
    total: number;
    page: number;
    page_size: number;
    pages: number;
}

export const logsApi = {
    listar: (params?: LogsListParams) =>
        api
            .get<LogsListResponse>("/admin/logs", { params })
            .then((r) => r.data),

    eliminar: (id: string) =>
        api.delete(`/admin/logs/${id}`).then((r) => r.data),

    exportarExcel: (params?: LogsListParams) =>
        api
            .get<Blob>("/admin/logs/exportar-excel", {
                params,
                responseType: "blob",
            })
            .then((r) => r.data),
};
