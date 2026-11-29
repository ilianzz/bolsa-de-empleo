"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    Cloud, Database, HardDrive, AlertCircle,
    RefreshCw, Loader2,
    Upload,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { rendimientoApi, RendimientoData, BackupStatusData } from "@/lib/admin/rendimiento";
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";

function formatBytes(bytes: number): string {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    let val = bytes;
    while (val >= 1024 && i < units.length - 1) { val /= 1024; i++; }
    return `${val.toFixed(val >= 10 ? 1 : 2)} ${units[i]}`;
}

function UsageBar({ used, total, color }: { used: number; total: number; color: string }) {
    const pct = total > 0 ? Math.min((used / total) * 100, 100) : 0;
    return (
        <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div className={`h-2.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
        </div>
    );
}

function SafePercent({ value, label }: { value: number | null | undefined; label: string }) {
    if (value == null || isNaN(value) || value > 9999) {
        return <span className="text-xs text-gray-400">—</span>;
    }
    const color = value > 80 ? "text-red-600" : value > 50 ? "text-amber-600" : "text-emerald-600";
    return (
        <div className="text-right">
            <span className={`font-semibold ${color}`}>{value.toFixed(1)}%</span>
            <p className="text-[9px] text-gray-400">{label}</p>
        </div>
    );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={`bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden ${className}`}>
            {children}
        </div>
    );
}

function CardHeader({ icon: Icon, title, subtitle, color, extra }: { icon: React.ElementType; title: string; subtitle?: string; color: string; extra?: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${color}`}>
                    <Icon size={22} className="text-white" />
                </div>
                <div>
                    <h2 className="text-base font-bold text-gray-900">{title}</h2>
                    {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
                </div>
            </div>
            {extra}
        </div>
    );
}

function StatRow({ label, value, suffix = "" }: { label: string; value: React.ReactNode; suffix?: string }) {
    return (
        <div className="flex justify-between items-center py-1.5">
            <span className="text-xs text-gray-500">{label}</span>
            <span className="text-sm font-semibold text-gray-800">
                {value}{suffix ? <span className="text-xs text-gray-400 font-normal ml-1">{suffix}</span> : null}
            </span>
        </div>
    );
}

function Divider() {
    return <div className="border-t border-gray-100 my-2" />;
}

// ── Cloudinary Panel ──────────────────────────────────────────────

function CloudinaryPanel({ data }: { data: RendimientoData["cloudinary"] }) {
    if (data.error) {
        return (
            <Card>
                <CardHeader icon={Cloud} title="Cloudinary" subtitle="Error de conexión" color="bg-red-500" />
                <div className="p-6">
                    <div className="flex items-center gap-2 text-sm text-red-600">
                        <AlertCircle size={16} />
                        <span>{data.error}</span>
                    </div>
                </div>
            </Card>
        );
    }

    const storagePct = data.storage.used_percent
        ?? (data.storage.limit ? (data.storage.usage / data.storage.limit) * 100 : null);

    return (
        <Card>
            <CardHeader icon={Cloud} title="Cloudinary" subtitle={`Plan: ${data.plan}`} color="bg-sky-600" />
            <div className="p-6 space-y-5">
                <div>
                    <div className="flex justify-between items-end mb-2">
                        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Créditos</h3>
                        <SafePercent value={data.credits.used_percent} label="usado" />
                    </div>
                    {data.credits.limit > 0 && (
                        <UsageBar used={data.credits.usage} total={data.credits.limit} color="bg-sky-500" />
                    )}
                    <p className="text-[10px] text-gray-400 mt-1">
                        {data.credits.usage.toLocaleString()} / {data.credits.limit.toLocaleString()} créditos
                    </p>
                </div>
                <Divider />

                <div>
                    <div className="flex justify-between items-end mb-2">
                        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Almacenamiento</h3>
                        <SafePercent value={storagePct} label="usado" />
                    </div>
                    {data.storage.limit != null && data.storage.limit > 0 && (
                        <UsageBar
                            used={data.storage.usage}
                            total={data.storage.limit}
                            color={storagePct != null && storagePct > 80 ? "bg-red-500" : storagePct != null && storagePct > 50 ? "bg-amber-500" : "bg-emerald-500"}
                        />
                    )}
                    <p className="text-[10px] text-gray-400 mt-1">
                        {formatBytes(data.storage.usage)}
                        {data.storage.limit != null ? ` / ${formatBytes(data.storage.limit)}` : " almacenados"}
                    </p>
                </div>
                <Divider />

                <div>
                    <div className="flex justify-between items-end mb-2">
                        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Ancho de banda</h3>
                        <SafePercent value={data.bandwidth.used_percent} label="usado" />
                    </div>
                    {data.bandwidth.limit != null && data.bandwidth.limit > 0 && (
                        <UsageBar
                            used={data.bandwidth.usage}
                            total={data.bandwidth.limit}
                            color={data.bandwidth.used_percent != null && data.bandwidth.used_percent > 80 ? "bg-red-500" : data.bandwidth.used_percent != null && data.bandwidth.used_percent > 50 ? "bg-amber-500" : "bg-violet-500"}
                        />
                    )}
                    <p className="text-[10px] text-gray-400 mt-1">
                        {formatBytes(data.bandwidth.usage)}
                        {data.bandwidth.limit != null ? ` / ${formatBytes(data.bandwidth.limit)}` : " (sin límite conocido)"}
                    </p>
                </div>
            </div>
        </Card>
    );
}

// ── Local DB Panel ────────────────────────────────────────────────

function LocalDbPanel({ data }: { data: RendimientoData["local_db"] }) {
    if (data.error) {
        return (
            <Card>
                <CardHeader icon={Database} title="Base de Datos Local" subtitle="Error" color="bg-red-500" />
                <div className="p-6 flex items-center gap-2 text-sm text-red-600">
                    <AlertCircle size={16} />
                    <span>{data.error}</span>
                </div>
            </Card>
        );
    }

    const storagePct = data.fileSize > 0 ? Math.min((data.storageSize / data.fileSize) * 100, 100) : 0;

    const topCollections = data.collections_detail
        ? Object.entries(data.collections_detail)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10)
        : [];

    return (
        <Card>
            <CardHeader icon={Database} title="Base de Datos Local" subtitle="MongoDB" color="bg-emerald-600" />
            <div className="p-6 space-y-5">
                <div>
                    <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">Almacenamiento</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-lg font-black text-gray-800">{formatBytes(data.dataSize)}</p>
                            <p className="text-[10px] text-gray-500">Datos</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-lg font-black text-gray-800">{formatBytes(data.storageSize)}</p>
                            <p className="text-[10px] text-gray-500">En disco</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-lg font-black text-gray-800">{formatBytes(data.indexSize)}</p>
                            <p className="text-[10px] text-gray-500">Índices</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-lg font-black text-gray-800">{formatBytes(data.fileSize)}</p>
                            <p className="text-[10px] text-gray-500">Disco total</p>
                        </div>
                    </div>
                    {data.fileSize > 0 && (
                        <div className="mt-3">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-gray-500">Uso del almacenamiento</span>
                                <span className="font-semibold text-gray-800">{storagePct.toFixed(1)}%</span>
                            </div>
                            <UsageBar used={data.storageSize} total={data.fileSize} color="bg-emerald-500" />
                        </div>
                    )}
                </div>
                <Divider />
                <div>
                    <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">Documentos</h3>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-lg font-black text-gray-800">{data.objects.toLocaleString()}</p>
                            <p className="text-[10px] text-gray-500">Total documentos</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-lg font-black text-gray-800">{data.collections}</p>
                            <p className="text-[10px] text-gray-500">Colecciones</p>
                        </div>
                    </div>
                    {data.avg_obj_size != null && data.avg_obj_size > 0 && (
                        <p className="text-[10px] text-gray-400 mt-2">
                            Tamaño promedio por documento: {formatBytes(data.avg_obj_size)}
                        </p>
                    )}
                </div>
                {topCollections.length > 0 && (
                    <>
                        <Divider />
                        <div>
                            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">Colecciones principales</h3>
                            <div className="space-y-1 max-h-48 overflow-y-auto">
                                {topCollections.map(([name, count]) => (
                                    <div key={name} className="flex justify-between items-center py-1">
                                        <span className="text-xs text-gray-600 truncate max-w-[180px]">{name}</span>
                                        <span className="text-xs font-semibold text-gray-800">{count.toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </Card>
    );
}

// ── Backup Panel ──────────────────────────────────────────────────

function BackupPanel({ data, onRefetch }: { data: RendimientoData["backup"]; onRefetch: () => void }) {
    const [backingUp, setBackingUp] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [backupStatus, setBackupStatus] = useState<BackupStatusData | null>(null);
    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const clearPoll = useCallback(() => {
        if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
        }
    }, []);

    useEffect(() => {
        return () => clearPoll();
    }, [clearPoll]);

    const pollStatus = useCallback(() => {
        if (pollRef.current) return;
        pollRef.current = setInterval(async () => {
            try {
                const st = await rendimientoApi.getBackupStatus();
                setBackupStatus(st);
                if (!st.running) {
                    clearPoll();
                    setBackingUp(false);
                    onRefetch();
                    if (st.status === "completed") {
                        sileo.success({ description: "Backup completado exitosamente" });
                    } else if (st.status === "failed") {
                        sileo.error({ description: "El backup falló. Revisa los logs." });
                    } else if (st.status === "completed_with_errors") {
                        sileo.warning({ description: "Backup completado con errores en algunas colecciones." });
                    }
                }
            } catch {
                clearPoll();
                setBackingUp(false);
                sileo.error({ description: "Error al consultar estado del backup" });
            }
        }, 2000);
    }, [clearPoll, onRefetch]);

    const handleBackup = useCallback(async () => {
        setShowConfirm(false);
        setBackingUp(true);
        setBackupStatus({ running: true, status: "starting", progress: 0, total_collections: 0, current_collection: null, last_run: null, error_details: [] });
        try {
            const res = await rendimientoApi.triggerBackup();
            if (res.status === "already_running") {
                sileo.warning({ description: "Ya hay un backup en progreso" });
                setBackingUp(false);
                return;
            }
            pollStatus();
        } catch {
            setBackingUp(false);
            sileo.error({ description: "Error al iniciar el backup" });
        }
    }, [pollStatus]);

    const progressPct = backupStatus?.progress ?? 0;
    const showProgress = backingUp || backupStatus?.running;

    return (
        <Card>
            <CardHeader icon={HardDrive} title="Backup Atlas" subtitle={data.enabled ? "Configurado" : "No configurado"} color={data.enabled ? "bg-indigo-600" : "bg-gray-400"} />
            <div className="p-6 space-y-4">
                {data.enabled ? (
                    <>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-gray-50 rounded-xl p-3">
                                <p className="text-xs font-semibold text-gray-800">{data.status || "—"}</p>
                                <p className="text-[10px] text-gray-500">Estado</p>
                            </div>
                            <div className="bg-gray-50 rounded-xl p-3">
                                <p className="text-xs font-semibold text-gray-800">{data.collections_backed_up ?? "—"}</p>
                                <p className="text-[10px] text-gray-500">Colecciones</p>
                            </div>
                        </div>
                        <StatRow label="Último backup" value={data.last_backup ? new Date(data.last_backup).toLocaleString() : "Nunca"} />
                        {data.duration_seconds != null && (
                            <StatRow label="Duración" value={`${data.duration_seconds}s`} />
                        )}
                        {data.size_bytes != null && (
                            <StatRow label="Tamaño" value={formatBytes(data.size_bytes)} />
                        )}

                        <Divider />

                        {showProgress && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-gray-500">
                                        {backupStatus?.current_collection
                                            ? `Respaldando: ${backupStatus.current_collection}`
                                            : backupStatus?.status === "starting"
                                                ? "Iniciando..."
                                                : "Procesando..."}
                                    </span>
                                    <span className="font-semibold text-gray-700">{progressPct}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="h-2 rounded-full bg-indigo-500 transition-all duration-500"
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                                {backupStatus?.error_details && backupStatus.error_details.length > 0 && (
                                    <div className="text-[10px] text-amber-600 mt-1">
                                        {backupStatus.error_details.length} error(es) en colecciones
                                    </div>
                                )}
                            </div>
                        )}

                        {!showConfirm ? (
                            <button
                                type="button"
                                onClick={() => setShowConfirm(true)}
                                disabled={backingUp}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors disabled:opacity-50"
                            >
                                {backingUp ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Upload size={16} />
                                )}
                                {backingUp ? "Respaldando..." : "Crear Backup Ahora"}
                            </button>
                        ) : (
                            <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                                <AlertCircle size={16} className="text-amber-600 shrink-0" />
                                <p className="text-xs text-amber-800 flex-1">
                                    ¿Iniciar backup ahora? Esto puede tomar varios minutos.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleBackup}
                                    disabled={backingUp}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {backingUp ? <Loader2 size={12} className="animate-spin" /> : "Sí, respaldar"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(false)}
                                    disabled={backingUp}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-800"
                                >
                                    Cancelar
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <AlertCircle size={16} />
                        <span>{data.message || "No configurado"}</span>
                    </div>
                )}
            </div>
        </Card>
    );
}

// ── Main Page ─────────────────────────────────────────────────────

export default function RendimientoPage() {
    const isReady = useAuthReady();

    const { data, isLoading, error, refetch, isFetching } = useQuery({
        queryKey: ["admin-rendimiento"],
        queryFn: () => rendimientoApi.obtener(),
        staleTime: 30000,
        retry: false,
        refetchOnWindowFocus: false,
        enabled: isReady,
    });

    return (
        <AdminLayout
            title="Rendimiento del Sistema"
            subtitle="Consumo de Cloudinary, almacenamiento de MongoDB y disponibilidad de backups."
        >
            <div className="flex justify-end mb-4">
                <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-brand-dark hover:bg-brand-dark/90 rounded-xl transition-colors disabled:opacity-50"
                >
                    <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
                    {isFetching ? "Actualizando..." : "Actualizar"}
                </button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-20">
                    <RefreshCw size={32} className="animate-pulse text-gray-300" />
                    <span className="ml-3 text-sm text-gray-400">Cargando datos de rendimiento...</span>
                </div>
            ) : error || !data ? (
                <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-2xl border border-red-200 px-5 py-4">
                    <AlertCircle size={18} />
                    <span>
                        {error instanceof Error
                            ? error.message
                            : "No se pudieron cargar los datos de rendimiento. Revisa que el backend esté funcionando."}
                    </span>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        <CloudinaryPanel data={data.cloudinary} />
                        <LocalDbPanel data={data.local_db} />
                        <BackupPanel data={data.backup} onRefetch={() => refetch()} />
                    </div>
                </>
            )}
        </AdminLayout>
    );
}
