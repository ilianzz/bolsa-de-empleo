"use client";

import React, { useEffect, useReducer, useCallback, useState } from "react";
import Image from "next/image";
import AdminLayout from "@/components/admin/AdminLayout";
import { videoApi, VideoItem } from "@/lib/adminApi";
import { Plus, Edit, Trash2, Save, X, Loader2, ArrowUp, ArrowDown, Youtube, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";

type State = {
    items: VideoItem[];
    loading: boolean;
    saving: boolean;
    isModalOpen: boolean;
    editingItem: VideoItem | null;
    form: {
        titulo: string;
        descripcion: string;
        youtubeUrl: string;
        orden: number;
        isActive: boolean;
    }
};

type Action =
    | { type: "SET_ITEMS"; payload: VideoItem[] }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_SAVING"; payload: boolean }
    | { type: "OPEN_MODAL"; item?: VideoItem }
    | { type: "CLOSE_MODAL" }
    | { type: "UPDATE_FORM"; field: string; value: unknown };

const initialState: State = {
    items: [],
    loading: true,
    saving: false,
    isModalOpen: false,
    editingItem: null,
    form: {
        titulo: "",
        descripcion: "",
        youtubeUrl: "",
        orden: 1,
        isActive: true
    }
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_ITEMS": return { ...state, items: action.payload };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_SAVING": return { ...state, saving: action.payload };
        case "OPEN_MODAL":
            if (action.item) {
                return {
                    ...state,
                    isModalOpen: true,
                    editingItem: action.item,
                    form: {
                        titulo: action.item.titulo,
                        descripcion: action.item.descripcion || "",
                        youtubeUrl: action.item.youtube_url,
                        orden: action.item.orden,
                        isActive: action.item.is_active
                    }
                };
            }
            return {
                ...state,
                isModalOpen: true,
                editingItem: null,
                form: { ...initialState.form, orden: state.items.length + 1 }
            };
        case "CLOSE_MODAL": return { ...state, isModalOpen: false, editingItem: null };
        case "UPDATE_FORM": return { ...state, form: { ...state.form, [action.field]: action.value } };
        default: return state;
    }
}

