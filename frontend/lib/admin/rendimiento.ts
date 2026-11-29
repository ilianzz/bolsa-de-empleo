import api from "../api";

export interface CloudinaryData {
    plan: string;
    credits: { usage: number; limit: number; used_percent: number | null };
    storage: { usage: number; limit: number | null; used_percent: number | null };
    bandwidth: { usage: number; limit: number | null; used_percent: number | null };
    total_images: number;
    total_raw: number;
    images_including_derived: number;
    raw_including_derived: number;
    error?: string;
}

export interface LocalDbData {
    dataSize: number;
    storageSize: number;
    indexSize: number;
    fileSize: number;
    objects: number;
    collections: number;
    collections_detail?: Record<string, number>;
    avg_obj_size?: number;
    error?: string;
}

export interface BackupData {
    enabled: boolean;
    last_backup?: string | null;
    status?: string;
    collections_backed_up?: number;
    duration_seconds?: number;
    size_bytes?: number;
    message?: string;
}

export interface BackupStatusData {
    running: boolean;
    status: string;
    progress: number;
    total_collections: number;
    current_collection: string | null;
    last_run: string | null;
    error_details: string[];
}

export interface RendimientoData {
    cloudinary: CloudinaryData;
    local_db: LocalDbData;
    backup: BackupData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isRendimientoData(value: unknown): value is RendimientoData {
    if (!isRecord(value) || !isRecord(value.cloudinary) || !isRecord(value.local_db) || !isRecord(value.backup)) {
        return false;
    }

    const cloudinary = value.cloudinary;
    const localDb = value.local_db;
    const backup = value.backup;
    const hasCloudinaryMetrics = typeof cloudinary.error === "string" || (
        isRecord(cloudinary.credits)
        && isRecord(cloudinary.storage)
        && isRecord(cloudinary.bandwidth)
        && typeof cloudinary.storage.usage === "number"
    );
    const hasLocalDbMetrics = typeof localDb.error === "string" || (
        typeof localDb.dataSize === "number"
        && typeof localDb.storageSize === "number"
        && typeof localDb.indexSize === "number"
        && typeof localDb.fileSize === "number"
    );

    return hasCloudinaryMetrics && hasLocalDbMetrics && typeof backup.enabled === "boolean";
}

export const rendimientoApi = {
    obtener: async () => {
        const { data } = await api.get<unknown>("/admin/rendimiento");
        if (!isRendimientoData(data)) {
            throw new Error("El backend devolvió un formato de rendimiento incompatible.");
        }
        return data;
    },

    triggerBackup: () =>
        api.post<{ status: string; message: string }>("/admin/rendimiento/backup").then((r) => r.data),

    getBackupStatus: () =>
        api.get<BackupStatusData>("/admin/rendimiento/backup-status").then((r) => r.data),
};
