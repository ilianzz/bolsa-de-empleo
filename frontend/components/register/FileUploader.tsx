import { useState } from "react";
import { FileText, Upload, X, Lock } from "lucide-react";
import Image from "next/image";
import { sileo } from "@/lib/sileo";
import { PdfViewerModal } from "@/components/shared/PdfViewerModal";

interface FileUploaderProps {
    nombre: string;
    valor: string;
    isReadOnly: boolean;
    hasError: boolean;
    onChange: (name: string, value: string) => void;
    colors: Record<string, any>;
    nombreUsuario?: string;
    cloudinaryFolder?: string;
}

const isImageFile = (url: string) => /\.(jpeg|jpg|gif|png)$/i.test(url);

export const FileUploader = ({
    nombre,
    valor,
    isReadOnly,
    hasError,
    onChange,
    colors,
    nombreUsuario,
    cloudinaryFolder = "convocatorias"
}: FileUploaderProps) => {
    const [pdfModalOpen, setPdfModalOpen] = useState(false);

    return (
        <div className="space-y-3">
            <PdfViewerModal
                isOpen={pdfModalOpen}
                title={nombreUsuario ? `CV_${nombreUsuario.replace(/\s+/g, "_")}.pdf` : `CV — ${nombre || "Documento"}`}
                url={valor || null}
                nombreUsuario={nombreUsuario}
                onClose={() => setPdfModalOpen(false)}
            />
            <div className={`relative w-full border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 min-h-60 flex flex-col items-center justify-center ${
                hasError 
                    ? 'border-red-300 bg-red-50' 
                    : isReadOnly 
                        ? 'border-gray-500 bg-gray-50' 
                        : 'border-gray-500 hover:border-blue-400 bg-white group-hover:shadow-md'
            }`}>
                {isReadOnly && (
                    <div className="absolute top-3 right-3 text-amber-500 opacity-60">
                        <Lock size={16} />
                    </div>
                )}
                
                {valor ? (
                    <div className="flex flex-col items-center gap-4 w-full relative z-10">
                        {isImageFile(valor) ? (
                            <div className="relative size-32 rounded-xl overflow-hidden shadow-lg border-4 border-white">
                                <Image 
                                    src={valor}
                                    alt="Vista previa" 
                                    fill 
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    className="object-cover transition-transform hover:scale-110" 
                                />
                            </div>
                        ) : (
                            <div 
                                className="size-16 rounded-xl flex items-center justify-center shadow-lg border-2"
                                style={{ 
                                    backgroundColor: colors.light, 
                                    borderColor: colors.primary,
                                    color: colors.primary 
                                }}
                            >
                                <FileText size={28} />
                            </div>
                        )}

                        <div className="text-center space-y-3">
                            <div className="text-sm font-semibold text-gray-700">
                                ✓ Archivo cargado exitosamente
                            </div>
                            <div className="flex gap-2 justify-center">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (valor && !isImageFile(valor)) {
                                            setPdfModalOpen(true);
                                        } else {
                                            window.open(valor, '_blank');
                                        }
                                    }}
                                    className="text-xs text-blue-600 hover:text-blue-800 hover:underline font-medium px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors border border-blue-200"
                                >
                                    Ver archivo
                                </button>
                                {!isReadOnly && (
                                    <button
                                        type="button"
                                        onClick={() => onChange(nombre, "")}
                                        className="text-xs font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors border border-red-200 hover:border-red-300"
                                    >
                                        Cambiar archivo
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center gap-3 relative z-10 py-4">
                        <div 
                            className={`size-20 rounded-full flex items-center justify-center shadow-lg shrink-0 transition-transform hover:scale-110 ${
                                isReadOnly 
                                    ? 'bg-gray-100 text-gray-400' 
                                    : 'text-white cursor-pointer'
                            }`}
                            style={{ backgroundColor: isReadOnly ? '#f3f4f6' : colors.secondary }}
                        >
                            <Upload size={32} strokeWidth={1.5} />
                        </div>
                        <div className="text-center space-y-1">
                            <p className="text-sm font-semibold text-gray-700 leading-tight">
                                {isReadOnly ? 'No hay archivo cargado' : 'Selecciona un archivo o arrástralo'}
                            </p>
                            <p className="text-xs text-gray-500">
                                JPG, PNG, PDF • Máx 5MB
                            </p>
                        </div>
                    </div>
                )}

                {!isReadOnly && !valor && (
                    <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50"
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            if (file.size > 5 * 1024 * 1024) {
                                sileo.error({ 
                                    title: "Archivo muy grande", 
                                    description: "El archivo no puede superar los 5MB" 
                                });
                                return;
                            }

                            try {
                                sileo.info({ description: "Subiendo archivo..." });
                                
                                const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

                                if (isPdf) {
                                    // PDFs must go through the backend SDK upload so Cloudinary
                                    // does NOT append .pdf to the delivery URL (the account ACL
                                    // blocks raw URLs with .pdf extension).
                                    const { egresadoApi } = await import('@/lib/egresadoApi');
                                    const result = await egresadoApi.subirCV(file);
                                    onChange(nombre, result.cv_documento.ruta);
                                    sileo.success({ description: "Archivo subido exitosamente" });
                                } else {
                                    const { empresaApi } = await import('@/lib/empresaApi');
                                    const firmaData = await empresaApi.obtenerFirmaCloudinary(cloudinaryFolder);
                                    
                                    const uploadData = new FormData();
                                    uploadData.append("file", file);
                                    uploadData.append("api_key", firmaData.api_key);
                                    uploadData.append("timestamp", firmaData.timestamp.toString());
                                    uploadData.append("signature", firmaData.signature);
                                    uploadData.append("folder", firmaData.folder);
                                    if (firmaData.public_id) {
                                        uploadData.append("public_id", firmaData.public_id);
                                    }

                                    const cloudRes = await fetch(
                                        `https://api.cloudinary.com/v1_1/${firmaData.cloud_name}/auto/upload`, 
                                        {
                                            method: 'POST',
                                            body: uploadData
                                        }
                                    );

                                    const cloudData = await cloudRes.json();

                                    if (cloudData.secure_url) {
                                        onChange(nombre, cloudData.secure_url);
                                        sileo.success({ description: "Archivo subido exitosamente" });
                                    } else {
                                        throw new Error("Error en la respuesta de Cloudinary");
                                    }
                                }
                            } catch (err: unknown) {
                                console.error("Error subiendo archivo:", err);
                                sileo.error({ 
                                    title: "Error de carga",
                                    description: "No se pudo subir el archivo" 
                                });
                            }
                        }}
                    />
                )}
            </div>
        </div>
    );
};
