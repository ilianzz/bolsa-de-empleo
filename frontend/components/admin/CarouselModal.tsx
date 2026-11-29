"use client";

// IMPORTACIONES
import { useState } from "react";
import Image from "next/image";
import { Save, ImageIcon, Loader2 } from "lucide-react";
import { CarouselItem } from "@/lib/types";
import { ModalShell } from "@/components/ui/modal";

// INTERFAZ
export interface CarouselFormFields {
    titulo: string;
    descripcion: string;
    orden: number;
    isActive: boolean;
    imageFile: File | null;
    previewUrl: string | null;
}

// INTERFAZ
interface CarouselModalProps {
    editingItem: CarouselItem | null;
    form: CarouselFormFields;
    saving: boolean;
    onClose: () => void;
    onSave: (e: React.FormEvent) => void;
    onImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onFormChange: (patch: Partial<CarouselFormFields>) => void;
}

// COMPONENTE PRINCIPAL
export default function CarouselModal({
    editingItem,
    form,
    saving,
    onClose,
    onSave,
    onImageChange,
    onFormChange,
}: CarouselModalProps) {
    const [isDragOver, setIsDragOver] = useState(false);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    };
    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
    };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            // Reutilizar validación existente vía onImageChange creando un evento sintético
            const syntheticEvent = {
                target: { files: [file] },
            } as unknown as React.ChangeEvent<HTMLInputElement>;
            onImageChange(syntheticEvent);
        }
    };

    return (
        <ModalShell
            open={true}
            onClose={onClose}
            maxWidth="xl"
            title={editingItem ? "Editar Item" : "Nuevo Item de Carrusel"}
            footer={
                <div className="flex justify-end gap-3 w-full">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onSave}
                        disabled={saving}
                        className="px-6 py-2 bg-primary-green text-white font-medium rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-70"
                    >
                        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        {editingItem ? "Actualizar" : "Guardar"}
                    </button>
                </div>
            }
        >
            <form onSubmit={onSave} className="space-y-5">
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label htmlFor="carousel-image" className="block text-sm font-bold text-gray-700 uppercase tracking-wider">
                            Imagen de Fondo
                        </label>
                        <span className="text-[10px] font-bold text-primary-orange bg-primary-orange/10 px-2 py-0.5 rounded-full">
                            RECOMENDADO: WEBP
                        </span>
                    </div>
                    
                    <div
                        role="button"
                        tabIndex={0}
                        onClick={() => document.getElementById('carousel-image')?.click()}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                document.getElementById('carousel-image')?.click();
                            }
                        }}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`w-full aspect-video max-h-60 min-h-[220px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden group shadow-sm bg-gray-50/50 ${
                            isDragOver
                                ? "border-primary-green bg-green-50/50 border-solid"
                                : "border-gray-200 hover:bg-gray-50 hover:border-primary-green"
                        }`}
                    >
                        {form.previewUrl ? (
                            <>
                                <Image src={form.previewUrl} alt="Preview" fill sizes="(max-width: 512px) 100vw, 512px" className="object-cover" unoptimized />
                                <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-all duration-300">
                                    <ImageIcon size={32} className="text-white mb-2" />
                                    <span className="text-white text-xs font-bold uppercase tracking-widest">Cambiar imagen</span>
                                </div>
                            </>
                        ) : (
                            <div className="text-center p-4">
                                <div className="size-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-green/10 transition-colors shadow-sm border border-gray-100">
                                    <ImageIcon size={28} className="text-gray-400 group-hover:text-primary-green" />
                                </div>
                                <span className="text-sm font-semibold text-gray-700 block mb-1">Click para seleccionar</span>
                                <span className="text-xs text-gray-400">O arrastra y suelta aquí</span>
                            </div>
                        )}
                        <input
                            id="carousel-image"
                            type="file"
                            onChange={onImageChange}
                            accept="image/webp,image/png,image/jpeg"
                            className="hidden"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50/50 rounded-xl border border-blue-100 shadow-sm">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></div>
                            <span className="text-[10px] font-bold text-blue-700 uppercase">Formatos: WEBP, PNG, JPG</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-amber-50/50 rounded-xl border border-amber-100 shadow-sm">
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></div>
                            <span className="text-[10px] font-bold text-amber-700 uppercase">Tamaño Máx: 2MB</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-purple-50/50 rounded-xl border border-purple-100 shadow-sm">
                            <div className="w-1.5 h-1.5 rounded-full bg-purple-400"></div>
                            <span className="text-[10px] font-bold text-purple-700 uppercase">Resolución: 1920x1080px</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-green-50/50 rounded-xl border border-green-100 shadow-sm">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            <span className="text-[10px] font-bold text-green-700 uppercase">Orientación: Horizontal</span>
                        </div>
                    </div>

                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                        <p className="text-[10px] text-gray-500 leading-tight italic">
                            💡 **Tip Profesional:** Para fotos de cámara o celular, captura siempre en **modo horizontal**. Mantén los elementos importantes en el centro para evitar recortes en dispositivos móviles.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div>
                        <label htmlFor="carousel-titulo" className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                        <input
                            id="carousel-titulo"
                            type="text"
                            value={form.titulo}
                            onChange={e => onFormChange({ titulo: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-500 rounded-lg outline-none focus:border-primary-green"
                            placeholder="Título que aparecerá en el carrusel"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="carousel-desc" className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                        <textarea
                            id="carousel-desc"
                            value={form.descripcion}
                            onChange={e => onFormChange({ descripcion: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-500 rounded-lg outline-none focus:border-primary-green"
                            rows={3}
                            placeholder="Contenido descriptivo..."
                        />
                    </div>
                    <input type="hidden" name="enlace" value="/bolsa-de-empleo" />
                    <input type="hidden" name="texto_boton" value="Ver ofertas" />
                    <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={e => onFormChange({ isActive: e.target.checked })}
                                className="size-4 text-primary-green rounded"
                            />
                            <span className="text-sm font-medium text-gray-700">Activo</span>
                        </label>
                        <div>
                            <label htmlFor="carousel-orden" className="text-sm font-medium text-gray-700 mr-2">Orden:</label>
                            <input
                                id="carousel-orden"
                                type="number"
                                value={form.orden}
                                onChange={e => onFormChange({ orden: parseInt(e.target.value) })}
                                className="w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm"
                            />
                        </div>
                    </div>
                </div>
            </form>
        </ModalShell>
    );
}