export default function VideosAdminPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { items, loading, saving, isModalOpen, editingItem, form } = state;
    const isReady = useAuthReady();
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
    const [eliminando, setEliminando] = useState(false);

    const loadItems = useCallback(async () => {
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            const data = await videoApi.getVideos();
            dispatch({ type: "SET_ITEMS", payload: data });
        } catch (error) {
            console.error("Error cargando videos:", error);
        } finally {
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, []);

    useEffect(() => {
        if (!isReady) return;
        loadItems();
    }, [isReady, loadItems]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.titulo || !form.youtubeUrl) {
            sileo.error({ description: "Título y URL de YouTube son obligatorios" });
            return;
        }

        if (!form.youtubeUrl.includes("youtube.com") && !form.youtubeUrl.includes("youtu.be")) {
            sileo.error({ description: "Por favor ingrese una URL de YouTube válida" });
            return;
        }

        dispatch({ type: "SET_SAVING", payload: true });
        const payload = {
            titulo: form.titulo,
            descripcion: form.descripcion,
            youtube_url: form.youtubeUrl,
            orden: form.orden,
            is_active: form.isActive
        };

        try {
            if (editingItem) {
                const itemId = editingItem.id || editingItem._id;
                await videoApi.updateVideo(itemId!, payload);
                sileo.success({ description: "Video actualizado correctamente." });
            } else {
                await videoApi.createVideo(payload);
                sileo.success({ description: "Video creado correctamente." });
            }
            dispatch({ type: "CLOSE_MODAL" });
            loadItems();
        } catch (error: unknown) {
            sileo.error({ description: extractErrorMessage(error) || "Error al guardar video" });
        } finally {
            dispatch({ type: "SET_SAVING", payload: false });
        }
    };

    const handleDelete = (id: string) => {
        setDeleteModal({ isOpen: true, id });
    };

    const confirmDelete = async () => {
        if (!deleteModal.id) return;
        setEliminando(true);
        try {
            await videoApi.deleteVideo(deleteModal.id);
            sileo.success({ description: "Video eliminado correctamente." });
            loadItems();
            setDeleteModal({ isOpen: false, id: null });
        } catch (error) {
            sileo.error({ description: "Error al eliminar el video." });
        } finally {
            setEliminando(false);
        }
    };

    const handleMove = async (index: number, direction: "up" | "down") => {
        const newItems = [...items];
        if (direction === "up" && index > 0) {
            [newItems[index], newItems[index - 1]] = [newItems[index - 1], newItems[index]];
        } else if (direction === "down" && index < newItems.length - 1) {
            [newItems[index], newItems[index + 1]] = [newItems[index + 1], newItems[index]];
        } else return;

        const reordered = newItems.map((item, idx) => ({ ...item, orden: idx + 1 }));
        dispatch({ type: "SET_ITEMS", payload: reordered });

        try {
            await videoApi.reorderVideos(reordered.map(i => ({ id: (i.id || i._id)!, orden: i.orden })));
        } catch {
            loadItems();
        }
    };

    const getYouTubeThumbnail = (url: string) => {
        try {
            let videoId = "";
            if (url.includes("v=")) videoId = url.split("v=")[1].split("&")[0];
            else if (url.includes("youtu.be/")) videoId = url.split("youtu.be/")[1].split("?")[0];
            return videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : null;
        } catch { return null; }
    };

    return (
        <AdminLayout title="Gestión de Videos" subtitle="Administra los videos informativos que aparecen en la landing page">
            <div className="mb-6 flex justify-between items-center">
                <div className="flex flex-col">
                    <h2 className="text-lg font-semibold text-gray-800">Videos Informativos</h2>
                    <p className="text-sm text-gray-500">{items.length} videos registrados</p>
                </div>
                <Button
                    type="button"
                    onClick={() => dispatch({ type: "OPEN_MODAL" })}
                >
                    <Plus size={18} /> Nuevo Video
                </Button>
            </div>

            {loading ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[600px]">
                        <thead className="sticky top-0 z-[1]">
                            <tr className="border-b border-gray-500 bg-surface-strong">
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Orden</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Miniatura</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Contenido</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Estado</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <tr key={`sk-${i}`} className="border-b border-gray-500">
                                    {Array.from({ length: 5 }).map((__, j) => (
                                        <td key={`sk-${i}-${j}`} className="px-3 py-3">
                                            <div className="h-3 bg-gray-100 rounded animate-pulse" />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="bg-panel-bg rounded-xl shadow-sm border border-gray-500 overflow-x-auto">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[600px]">
                        <thead>
                            <tr className="border-b border-gray-500 bg-surface-strong">
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Orden</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Miniatura</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Contenido</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Estado</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-14 text-center text-gray-400 text-sm">No hay videos registrados.</td>
                                </tr>
                            ) : (
                                items.map((item, index) => {
                                    const itemId = item.id || item._id;
                                    const thumb = getYouTubeThumbnail(item.youtube_url);
                                    return (
                                        <tr key={itemId || index} className="hover:bg-blue-50/30 transition-colors border-b border-gray-500">
                                            <td className="px-3 py-2.5 text-center text-xs">
                                                <div className="flex flex-col gap-1 items-center">
                                                    <button type="button" onClick={() => handleMove(index, "up")} disabled={index === 0} className="p-0.5 hover:bg-gray-100 rounded disabled:opacity-30 text-gray-500"><ArrowUp size={12} /></button>
                                                    <span className="text-[10px] font-mono text-gray-400">{item.orden}</span>
                                                    <button type="button" onClick={() => handleMove(index, "down")} disabled={index === items.length - 1} className="p-0.5 hover:bg-gray-100 rounded disabled:opacity-30 text-gray-500"><ArrowDown size={12} /></button>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs">
                                                <div className="relative w-28 h-16 rounded-lg overflow-hidden border border-gray-500 bg-gray-100 flex items-center justify-center">
                                                    {thumb ? <Image src={thumb} alt={item.titulo} fill sizes="112px" className="object-cover" unoptimized /> : <Youtube size={24} className="text-gray-400" />}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs">
                                                <div className="font-semibold text-gray-900 text-xs">{item.titulo}</div>
                                                <div className="text-[10px] text-gray-500 line-clamp-1">{item.descripcion}</div>
                                                <a href={item.youtube_url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-500 flex items-center gap-1 mt-0.5 hover:underline">{item.youtube_url} <ExternalLink size={9} /></a>
                                            </td>
                                            <td className="px-3 py-2.5 text-center text-xs">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{item.is_active ? 'Activo' : 'Inactivo'}</span>
                                            </td>
                                            <td className="px-3 py-2.5 text-center text-xs">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button type="button" onClick={() => dispatch({ type: "OPEN_MODAL", item })} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit size={14} /></button>
                                                    <button type="button" onClick={() => handleDelete(itemId!)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-gray-800 text-lg">{editingItem ? "Editar Video" : "Nuevo Video"}</h3>
                            <button type="button" onClick={() => dispatch({ type: "CLOSE_MODAL" })} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4">
                            <div>
                                <label htmlFor="videoTitulo" className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                                <input id="videoTitulo" type="text" value={form.titulo} onChange={e => dispatch({ type: "UPDATE_FORM", field: "titulo", value: e.target.value })} className="w-full px-3 py-2 border border-gray-500 rounded-lg outline-none focus:border-primary-green" placeholder="Título del video" required />
                            </div>
                            <div>
                                <label htmlFor="videoUrl" className="block text-sm font-medium text-gray-700 mb-1">URL de YouTube</label>
                                <div className="flex gap-2">
                                    <input id="videoUrl" type="text" value={form.youtubeUrl} onChange={e => dispatch({ type: "UPDATE_FORM", field: "youtubeUrl", value: e.target.value })} className="w-full px-3 py-2 border border-gray-500 rounded-lg outline-none focus:border-primary-green" placeholder="https://..." required />
                                    {getYouTubeThumbnail(form.youtubeUrl) && <div className="relative w-16 h-10 border rounded shrink-0 overflow-hidden"><Image src={getYouTubeThumbnail(form.youtubeUrl)!} alt="Prev" fill sizes="64px" className="object-cover" unoptimized /></div>}
                                </div>
                            </div>
                            <div>
                                <label htmlFor="videoDesc" className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                                <textarea id="videoDesc" value={form.descripcion} onChange={e => dispatch({ type: "UPDATE_FORM", field: "descripcion", value: e.target.value })} className="w-full px-3 py-2 border border-gray-500 rounded-lg outline-none focus:border-primary-green" rows={3} placeholder="Descripción..." />
                            </div>
                            <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={form.isActive} onChange={e => dispatch({ type: "UPDATE_FORM", field: "isActive", value: e.target.checked })} className="size-4 text-primary-green rounded" />
                                    <span className="text-sm font-medium text-gray-700">Activo</span>
                                </label>
                                <div>
                                    <label htmlFor="videoOrden" className="text-sm font-medium text-gray-700 mr-2">Orden:</label>
                                    <input id="videoOrden" type="number" value={form.orden} onChange={e => dispatch({ type: "UPDATE_FORM", field: "orden", value: parseInt(e.target.value) })} className="w-20 px-2 py-1 border border-gray-500 rounded-lg text-sm" />
                                </div>
                            </div>
                        </form>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button type="button" onClick={() => dispatch({ type: "CLOSE_MODAL" })} className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg">Cancelar</button>
                            <button type="button" onClick={handleSave} disabled={saving} className="px-6 py-2 bg-primary-green text-white font-medium rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-70">
                                {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                                {editingItem ? "Actualizar" : "Guardar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmActionModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, id: null })}
                onConfirm={confirmDelete}
                title="¿Eliminar este video?"
                description="Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
                isLoading={eliminando}
            />
        </AdminLayout>
    );
}
