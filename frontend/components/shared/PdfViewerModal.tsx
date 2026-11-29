"use client";

import React, { useEffect, useState, useCallback } from "react";
import { X, ExternalLink, Download, AlertTriangle } from "lucide-react";

interface PdfViewerModalProps {
    isOpen: boolean;
    title: string;
    url: string | null;
    nombreUsuario?: string;
    onClose: () => void;
}

export function PdfViewerModal({ isOpen, title, url, nombreUsuario, onClose }: PdfViewerModalProps) {
    const [loadError, setLoadError] = useState(false);
    const [errorDetail, setErrorDetail] = useState("");
    const [checking, setChecking] = useState(false);
    const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
    const [usingFallback, setUsingFallback] = useState(false);

    useEffect(() => {
        setLoadError(false);
        setErrorDetail("");
        setUsingFallback(false);
        setPdfBlobUrl(null);
        return () => {
            setPdfBlobUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return null;
            });
        };
    }, [url]);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isOpen, onClose]);

    const handleClose = () => {
        onClose();
    };

    const handleBackdropClick = () => {
        handleClose();
    };

    // ... rest of the existing logic (tryLoadPdf, useEffect for loading, etc.)

    if (!isOpen) return null;

    const pdfFilename = nombreUsuario
        ? `CV_${nombreUsuario.replace(/\s+/g, "_")}.pdf`
        : undefined;

    const proxyUrl = url?.startsWith("http")
        ? pdfFilename
            ? `/api/v1/archivos/proxy-pdf/${encodeURIComponent(pdfFilename)}?url=${encodeURIComponent(url)}`
            : `/api/v1/archivos/proxy-pdf?url=${encodeURIComponent(url)}`
        : url;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            aria-label={title || "Visor de documento"}
        >
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-500">
                <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
                    <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 truncate">{title}</h3>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                            {url ? "Vista previa del documento" : "No hay documento disponible"}
                            {usingFallback && (
                                <span className="text-amber-600 ml-2 font-medium">
                                    (carga directa — puede estar desactualizado)
                                </span>
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-50"
                        aria-label="Cerrar"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-end gap-2 shrink-0">
                    <a
                        href={proxyUrl || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold border transition ${
                            proxyUrl
                                ? "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                                : "bg-white border-gray-200 text-gray-400 pointer-events-none"
                        }`}
                    >
                        <ExternalLink size={16} />
                        Abrir
                    </a>
                    <a
                        href={proxyUrl || "#"}
                        download={pdfFilename}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                            proxyUrl
                                ? "bg-blue-600 text-white hover:bg-blue-700"
                                : "bg-gray-200 text-gray-400 pointer-events-none"
                        }`}
                    >
                        <Download size={16} />
                        Descargar
                    </a>
                </div>

                <div className="flex-1 bg-white overflow-hidden">
                    {checking ? (
                        <div className="h-[50vh] flex items-center justify-center text-sm text-gray-500">
                            Cargando PDF...
                        </div>
                    ) : loadError ? (
                        <div className="h-[50vh] flex items-center justify-center text-sm text-gray-500 flex-col gap-3 px-6">
                            <AlertTriangle className="text-amber-500" size={32} />
                            <p className="font-medium text-gray-700">
                                No se pudo cargar el PDF.
                            </p>
                            {errorDetail && (
                                <p className="text-xs text-gray-400 max-w-md text-center">
                                    {errorDetail}
                                </p>
                            )}
                            {proxyUrl && (
                                <a
                                    href={proxyUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 underline hover:text-blue-800"
                                >
                                    Intentar abrir directamente
                                </a>
                            )}
                        </div>
                    ) : pdfBlobUrl ? (
                        <iframe
                            title={title}
                            src={pdfBlobUrl}
                            className="w-full h-[70vh] bg-white"
                            sandbox="allow-scripts allow-same-origin"
                        />
                    ) : proxyUrl ? (
                        <iframe
                            title={title}
                            src={proxyUrl}
                            className="w-full h-[70vh] bg-white"
                            sandbox="allow-scripts allow-same-origin"
                        />
                    ) : (
                        <div className="h-[50vh] flex items-center justify-center text-sm text-gray-500">
                            Sin documento disponible.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function getProxyUrl(u: string, name?: string) {
    const filename = name ? `CV_${name.replace(/\s+/g, "_")}.pdf` : undefined;
    return filename
        ? `/api/v1/archivos/proxy-pdf/${encodeURIComponent(filename)}?url=${encodeURIComponent(u)}`
        : `/api/v1/archivos/proxy-pdf?url=${encodeURIComponent(u)}`;
}
