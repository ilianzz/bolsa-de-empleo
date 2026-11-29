"use client";

import React from "react";
import Image from "next/image";
import { Building2, Upload, Loader2 } from "lucide-react";

interface EmpresaLogoUploaderProps {
    logoPreview: string | null;
    uploading: boolean;
    onLogoChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
    razonSocial?: string;
}

export default function EmpresaLogoUploader({
    logoPreview,
    uploading,
    onLogoChange,
    razonSocial,
}: EmpresaLogoUploaderProps) {
    const iniciales = razonSocial?.slice(0, 2).toUpperCase() || "EM";

    return (
        <div className="bg-panel-bg rounded-xl shadow-sm border border-gray-500 p-6">
            <h3 className="font-semibold text-lg text-gray-800 mb-4 flex items-center gap-2">
                <Building2 size={20} className="text-[#18668F]" />
                Logo Corporativo
            </h3>

            <div className="text-center">
                <label
                    htmlFor="empresa-logo-upload"
                    className="relative size-40 mx-auto mb-4 rounded-xl overflow-hidden border-4 border-white shadow-lg bg-[#18668F] cursor-pointer hover:shadow-xl transition-shadow block"
                >
                    {logoPreview ? (
                        <Image
                            src={logoPreview}
                            alt="Logo de la empresa"
                            fill
                            sizes="(max-width: 768px) 100vw, 160px"
                            className="object-contain p-2"
                            unoptimized
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            <span className="text-5xl font-bold text-white">
                                {iniciales}
                            </span>
                        </div>
                    )}

                    <div className="absolute inset-0 bg-black/0 hover:bg-black/40 transition-all duration-300 flex items-center justify-center opacity-0 hover:opacity-100">
                        <Upload size={32} className="text-white" />
                    </div>
                </label>

                <input
                    id="empresa-logo-upload"
                    type="file"
                    accept="image/*"
                    onChange={onLogoChange}
                    disabled={uploading}
                    className="hidden"
                    aria-label="Subir logo corporativo"
                />

                <label
                    htmlFor="empresa-logo-upload"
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
                            <span>{logoPreview ? "Cambiar Logo" : "Subir Logo"}</span>
                        </>
                    )}
                </label>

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
