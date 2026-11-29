"use client";

// IMPORTACIONES
import Image from "next/image";
import { Image as ImageIcon, Upload, X, CheckCircle2, AlertCircle } from "lucide-react";

// PROPS DEL COMPONENTE
interface FlyerSectionProps {
    preview: string | null;
    flyer: File | null;
    isDragging: boolean;
    errors: Record<string, string>;
    previewLoadError?: boolean;
    handleFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleDragOver: (e: React.DragEvent) => void;
    handleDragLeave: (e: React.DragEvent) => void;
    handleDrop: (e: React.DragEvent) => void;
    removeFlyer: () => void;
    handlePreviewError?: () => void;
}

// COMPONENTE PRINCIPAL
export default function FlyerSection({
    preview,
    flyer,
    isDragging,
    errors,
    previewLoadError = false,
    handleFileInputChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    removeFlyer,
    handlePreviewError
}: FlyerSectionProps) {
    return (
        <div className="bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden">
            <div className="bg-linear-to-r from-primary-blue to-[#2488b8] px-6 py-4 flex items-center gap-3">
                <ImageIcon className="text-white" size={24} />
                <div>
                    <h3 className="font-bold text-white text-lg">Imagen de la Convocatoria</h3>
                    <p className="text-blue-100 text-sm">Flyer o banner promocional (opcional)</p>
                </div>
            </div>
            {/* COMPONENTE PRINCIPAL */}
            <div className="p-6">
                {preview ? (
                    <div className="relative">
                        {previewLoadError && (
                            <p className="mb-3 p-3 text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg">
                                No se ha podido traer la imagen, pero no te preocupes, la imagen aún se mantiene en la convocatoria a menos de que quieras actualizarla.
                            </p>
                        )}
                        <div className={`relative overflow-hidden rounded-xl border-2 ${previewLoadError ? "border-red-300 bg-red-50" : "border-gray-500 bg-gray-50"} aspect-video w-full`}>
                            {!previewLoadError ? (
                                <Image
                                    src={preview}
                                    alt="Vista previa del flyer"
                                    fill
                                    sizes="(max-width: 768px) 100vw, 50vw"
                                    className="object-cover"
                                    unoptimized
                                    onError={handlePreviewError}
                                />
                            ) : (
                                <div className="flex items-center justify-center p-6 text-center aspect-video w-full">
                                    <p className="text-sm text-red-700">
                                        La convocatoria conserva la imagen existente. Si quieres, puedes subir otra para reemplazarla.
                                    </p>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={removeFlyer}
                            className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg transition-colors"
                            aria-label="Eliminar imagen"
                        >
                            <X size={18} />
                        </button>
                        {flyer ? (
                            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                                <CheckCircle2 className="text-green-600 shrink-0" size={18} />
                                <div className="text-sm">
                                    <p className="font-semibold text-green-900">{flyer.name}</p>
                                    <p className="text-green-700">{(flyer.size / 1024).toFixed(1)} KB</p>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                                <CheckCircle2 className="text-green-600 shrink-0" size={18} />
                                <div className="text-sm text-green-800">
                                    <p className="font-semibold">Imagen cargada</p>
                                    <p className="text-xs">Vista previa desde la convocatoria existente.</p>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`relative w-full border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${
                            isDragging
                                ? "border-primary-blue bg-blue-50"
                                : "border-gray-500 hover:border-primary-blue hover:bg-gray-50"
                        }`}
                    >
                        <input
                            id="conv-flyer"
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp,image/svg+xml"
                            onChange={handleFileInputChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="flex flex-col items-center justify-center text-gray-500">
                            <Upload size={56} className="mb-4 text-gray-300" />
                            <p className="text-lg font-semibold mb-1">
                                {isDragging ? "Suelta el archivo aquí" : "Arrastra una imagen o haz clic para seleccionar"}
                            </p>
                            <p className="text-sm text-gray-400">WebP, JPG, PNG o SVG · Máximo 5MB</p>
                        </div>
                    </div>
                )}
                {errors.flyer && (
                    <p className="mt-3 text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle size={14} /> {errors.flyer}
                    </p>
                )}
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-900">
                        <strong>💡 Tip:</strong> Una imagen atractiva aumenta la visibilidad de tu convocatoria. 
                        Se mostrará en la bolsa de empleo y en las notificaciones a egresados.
                    </p>
                </div>
            </div>
        </div>
    );
}
