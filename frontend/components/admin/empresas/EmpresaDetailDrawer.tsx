"use client";
import { useEffect, useRef, useReducer } from "react";
import { X, Building2, Settings, User, FileText } from "lucide-react";
import { empresaAdminApi, campoDinamicoApi, CampoDinamicoItem } from "@/lib/adminApi";
import { sileo } from "@/lib/sileo";
import { TabInformacion } from "./drawer/TabInformacion";
import { TabSistema } from "./drawer/TabSistema";

type Tab = "info" | "sistema";

type State = {
    tab: Tab;
    detalle: Record<string, unknown> | null;
    loading: boolean;
};

type Action =
    | { type: "SET_TAB"; payload: Tab }
    | { type: "FETCH_START" }
    | { type: "FETCH_SUCCESS"; payload: Record<string, unknown> }
    | { type: "FETCH_ERROR" };

const TABS: { key: Tab; label: string; icon: typeof FileText }[] = [
    { key: "info", label: "Información", icon: Building2 },
    { key: "sistema", label: "Sistema", icon: User },
];

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_TAB": return { ...state, tab: action.payload };
        case "FETCH_START": return { ...state, loading: true, detalle: null };
        case "FETCH_SUCCESS": return { ...state, loading: false, detalle: action.payload };
        case "FETCH_ERROR": return { ...state, loading: false };
    }
}

interface Props {
    empresaId: string | null;
    onClose: () => void;
}

export function EmpresaDetailDrawer({ empresaId, onClose }: Props) {
    const [state, dispatch] = useReducer(reducer, { tab: "info", detalle: null, loading: false });
    const backdropRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!empresaId) return;
        dispatch({ type: "FETCH_START" });
        empresaAdminApi.obtenerPorId(empresaId)
            .then((det) => dispatch({ type: "FETCH_SUCCESS", payload: det }))
            .catch(() => {
                sileo.error({ description: "No se pudo cargar el detalle." });
                dispatch({ type: "FETCH_ERROR" });
            });
    }, [empresaId]);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [onClose]);

    if (!empresaId) return null;

    const { tab, detalle, loading } = state;

    return (
        <div ref={backdropRef} onClick={e => { if (e.target === backdropRef.current) onClose(); }}
            role="button"
            tabIndex={0}
            aria-label="Cerrar"
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-2xl min-h-130 max-sm:min-h-100 max-h-[85dvh] max-sm:max-h-[92dvh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                <div className="shrink-0 bg-gray-50 border-b border-gray-200 px-4 sm:px-5 py-4">
                    <div className="flex items-start gap-3">
                        {loading ? (
                            <div className="size-10 rounded-full bg-gray-200 animate-pulse shrink-0" />
                        ) : (
                            <div className="size-10 rounded-full bg-brand-dark/10 flex items-center justify-center shrink-0">
                                <Building2 size={18} className="text-brand-dark" />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            {loading ? (
                                <div className="space-y-2">
                                    <div className="h-5 w-48 bg-gray-200 rounded animate-pulse" />
                                    <div className="h-3 w-32 bg-gray-100 rounded animate-pulse" />
                                </div>
                            ) : detalle ? (
                                <>
                                    <p className="text-sm font-bold text-gray-900 uppercase leading-tight">
                                        {detalle.razon_social as string}
                                    </p>
                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                        NIT {detalle.nit as string}
                                    </p>
                                    {(detalle.email_contacto || detalle.telefono) && (
                                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
                                            {!!detalle.email_contacto && (
                                                <span className="flex items-center gap-1 text-[10px] text-gray-500">
                                                    {String(detalle.email_contacto)}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition">
                            <X size={18} />
                        </button>
                    </div>
                </div>

                <div className="flex border-b border-gray-200 shrink-0 overflow-x-auto">
                    {TABS.map(({ key, label, icon: Icon }) => (
                        <button key={key}
                            type="button"
                            onClick={() => dispatch({ type: "SET_TAB", payload: key })}
                            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                                tab === key ? "border-brand-dark text-brand-dark" : "border-transparent text-gray-400 hover:text-gray-700"
                            }`}>
                            <Icon size={13} /> {label}
                        </button>
                    ))}
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5" style={{ scrollbarWidth: "thin" }}>
                    {loading ? (
                        <div className="space-y-4 animate-pulse">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="space-y-1.5">
                                    <div className="h-2.5 w-20 bg-gray-100 rounded" />
                                    <div className="h-4 w-48 bg-gray-200 rounded" />
                                </div>
                            ))}
                        </div>
                    ) : detalle ? (
                        <>
                            {tab === "info" && <TabInformacion d={detalle} />}
                            {tab === "sistema" && <TabSistema d={detalle} />}
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                            <Building2 size={32} className="mb-2" />
                            <p className="text-sm">No se pudo cargar la información</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
