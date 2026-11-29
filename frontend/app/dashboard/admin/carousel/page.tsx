"use client";

import { useEffect, useReducer, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import CarouselModal, { CarouselFormFields } from "@/components/admin/CarouselModal";
import { carouselApi } from "@/lib/adminApi";
import { CarouselItem } from "@/lib/types";
import { Plus, Edit, Trash2, Loader2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";

interface PageState {
    items: CarouselItem[];
    loading: boolean;
    saving: boolean;
    isModalOpen: boolean;
    editingItem: CarouselItem | null;
    form: CarouselFormFields;
}

type PageAction =
    | { type: "LOAD_START" }
    | { type: "LOAD_DONE"; items: CarouselItem[] }
    | { type: "SAVE_START" }
    | { type: "SAVE_DONE" }
    | { type: "REORDER"; items: CarouselItem[] }
    | { type: "OPEN_MODAL"; editingItem: CarouselItem | null; form: CarouselFormFields }
    | { type: "CLOSE_MODAL" }
    | { type: "SET_FORM"; form: Partial<CarouselFormFields> };

const emptyForm: CarouselFormFields = {
    titulo: "",
    descripcion: "",
    orden: 0,
    isActive: true,
    imageFile: null,
    previewUrl: null,
};

function reducer(state: PageState, action: PageAction): PageState {
    switch (action.type) {
        case "LOAD_START": return { ...state, loading: true };
        case "LOAD_DONE": return { ...state, loading: false, items: Array.isArray(action.items) ? action.items : [] };
        case "SAVE_START": return { ...state, saving: true };
        case "SAVE_DONE": return { ...state, saving: false, isModalOpen: false };
        case "REORDER": return { ...state, items: action.items };
        case "OPEN_MODAL": return { ...state, isModalOpen: true, editingItem: action.editingItem, form: action.form };
        case "CLOSE_MODAL": return { ...state, isModalOpen: false };
        case "SET_FORM": return { ...state, form: { ...state.form, ...action.form } };
    }
}

const initialState: PageState = {
    items: [],
    loading: true,
    saving: false,
    isModalOpen: false,
    editingItem: null,
    form: emptyForm,
};

export default function CarouselAdminPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
    const [eliminando, setEliminando] = useState(false);

    const loadItems = async () => {
        dispatch({ type: "LOAD_START" });
        try {
            const data = await carouselApi.getCarouselItems();
            dispatch({ type: "LOAD_DONE", items: Array.isArray(data) ? data : [] });
        } catch (error) {
            console.error("Error cargando items:", error);
            dispatch({ type: "LOAD_DONE", items: [] });
        }
    };

    useEffect(() => {
        loadItems();
    }, []);

    const handleOpenModal = (item?: CarouselItem) => {
        if (item) {
            const imgUrl = item.imagen_url?.startsWith('http')
                ? item.imagen_url
                : item.imagen_url; // Usar ruta relativa para el proxy
            dispatch({
                type: "OPEN_MODAL",
                editingItem: item,
                form: {
                    titulo: item.titulo,
                    descripcion: item.descripcion || "",
                    orden: item.orden,
                    isActive: item.is_active,
                    imageFile: null,
                    previewUrl: imgUrl,
                },
            });
        } else {
            if ((Array.isArray(state.items) ? state.items.length : 0) >= 4) {
                sileo.error({ description: "Has alcanzado el límite máximo de 4 publicaciones." });
                return;
            }
            dispatch({
                type: "OPEN_MODAL",
                editingItem: null,
                form: { ...emptyForm, orden: state.items.length + 1 },
            });
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validar formato
            const allowedTypes = ["image/webp", "image/png", "image/jpeg", "image/jpg"];
            if (!allowedTypes.includes(file.type)) {
                sileo.error({ 
                    title: "Formato no permitido",
                    description: "Por favor sube imágenes en formato WEBP, PNG o JPG para asegurar el mejor rendimiento." 
                });
                return;
            }

            // Validar tamaño (2MB = 2 * 1024 * 1024 bytes)
            const maxSize = 2 * 1024 * 1024;
            if (file.size > maxSize) {
                sileo.error({ 
                    title: "Imagen demasiado pesada",
                    description: "El tamaño máximo permitido es de 2MB. Optimiza tu imagen antes de subirla." 
                });
                return;
            }

            dispatch({ type: "SET_FORM", form: { imageFile: file, previewUrl: URL.createObjectURL(file) } });
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const { form, editingItem } = state;
        if (!form.titulo || (!form.imageFile && !editingItem)) {
            sileo.error({ description: "Título e Imagen son obligatorios" });
            return;
        }
        dispatch({ type: "SAVE_START" });
        const formData = new FormData();
        formData.append("titulo", form.titulo);
        formData.append("descripcion", form.descripcion);
        formData.append("enlace", "/bolsa-de-empleo");
        formData.append("texto_boton", "Ver ofertas");
        formData.append("orden", form.orden.toString());
        formData.append("is_active", String(form.isActive));
        if (form.imageFile) formData.append("file", form.imageFile);

        try {
            if (editingItem) {
                const itemId = editingItem.id || (editingItem as { _id?: string })._id || "";
                await carouselApi.updateCarouselItem(itemId, formData);
                sileo.success({ description: "Item del carrusel actualizado correctamente." });
            } else {
                await carouselApi.createCarouselItem(formData);
                sileo.success({ description: "Item del carrusel creado correctamente." });
            }
            dispatch({ type: "SAVE_DONE" });
            loadItems();
        } catch (rawError: unknown) {
            sileo.error({ description: extractErrorMessage(rawError) || "Error al guardar item" });
            dispatch({ type: "SAVE_DONE" });
        }
    };

    const handleDelete = (id: string) => {
        setDeleteModal({ isOpen: true, id });
    };

    const confirmDelete = async () => {
        if (!deleteModal.id) return;
        setEliminando(true);
        try {
            await carouselApi.deleteCarouselItem(deleteModal.id);
            sileo.success({ description: "Item eliminado correctamente." });
            loadItems();
            setDeleteModal({ isOpen: false, id: null });
        } catch (error) {
            console.error(error);
            sileo.error({ description: "Error al eliminar el item." });
        } finally {
            setEliminando(false);
        }
    };

    const handleMove = async (index: number, direction: "up" | "down") => {
        const newItems = [...state.items];
        if (direction === "up" && index > 0) {
            [newItems[index], newItems[index - 1]] = [newItems[index - 1], newItems[index]];
        } else if (direction === "down" && index < newItems.length - 1) {
            [newItems[index], newItems[index + 1]] = [newItems[index + 1], newItems[index]];
        } else {
            return;
        }
        const reordered = newItems.map((item, idx) => ({ ...item, orden: idx + 1 }));
        dispatch({ type: "REORDER", items: reordered });
        try {
            await carouselApi.reorderCarouselItems(reordered.map(i => ({
                id: i.id || (i as { _id?: string })._id || "",
                orden: i.orden,
            })));
        } catch (error) {
            console.error("Error reordenando", error);
            loadItems();
        }
    };

    const { items, loading, saving, isModalOpen, editingItem, form } = state;

    return (
        <AdminLayout title="Gestión de Carrusel" subtitle="Administra las imágenes y textos de la página principal">
            <div className="mb-6 flex justify-between items-center">
                <div className="flex flex-col">
                    <h2 className="text-lg font-semibold text-gray-800">Items del Carrusel</h2>
                    <p className="text-sm text-gray-500">{(Array.isArray(items) ? items.length : 0)} de 4 publicaciones permitidas</p>
                </div>
                <Button
                    type="button"
                    onClick={() => handleOpenModal()}
                    disabled={(Array.isArray(items) ? items.length : 0) >= 4}
                >
                    <Plus size={18} /> Nuevo Item
                </Button>
            </div>

            {loading ? (
                <div className="overflow-auto flex-grow relative">
                    <table className="w-full text-[11px] border-separate border-spacing-0 min-w-[600px]">
                        <thead className="sticky top-0 z-[1]">
                            <tr className="border-b border-gray-500 bg-surface-strong">
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Orden</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Imagen</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Contenido</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Estado</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {Array.from({ length: 4 }).map((_, i) => (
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
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Imagen</th>
                                <th className="text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Contenido</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Estado</th>
                                <th className="text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-500">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {(Array.isArray(items) ? items.length : 0) === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-14 text-center text-gray-400 text-sm">No hay items en el carrusel. ¡Agrega uno!</td>
                                </tr>
                            ) : (
                                (Array.isArray(items) ? items : []).map((item, index) => {
                                    const itemId = item.id || (item as { _id?: string })._id || "";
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
                                                <div className="relative w-24 h-16 rounded-lg overflow-hidden border border-gray-500 bg-gray-100">
                                                    <Image src={item.imagen_url?.startsWith('http') ? item.imagen_url : item.imagen_url} alt={item.titulo} fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover rounded-lg" />
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs">
                                                <div className="font-semibold text-gray-900 text-xs">{item.titulo}</div>
                                                <div className="text-[10px] text-gray-500 line-clamp-1">{item.descripcion}</div>
                                            </td>
                                            <td className="px-3 py-2.5 text-center text-xs">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{item.is_active ? 'Activo' : 'Inactivo'}</span>
                                            </td>
                                            <td className="px-3 py-2.5 text-center text-xs">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button type="button" onClick={() => handleOpenModal(item)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit size={14} /></button>
                                                    <button type="button" onClick={() => handleDelete(itemId)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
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
                <CarouselModal
                    editingItem={editingItem}
                    form={form}
                    saving={saving}
                    onClose={() => dispatch({ type: "CLOSE_MODAL" })}
                    onSave={handleSave}
                    onImageChange={handleImageChange}
                    onFormChange={(patch) => dispatch({ type: "SET_FORM", form: patch })}
                />
            )}
            <ConfirmActionModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, id: null })}
                onConfirm={confirmDelete}
                title="¿Eliminar este item del carrusel?"
                description="Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
                isLoading={eliminando}
            />
        </AdminLayout>
    );
}
