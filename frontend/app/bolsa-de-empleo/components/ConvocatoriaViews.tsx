"use client";

import { useEffect } from "react";
import { Convocatoria } from "@/lib/types";
import { OfertaCard } from "./OfertaCard";
import { OfertaDetalle } from "./OfertaDetalle";
import { SkeletonCard } from "./SkeletonCard";

interface ListViewProps {
    convocatorias: Convocatoria[];
    selectedConv: Convocatoria | null;
    loading: boolean;
    hasMore: boolean;
    viewMode: "list" | "grid";
    guardadosSet: Set<string>;
    isEgresado: boolean;
    onCardClick: (conv: Convocatoria) => void;
    onToggleGuardar: (id: string, guardar: boolean) => Promise<void>;
    onLoadMore: () => void;
    sentinelRef: React.RefObject<HTMLDivElement | null>;
}

export function ConvocatoriaListView({
    convocatorias, selectedConv, loading, hasMore, viewMode,
    guardadosSet, isEgresado, onCardClick, onToggleGuardar, onLoadMore, sentinelRef,
}: ListViewProps) {

    if (loading && convocatorias.length === 0) {
        return (
            <div className="flex-1 bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden">
                <div className="divide-y divide-gray-100">
                    {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                </div>
            </div>
        );
    }

    if (convocatorias.length === 0) {
        return (
            <div className="flex-1 bg-panel-bg rounded-2xl shadow-sm border border-gray-500 flex items-center justify-center">
                <p className="text-gray-500">{"No se encontraron vacantes."}</p>
            </div>
        );
    }

    if (viewMode === "grid") {
        return (
            <div className="flex-1 bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden flex flex-col">
                <div className="flex-1 overflow-y-auto">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3">
                        {convocatorias.map((conv) => (
                            <OfertaCard
                                key={conv.id}
                                conv={conv}
                                isSelected={selectedConv?.id === conv.id}
                                onClick={() => onCardClick(conv)}
                                viewMode="grid"
                                isGuardado={guardadosSet.has(conv.id)}
                                onToggleGuardar={isEgresado ? onToggleGuardar : undefined}
                            />
                        ))}
                    </div>
                </div>
                {!loading && hasMore && (
                    <div className="p-4 text-center border-t border-gray-100">
                        <button type="button" onClick={onLoadMore} className="px-6 py-2 border-2 border-primary-blue text-primary-blue rounded-lg hover:bg-blue-50 transition-colors">{"Cargar más"}</button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="flex-1 bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden flex flex-col">
            <div className="flex-1 overflow-y-auto">
                <div className="divide-y divide-gray-100">
                    {convocatorias.map((conv) => (
                        <OfertaCard
                            key={conv.id}
                            conv={conv}
                            isSelected={selectedConv?.id === conv.id}
                            onClick={() => onCardClick(conv)}
                            viewMode="list"
                            isGuardado={guardadosSet.has(conv.id)}
                            onToggleGuardar={isEgresado ? onToggleGuardar : undefined}
                        />
                    ))}
                </div>
            </div>
            <div className="shrink-0">
                {loading && hasMore && (
                    <div className="p-4 text-center border-t border-gray-100">
                        <div className="animate-spin size-5 border-2 border-primary-blue border-t-transparent rounded-full inline-block" />
                    </div>
                )}
                {!hasMore && convocatorias.length > 0 && (
                    <div className="p-3 text-center text-gray-400 text-xs border-t border-gray-100">{"— Todas las vacantes cargadas —"}</div>
                )}
                {!loading && hasMore && (
                    <div ref={sentinelRef} className="p-4 text-center border-t border-gray-100">
                        <button type="button" onClick={onLoadMore} className="px-6 py-2 border-2 border-primary-blue text-primary-blue rounded-lg hover:bg-blue-50 transition-colors">{"Cargar más"}</button>
                    </div>
                )}
            </div>
        </div>
    );
}

interface DetalleOverlayProps {
    selectedConv: Convocatoria | null;
    loadingDetalle: boolean;
    onClose: () => void;
    t: (key: string) => string;
}

export function ConvocatoriaDetalleOverlay({ selectedConv, loadingDetalle, onClose, t }: DetalleOverlayProps) {
    const show = selectedConv || loadingDetalle;

    useEffect(() => {
        if (!show) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [show, onClose]);

    if (!show) return null;

    const handleClose = () => onClose();

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            aria-label={"Detalle de la vacante"}
        >
            <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" aria-hidden="true" onClick={handleClose} />
            <div
                className="w-full sm:max-w-3xl max-h-[90vh] rounded-2xl flex flex-col overflow-hidden bg-white"
                role="document"
            >
                {loadingDetalle && selectedConv && (
                    <div className="h-1 bg-blue-100 shrink-0">
                        <div className="h-full bg-primary-blue rounded-full animate-pulse" style={{ width: "60%" }} />
                    </div>
                )}

                {loadingDetalle && !selectedConv && (
                    <div className="flex items-center justify-center h-64">
                        <div className="text-center">
                            <div className="relative mx-auto size-8">
                                <div className="absolute inset-0 border-4 border-primary-blue/20 rounded-full" />
                                <div className="absolute inset-0 border-4 border-primary-blue border-t-transparent rounded-full animate-spin" />
                            </div>
                            <p className="mt-3 text-gray-500 text-sm">{"Cargando detalles..."}</p>
                        </div>
                    </div>
                )}

                {selectedConv && (
                    <OfertaDetalle
                        conv={selectedConv}
                        loading={false}
                        onClose={onClose}
                        inModal
                    />
                )}
            </div>
        </div>
    );
}
