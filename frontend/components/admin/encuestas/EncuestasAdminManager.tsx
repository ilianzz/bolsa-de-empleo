"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, ChevronLeft, ClipboardList } from "lucide-react";
import { sileo } from "@/lib/sileo";
import { Button } from "@/components/ui/button";
import AdminLayout from "@/components/admin/AdminLayout";
import { useAuthReady } from "@/lib/useAuthFetch";
import { extractErrorMessage } from "@/lib/api";
import { encuestaAdminApi, EncuestaDefinicionItem } from "@/lib/adminApi";

export default function EncuestasAdminManager({
    userRole: role,
    title,
    subtitle,
}: {
    userRole: "egresado" | "empresa";
    title: string;
    subtitle: string;
}) {
    const router = useRouter();
    const isReady = useAuthReady();
    const [items, setItems] = useState<EncuestaDefinicionItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState<EncuestaDefinicionItem | null>(null);

    const loadItems = useCallback(async () => {
        setLoading(true);
        try {
            const data = await encuestaAdminApi.listar(role);
            setItems(data);
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "No se pudieron cargar las encuestas." });
        } finally {
            setLoading(false);
        }
    }, [role]);

    useEffect(() => {
        if (!isReady) return;
        loadItems();
    }, [isReady, loadItems]);

    const handleToggle = async (item: EncuestaDefinicionItem) => {
        try {
            await encuestaAdminApi.toggle(item.id);
            sileo.success({ description: item.activa ? "Encuesta desactivada." : "Encuesta activada." });
            loadItems();
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "No se pudo cambiar el estado." });
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await encuestaAdminApi.eliminar(deleteTarget.id);
            sileo.success({ description: "Encuesta eliminada." });
            setDeleteTarget(null);
            loadItems();
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "No se pudo eliminar la encuesta." });
        }
    };

    const emptyState = useMemo(() => {
        const label = role === "egresado" ? "egresados" : "empresas";
        return `Aún no hay encuestas para ${label}.`;
    }, [role]);

    return (
        <AdminLayout title={title} subtitle={subtitle}>
            <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                    <p className="text-sm text-muted-foreground">{items.length} encuesta{items.length !== 1 ? "s" : ""} registradas</p>
                </div>
                <Button
                    type="button"
                    onClick={() => router.push(`/dashboard/admin/encuestas/builder?rol=${role}`)}
                >
                    <Plus size={16} /> Nueva encuesta
                </Button>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div key={idx} className="h-32 animate-pulse rounded-2xl border border-gray-500 bg-surface" />
                    ))}
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-500 bg-surface p-10 text-center">
                    <ClipboardList size={36} className="mx-auto mb-3 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">{emptyState}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {items.map((item) => (
                        <article key={item.id} className="rounded-2xl border border-gray-500 bg-surface p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h3 className="text-base font-semibold text-foreground">{item.nombre}</h3>
                                    <span className="inline-flex items-center gap-1 mt-0.5 rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                        v{item.version}
                                    </span>
                                </div>
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${item.activa ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                                    {item.activa ? "Activa" : "Inactiva"}
                                </span>
                            </div>

                            <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                                {item.descripcion || "Sin descripción."}
                            </p>

                            <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold uppercase tracking-wider text-blue-700">Campos</span>
                                    <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-blue-100 text-[11px] font-black text-blue-800">
                                        {item.campos.length}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-blue-600/70">campos configurados</p>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-2">
                                <button type="button" onClick={() => router.push(`/dashboard/admin/encuestas/builder?id=${item.id}&rol=${role}`)} className="inline-flex items-center gap-2 rounded-lg border border-gray-500 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted">
                                    <Pencil size={14} /> Gestionar
                                </button>
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => handleToggle(item)} className="inline-flex items-center gap-1 rounded-lg border border-gray-500 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted">
                                        {item.activa ? <ToggleRight size={16} /> : <ToggleLeft size={16} />} {item.activa ? "Desactivar" : "Activar"}
                                    </button>
                                    <button type="button" onClick={() => setDeleteTarget(item)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50">
                                        <Trash2 size={14} /> Eliminar
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl">
                        <h3 className="text-lg font-bold text-foreground">Eliminar encuesta</h3>
                        <p className="mt-2 text-sm text-muted-foreground">¿Seguro que deseas eliminar <span className="font-semibold text-foreground">{deleteTarget.nombre}</span>?</p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-lg border border-gray-500 px-4 py-2 text-sm font-medium text-foreground">Cancelar</button>
                            <button type="button" onClick={handleDelete} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">Eliminar</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="sticky bottom-0 mt-8 flex items-center justify-between gap-3 rounded-2xl border border-gray-500 bg-white/95 backdrop-blur-sm p-4 text-sm shadow-lg">
                <button type="button" onClick={() => window.history.back()} className="inline-flex items-center gap-2 text-muted-foreground transition hover:text-foreground">
                    <ChevronLeft size={16} /> Volver
                </button>
                <p className="text-xs text-muted-foreground">Las encuestas activas alimentarán el estado dinámico y el futuro módulo de estadísticas.</p>
            </div>
        </AdminLayout>
    );
}
