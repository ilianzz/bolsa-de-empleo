"use client";

import React from "react";
import Image from "next/image";
import { User, Upload, Loader2 } from "lucide-react";

interface ProfilePhotoUploaderProps {
    photoPreview: string | null;
    uploading: boolean;
    onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
    nombre?: string;
    apellido?: string;
}

export default function ProfilePhotoUploader({
    photoPreview,
    uploading,
    onPhotoChange,
    nombre,
    apellido,
}: ProfilePhotoUploaderProps) {
    // Generar iniciales si no hay foto
    const iniciales = `${nombre?.charAt(0) || ""}${apellido?.charAt(0) || ""}`.toUpperCase();

    return (
        <div className="bg-panel-bg rounded-xl shadow-sm border border-gray-500 p-6">
            <h3 className="font-semibold text-lg text-gray-800 mb-4 flex items-center gap-2">
                <User size={20} className="text-[#18668F]" />
                Foto de Perfil
            </h3>

            <div className="text-center">
                {/* Contenedor clickeable de la foto */}
                <label
                    htmlFor="profile-photo-upload"
                    className="relative size-40 mx-auto mb-4 rounded-xl overflow-hidden border-4 border-white shadow-lg bg-[#18668F] cursor-pointer hover:shadow-xl transition-shadow block"
                >
                    {photoPreview ? (
                        <Image
                            src={photoPreview}
                            alt="Foto de perfil"
                            fill
                            sizes="(max-width: 768px) 100vw, 160px"
                            className="object-cover"
                            unoptimized
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            {iniciales ? (
                                <span className="text-5xl font-bold text-white">
                                    {iniciales}
                                </span>
                            ) : (
                                <User size={48} className="text-white/70" />
                            )}
                        </div>
                    )}

                    {/* Overlay al hacer hover */}
                    <div className="absolute inset-0 bg-black/0 hover:bg-black/40 transition-all duration-300 flex items-center justify-center opacity-0 hover:opacity-100">
                        <Upload size={32} className="text-white" />
                    </div>
                </label>

                {/* Input file oculto */}
                <input
                    id="profile-photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={onPhotoChange}
                    disabled={uploading}
                    className="hidden"
                    aria-label="Subir foto de perfil"
                />

                {/* Botón de subida */}
                <label
                    htmlFor="profile-photo-upload"
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer transition-all active:scale-95 ${
                        uploading
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-[#18668F] text-white hover:shadow-lg'
                    }`}
                >
                    {uploading ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Subiendo...</span>
                        </>
                    ) : (
                        <>
                            <Upload size={16} />
                            <span>{photoPreview ? "Cambiar Foto" : "Subir Foto"}</span>
                        </>
                    )}
                </label>

                {/* Texto informativo */}
                <p className="text-xs text-gray-500 mt-3">
                    PNG, JPG o WebP hasta 5MB
                </p>
                <p className="text-xs text-gray-400 mt-1">
                    Tamaño recomendado: 400x400 píxeles
                </p>
            </div>
        </div>
    );
}
