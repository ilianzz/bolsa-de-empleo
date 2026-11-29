"use client";

import { useReducer, useEffect, useCallback, useState, useMemo, useRef } from "react";
import { sileo } from "@/lib/sileo";
import { showEmptyDataNotification, showConnectionError } from "@/lib/api";
import { egresadoApi } from "@/lib/egresadoApi";
import { Convocatoria } from "@/lib/types";
import { useRouter, useSearchParams } from "next/navigation";
import { useCategorias } from "@/hooks/useCategorias";
import { useAuthReady } from "@/lib/useAuthFetch";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
import { Search, Filter, X, DollarSign, Grid3X3, ListFilter, CheckCircle, XCircle } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";

import { SearchAutocomplete } from "@/app/bolsa-de-empleo/components/SearchAutocomplete";
import { OfertaCard } from "@/app/bolsa-de-empleo/components/OfertaCard";
import { OfertaDetalle } from "@/app/bolsa-de-empleo/components/OfertaDetalle";
import { SkeletonCard, SkeletonDetalle } from "@/app/bolsa-de-empleo/components/SkeletonCard";
import MultiCategoryFilter from "@/app/bolsa-de-empleo/components/CategoryFilter";

import ConfirmActionModal from "@/components/common/ConfirmActionModal";

interface State {
    convocatorias: Convocatoria[];
    selectedConv: Convocatoria | null;
    loading: boolean;
    loadingDetalle: boolean;
    filters: {
        busqueda: string;
        modalidad: string;
        categorias_ids: string[];
        salario_min: string;
        salario_max: string;
        tipo_contrato?: string;
    };
    showFilters: boolean;
    sortBy: 'recent' | 'deadline';
    viewMode: 'list' | 'grid';
    page: number;
    hasMore: boolean;
    totalCount: number;
}

type Action =
    | { type: 'FETCH_START' }
    | { type: 'FETCH_SUCCESS'; payload: { items: Convocatoria[]; total: number; hasMore: boolean } }
    | { type: 'APPEND_ITEMS'; payload: { items: Convocatoria[]; total: number; hasMore: boolean } }
    | { type: 'SET_DETALLE_START' }
    | { type: 'SET_DETALLE_SUCCESS'; payload: Convocatoria | null }
    | { type: 'SET_FILTERS'; payload: Partial<State['filters']> }
    | { type: 'TOGGLE_FILTERS' }
    | { type: 'RESET_FILTERS' }
    | { type: 'SET_SORT'; payload: State['sortBy'] }
    | { type: 'TOGGLE_VIEW_MODE' }
    | { type: 'SET_PAGE'; payload: number }
    | { type: 'INCREMENT_PAGE' }
    | { type: 'UPDATE_POSTULACION'; payload: { id: string } }
    | { type: 'UPDATE_GUARDADO'; payload: { id: string; guardado: boolean } };

const initialState: State = {
    convocatorias: [],
    selectedConv: null,
    loading: true,
    loadingDetalle: false,
    filters: { busqueda: "", modalidad: "", categorias_ids: [], salario_min: "", salario_max: "" },
    showFilters: false,
    sortBy: 'recent',
    viewMode: 'list',
    page: 1,
    hasMore: true,
    totalCount: 0,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case 'FETCH_START': return { ...state, loading: true };
        case 'FETCH_SUCCESS': return { ...state, loading: false, convocatorias: action.payload.items, totalCount: action.payload.total, hasMore: action.payload.hasMore };
        case 'APPEND_ITEMS': return { ...state, loading: false, convocatorias: [...state.convocatorias, ...action.payload.items], totalCount: action.payload.total, hasMore: action.payload.hasMore };
        case 'SET_DETALLE_START': return { ...state, loadingDetalle: true };
        case 'SET_DETALLE_SUCCESS': return { ...state, loadingDetalle: false, selectedConv: action.payload };
        case 'SET_FILTERS': return { ...state, filters: { ...state.filters, ...action.payload }, page: 1 };
        case 'TOGGLE_FILTERS': return { ...state, showFilters: !state.showFilters };
        case 'RESET_FILTERS': return { ...state, filters: { ...initialState.filters, categorias_ids: [] }, page: 1 };
        case 'SET_SORT': return { ...state, sortBy: action.payload, page: 1 };
        case 'TOGGLE_VIEW_MODE': return { ...state, viewMode: state.viewMode === 'list' ? 'grid' : 'list' };
        case 'SET_PAGE': return { ...state, page: action.payload };
        case 'INCREMENT_PAGE': return { ...state, page: state.page + 1 };
        case 'UPDATE_POSTULACION': {
            const { id } = action.payload;
            return {
                ...state,
                convocatorias: state.convocatorias.map(c =>
                    c.id === id ? { ...c, ya_postulado: true, total_postulaciones: (c.total_postulaciones || 0) + 1 } : c
                ),
                selectedConv: state.selectedConv?.id === id ? { ...state.selectedConv, ya_postulado: true, total_postulaciones: (state.selectedConv.total_postulaciones || 0) + 1 } : state.selectedConv,
            };
        }
        case 'UPDATE_GUARDADO': {
            const { id, guardado } = action.payload;
            return {
                ...state,
                convocatorias: state.convocatorias.map(c =>
                    c.id === id ? { ...c, ya_guardado: guardado } : c
                ),
                selectedConv: state.selectedConv?.id === id ? { ...state.selectedConv, ya_guardado: guardado } : state.selectedConv,
            };
        }
        default: return state;
    }
}

export function EgresadoConvocatoriasClient() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { categorias, getCategoriaById } = useCategorias();
    const isReady = useAuthReady();

    const initialFilters = useMemo(() => ({
        busqueda: searchParams.get("q") || "",
        modalidad: searchParams.get("modalidad") || "",
        categorias_ids: searchParams.get("categorias_ids")?.split(",").filter(Boolean) || [],
        salario_min: searchParams.get("salario_min") || "",
        salario_max: searchParams.get("salario_max") || "",
    }), []);

    const initialSort = (searchParams.get("sort") as "recent" | "deadline") || "recent";

    const [state, dispatch] = useReducer(reducer, {
        ...initialState,
        filters: { ...initialState.filters, ...initialFilters },
        sortBy: initialSort,
    });

    const { convocatorias, selectedConv, loading, loadingDetalle, filters, showFilters, sortBy, viewMode, page, hasMore, totalCount } = state;
    const [searchInput, setSearchInput] = useState(filters.busqueda);
    const [postulando, setPostulando] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [postulacionResult, setPostulacionResult] = useState<{ success: boolean; message: string } | null>(null);
    const [guardadosSet, setGuardadosSet] = useState<Set<string>>(new Set());
    const lastRequest = useRef<number>(0);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const selectedConvRef = useRef(selectedConv);
    selectedConvRef.current = selectedConv;

    useEffect(() => {
        const mq = window.matchMedia("(max-width: 767px)");
        const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
            if (e.matches && selectedConvRef.current) {
                dispatch({ type: "SET_DETALLE_SUCCESS", payload: null });
            }
        };
        handleChange(mq);
        mq.addEventListener("change", handleChange);
        return () => mq.removeEventListener("change", handleChange);
    }, []);

    const fetchConvocatorias = useCallback(async () => {
        if (!isReady) return;
        if (filters.salario_min && filters.salario_max && Number(filters.salario_max) < Number(filters.salario_min)) {
            dispatch({ type: 'FETCH_START' });
            dispatch({ type: 'FETCH_SUCCESS', payload: { items: [], total: 0, hasMore: false } });
            return;
        }
        const requestId = Date.now();
        lastRequest.current = requestId;

        dispatch({ type: 'FETCH_START' });
        try {
            const apiFilters: Record<string, unknown> = {};
            Object.entries(filters).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    if (key === 'salario_min' || key === 'salario_max') {
                        if (value !== "" && Number(value) > 0) apiFilters[key] = Number(value);
                    } else if (key === 'categorias_ids' && Array.isArray(value) && value.length > 0) {
                        apiFilters['categorias_ids'] = value.join(',');
                    } else if (value !== "") {
                        apiFilters[key] = value;
                    }
                }
            });

            apiFilters.sort = sortBy;
            const data = await egresadoApi.listarConvocatorias({ page, ...apiFilters });

            if (lastRequest.current === requestId) {
                const hasMore = data.pages > data.page;
                const payload = {
                    items: data.items,
                    total: data.total || data.items.length,
                    hasMore,
                };
                dispatch({ type: page === 1 ? 'FETCH_SUCCESS' : 'APPEND_ITEMS', payload });
                if (data.total === 0 && page === 1) {
                    showEmptyDataNotification("No se encontraron convocatorias disponibles.");
                }
            }
        } catch (e) {
            showConnectionError(e);
            if (lastRequest.current === requestId) {
                dispatch({ type: 'FETCH_SUCCESS', payload: { items: [], total: 0, hasMore: false } });
            }
        }
    }, [filters, sortBy, page, isReady]);

    useEffect(() => {
        const params = new URLSearchParams();
        if (filters.busqueda) params.set('q', filters.busqueda);
        if (filters.modalidad) params.set('modalidad', filters.modalidad);
        if (filters.categorias_ids.length > 0) params.set('categorias_ids', filters.categorias_ids.join(','));
        if (filters.salario_min) params.set('salario_min', filters.salario_min);
        if (filters.salario_max) params.set('salario_max', filters.salario_max);
        if (sortBy !== 'recent') params.set('sort', sortBy);

        const queryString = params.toString();
        const newUrl = queryString ? `/dashboard/egresado/convocatorias?${queryString}` : '/dashboard/egresado/convocatorias';

        if (window.location.search !== `?${queryString}` && (window.location.search !== "" || queryString !== "")) {
            window.history.replaceState(null, '', newUrl);
        }
    }, [filters, sortBy]);

    const urlCategorias = searchParams.get("categorias_ids") || "";
    const urlId = searchParams.get("id") || "";
    useEffect(() => {
        const urlIds = urlCategorias ? urlCategorias.split(",").filter(Boolean) : [];
        if (JSON.stringify(urlIds) !== JSON.stringify(filters.categorias_ids)) {
            dispatch({ type: 'SET_FILTERS', payload: { categorias_ids: urlIds } });
        }
    }, [urlCategorias]);

    // Auto-abrir detalle si se pasa ?id=xxx (desde guardados, recomendadas)
    useEffect(() => {
        if (!urlId || !isReady) return;
        const loadDetail = async () => {
            dispatch({ type: 'SET_DETALLE_START' });
            try {
                const d = await egresadoApi.obtenerConvocatoria(urlId);
                dispatch({ type: 'SET_DETALLE_SUCCESS', payload: d });
            } catch {
                dispatch({ type: 'SET_DETALLE_SUCCESS', payload: null });
            }
        };
        loadDetail();
    }, [urlId, isReady]);

    // C2: Debounced fetch (300ms) for filter/sort/page changes
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchConvocatorias();
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchConvocatorias]);

    // Infinite scroll via IntersectionObserver
    useEffect(() => {
        if (!hasMore || loading) return;
        const sentinel = sentinelRef.current;
        if (!sentinel) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !loading) {
                    dispatch({ type: 'INCREMENT_PAGE' });
                }
            },
            { rootMargin: '400px' }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMore, loading]);

    // Debounce search input → filter busqueda
    useEffect(() => {
        const timer = setTimeout(() => {
            if (filters.busqueda !== searchInput) {
                dispatch({ type: 'SET_FILTERS', payload: { busqueda: searchInput } });
            }
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput, filters.busqueda]);

    // C4: Initialize guardados from API response (ya_guardado field)
    useEffect(() => {
        if (!isReady || convocatorias.length === 0) return;
        const ids = new Set<string>(
            convocatorias.filter(c => c.ya_guardado).map(c => c.id)
        );
        setGuardadosSet(prev => {
            const merged = new Set(prev);
            ids.forEach(id => merged.add(id));
            return merged;
        });
    }, [isReady, convocatorias]);

    const handleToggleGuardar = useCallback(async (id: string, guardar: boolean) => {
        setGuardadosSet(prev => {
            const next = new Set(prev);
            if (guardar) next.add(id); else next.delete(id);
            return next;
        });
        dispatch({ type: 'UPDATE_GUARDADO', payload: { id, guardado: guardar } });
        try {
            if (guardar) {
                await egresadoApi.guardarConvocatoria(id);
            } else {
                await egresadoApi.quitarGuardado(id);
            }
        } catch {
            setGuardadosSet(prev => {
                const next = new Set(prev);
                if (guardar) next.delete(id); else next.add(id);
                return next;
            });
            dispatch({ type: 'UPDATE_GUARDADO', payload: { id, guardado: !guardar } });
            sileo.warning({ description: "No se pudo guardar. La convocatoria podría haber sido eliminada o el plazo venció." });
        }
    }, []);

    const handlePostulacionSuccess = (convId: string) => {
        dispatch({ type: 'UPDATE_POSTULACION', payload: { id: convId } });
    };

    const handlePostular = async () => {
        if (!selectedConv) return;
        if (selectedConv.estado !== "aprobada") {
            sileo.warning({ description: "Esta convocatoria no está disponible para postulación." });
            return;
        }
        if (selectedConv.fecha_cierre && new Date(selectedConv.fecha_cierre) < new Date()) {
            sileo.warning({ description: "El plazo de postulación para esta convocatoria ha vencido." });
            return;
        }
        setShowConfirmModal(true);
    };

    const confirmPostulacion = async () => {
        if (!selectedConv) return;
        setShowConfirmModal(false);
        setPostulando(true);
        try {
            await egresadoApi.postularseRapido(selectedConv.id);
            window.dispatchEvent(new CustomEvent('badges-update'));
            handlePostulacionSuccess(selectedConv.id);
            setPostulacionResult({
                success: true,
                message: `Tu postulación a "${selectedConv.titulo}" fue enviada exitosamente. La empresa revisará tu perfil pronto.`,
            });
        } catch (e: unknown) {
            const err = e as { response?: { status?: number; data?: { detail?: string } }; message?: string };
            const msg = err?.response?.data?.detail || err?.message || "No se pudo enviar la postulación.";
            setPostulacionResult({ success: false, message: msg });
        } finally {
            setPostulando(false);
        }
    };

    const isExpired = selectedConv?.fecha_cierre && new Date(selectedConv.fecha_cierre) < new Date();

    const customCtas = selectedConv && (
        <div className="w-full">
            {selectedConv.ya_postulado ? (
                <div className="w-full bg-panel border border-emerald-200 rounded-xl p-4 flex flex-col items-center gap-2">
                    <div className="size-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                        <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <div className="text-center">
                        <h4 className="font-bold text-sm text-emerald-900">¡Ya te has postulado!</h4>
                        <p className="text-xs text-emerald-700 leading-normal">
                            Puedes ver el seguimiento de tu aplicación en la sección &quot;Mis Postulaciones&quot;.
                        </p>
                    </div>
                </div>
            ) : isExpired ? (
                <div className="w-full bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col items-center gap-2">
                    <div className="size-10 bg-red-100 rounded-full flex items-center justify-center text-red-600">
                        <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                    </div>
                    <div className="text-center">
                        <h4 className="font-bold text-sm text-red-900">Plazo límite de la convocatoria</h4>
                        <p className="text-xs text-red-700 leading-normal">
                            El plazo de postulación para esta convocatoria ha vencido.
                        </p>
                    </div>
                </div>
            ) : selectedConv.estado !== "aprobada" ? (
                <div className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2">
                    <div className="size-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
                        <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                    </div>
                    <div className="text-center">
                        <h4 className="font-bold text-sm text-gray-800">No disponible</h4>
                        <p className="text-xs text-gray-600 leading-normal">
                            Esta convocatoria no está disponible para postulación.
                        </p>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={handlePostular}
                    disabled={postulando}
                    className="w-full bg-[#F5A623] text-white font-semibold py-3.5 px-6 rounded-xl hover:bg-[#E09400] active:bg-[#CC8400] transition-all duration-200 shadow-md flex items-center justify-center gap-2 text-sm active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {postulando ? (
                        <>
                            <svg className="size-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Postulando...
                        </>
                    ) : (
                        <>
                            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Postularme a esta vacante
                        </>
                    )}
                </button>
            )}
        </div>
    );

    // Compact search header (C1: filters on top)
    const handleSearchImmediate = useCallback((term: string) => {
        dispatch({ type: 'SET_FILTERS', payload: { busqueda: term } });
    }, []);

    const hasActive = Object.entries(filters).some(([key, v]) => {
        if (key === 'categorias_ids') return Array.isArray(v) && v.length > 0;
        return v !== undefined && v !== null && v !== "";
    });
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const inputCls = "w-full bg-panel-bg border border-gray-500 rounded-md text-foreground text-xs py-1.5 pl-8 pr-2 focus:outline-none focus:ring-2 focus:ring-[var(--ring-color)] placeholder:text-[var(--placeholder)]";

    const filterContent = (
        <>
            <FilterSelect
                options={[
                    { value: "", label: "Modalidad", color: getFilterColor("todas") },
                    { value: "presencial", label: "Presencial", color: getFilterColor("presencial") },
                    { value: "remoto", label: "Remoto", color: getFilterColor("remoto") },
                    { value: "hibrido", label: "Híbrido", color: getFilterColor("hibrido") },
                ]}
                value={filters.modalidad || ""}
                onChange={(val) => dispatch({ type: 'SET_FILTERS', payload: { modalidad: val } })}
                placeholder="Modalidad"
            />
            <FilterSelect
                options={[
                    { value: "", label: "Tipo contrato", color: getFilterColor("todas") },
                    { value: "termino_fijo", label: "Término fijo", color: getFilterColor("termino_fijo") },
                    { value: "termino_indefinido", label: "Término indefinido", color: getFilterColor("termino_indefinido") },
                    { value: "obra_labor", label: "Obra o labor", color: getFilterColor("obra_labor") },
                    { value: "prestacion_servicios", label: "Prestación servicios", color: getFilterColor("prestacion_servicios") },
                    { value: "practicas", label: "Prácticas", color: getFilterColor("practicas") },
                ]}
                value={filters.tipo_contrato || ""}
                onChange={(val) => dispatch({ type: 'SET_FILTERS', payload: { tipo_contrato: val } })}
                placeholder="Tipo contrato"
            />
            <div className="relative min-w-[130px]">
                <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground w-3.5 h-3.5 pointer-events-none" />
                <input
                    type="text" inputMode="numeric"
                    placeholder="Sal. mín"
                    value={filters.salario_min ? Number(filters.salario_min).toLocaleString("es-CO") : ""}
                    onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, "");
                        dispatch({ type: 'SET_FILTERS', payload: { salario_min: raw } });
                    }}
                    className={`${inputCls} pl-8 ${
                        filters.salario_min && filters.salario_max && Number(filters.salario_max) < Number(filters.salario_min)
                            ? "border-red-500 bg-red-50"
                            : ""
                    }`}
                    aria-label="Salario mínimo"
                />
            </div>
            <div className="relative min-w-[130px]">
                <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground w-3.5 h-3.5 pointer-events-none" />
                <input
                    type="text" inputMode="numeric"
                    placeholder="Sal. máx"
                    value={filters.salario_max ? Number(filters.salario_max).toLocaleString("es-CO") : ""}
                    onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, "");
                        dispatch({ type: 'SET_FILTERS', payload: { salario_max: raw } });
                    }}
                    className={`${inputCls} pl-8 ${
                        filters.salario_min && filters.salario_max && Number(filters.salario_max) < Number(filters.salario_min)
                            ? "border-red-500 bg-red-50"
                            : ""
                    }`}
                    aria-label="Salario máximo"
                />
            </div>
            {filters.salario_min && filters.salario_max && Number(filters.salario_max) < Number(filters.salario_min) && (
                <p className="text-[10px] text-red-600 w-full">El salario máximo debe ser mayor o igual al salario mínimo</p>
            )}
            <MultiCategoryFilter
                selectedIds={filters.categorias_ids || []}
                onChange={(ids) => dispatch({ type: 'SET_FILTERS', payload: { categorias_ids: ids } })}
            />
            {hasActive && (
                <button
                    type="button"
                    onClick={() => { dispatch({ type: 'RESET_FILTERS' }); setSearchInput(""); }}
                    className="flex items-center gap-1 px-2 py-1.5 text-xs text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                    aria-label="Limpiar filtros"
                >
                    <X className="w-3.5 h-3.5" /> Limpiar
                </button>
            )}
        </>
    );

    return (
        <EgresadoLayout>
            <div className="flex-1 flex flex-col min-h-0 bg-background -m-4 md:-m-6">
                {/* Barra unificada de filtros + búsqueda */}
                <div className="bg-panel-bg border-b border-gray-500 shrink-0">
                    <div className="max-w-[1600px] mx-auto px-3 sm:px-4 py-2 space-y-2">
                        {/* Fila superior: contador, búsqueda, vista, orden */}
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600 whitespace-nowrap shrink-0">
                                <strong className="text-gray-900">{totalCount}</strong>
                            </span>
                            <div className="flex items-center gap-2 border border-gray-500 rounded-full overflow-hidden focus-within:ring-2 focus-within:ring-[var(--ring-color)] px-3 flex-1 max-w-md">
                                <Search className="text-muted-foreground w-3.5 h-3.5 shrink-0" />
                                <SearchAutocomplete
                                    value={searchInput}
                                    onChange={setSearchInput}
                                    onSearchImmediate={handleSearchImmediate}
                                    placeholder="Buscar por cargo, empresa, ubicación..."
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowMobileFilters(!showMobileFilters)}
                                className="md:hidden flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-gray-500 rounded-md hover:bg-gray-100 transition-colors"
                            >
                                <Filter className="w-3.5 h-3.5" /> Filtros
                            </button>
                            <button
                                type="button"
                                onClick={() => dispatch({ type: "TOGGLE_VIEW_MODE" })}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
                                title={viewMode === "list" ? "Vista grilla" : "Vista lista"}
                            >
                                {viewMode === "list" ? <Grid3X3 size={16} /> : <ListFilter size={16} />}
                            </button>
                            <select
                                value={sortBy}
                                onChange={(e) => dispatch({ type: "SET_SORT", payload: e.target.value as "recent" | "deadline" })}
                                className="text-xs border border-gray-500 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-blue bg-panel-bg"
                            >
                                <option value="recent">Más recientes</option>
                                <option value="deadline">Próximo a cerrar</option>
                            </select>
                        </div>
                        {/* Fila inferior: filtros — visibles siempre en desktop, toggle en mobile */}
                        <div className="hidden md:flex flex-wrap items-center gap-2">
                            {filterContent}
                        </div>
                        {showMobileFilters && (
                            <div className="md:hidden flex flex-wrap items-center gap-2 pb-1 animate-in slide-in-from-top-1 duration-200">
                                {filterContent}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex-1 overflow-hidden">
                    <div className="h-full max-w-full mx-auto px-2 py-4 flex flex-col md:flex-row gap-4">
                        <section className={`shrink-0 flex flex-col h-full ${viewMode === 'grid' ? 'w-full md:w-2/3' : 'w-full md:w-96'}`}>
                            <div className="flex-1 bg-surface rounded-2xl shadow-sm border border-gray-500 overflow-y-auto">
                                {loading && page === 1 ? (
                                    <div className="divide-y divide-gray-100">
                                        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                                    </div>
                                ) : convocatorias.length === 0 ? (
                                    <div className="p-8 text-center text-gray-500">No se encontraron vacantes.</div>
                                ) : (
                                    <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 p-3' : 'divide-y divide-gray-100'}>
                                        {convocatorias.map((conv) => (
                                            <div key={conv.id} className="relative">
                                                {conv.es_recomendada_por_carrera && (
                                                    <div className="absolute -top-1.5 -left-1.5 z-10 px-2 py-0.5 bg-amber-100 text-amber-700 border border-amber-200 rounded-full text-[10px] font-semibold shadow-sm">
                                                        Recomendada para tu perfil
                                                    </div>
                                                )}
                                                <OfertaCard
                                                    conv={conv}
                                                    isSelected={selectedConv?.id === conv.id}
                                                    onClick={async () => {
                                                        dispatch({ type: 'SET_DETALLE_START' });
                                                        const d = await egresadoApi.obtenerConvocatoria(conv.id);
                                                        dispatch({ type: 'SET_DETALLE_SUCCESS', payload: d });
                                                    }}
                                                    viewMode={viewMode}
                                                    isGuardado={guardadosSet.has(conv.id)}
                                                    onToggleGuardar={handleToggleGuardar}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {hasMore && <div ref={sentinelRef} className="h-4" />}
                                {!loading && !hasMore && convocatorias.length > 0 && (
                                    <div className="p-4 text-center text-gray-400 text-xs">Todas las vacantes cargadas</div>
                                )}
                            </div>
                        </section>

                        <section className={`hidden md:flex md:flex-col h-full ${viewMode === 'grid' ? 'w-1/3' : 'flex-1'}`}>
                            <div className="flex-1 overflow-hidden rounded-2xl border border-gray-500 bg-surface">
                                {loadingDetalle ? <SkeletonDetalle /> : <OfertaDetalle conv={selectedConv} loading={loadingDetalle} customCtas={customCtas} />}
                            </div>
                        </section>
                    </div>
                </div>

                <div className="md:hidden">
                    {loadingDetalle ? (
                        <div className="fixed inset-0 bg-white z-50 flex items-center justify-center">
                            <div className="animate-spin size-8 border-4 border-primary-blue border-t-transparent rounded-full"></div>
                        </div>
                    ) : (
                        <OfertaDetalle
                            isMobile
                            conv={selectedConv}
                            loading={loadingDetalle}
                            onClose={() => dispatch({ type: 'SET_DETALLE_SUCCESS', payload: null })}
                            customCtas={customCtas}
                        />
                    )}
                </div>



                {/* Confirmation Modal */}
                <ConfirmActionModal
                    isOpen={showConfirmModal}
                    onClose={() => { setShowConfirmModal(false); setPostulacionResult(null); }}
                    onConfirm={confirmPostulacion}
                    title="Confirmar Postulación"
                    description={`¿Confirmas tu postulación a "${selectedConv?.titulo}"?`}
                    confirmText="Aceptar"
                    cancelText="Cancelar"
                    variant="info"
                    isLoading={postulando}
                />

                {/* Postulation Result Modal */}
                {postulacionResult && (
                    <ModalShell
                        open={true}
                        onClose={() => setPostulacionResult(null)}
                        maxWidth="sm"
                    >
                        <div className="text-center">
                            <div className={`size-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                                postulacionResult.success ? 'bg-emerald-100' : 'bg-red-100'
                            }`}>
                                {postulacionResult.success ? (
                                    <CheckCircle size={32} className="text-emerald-600" />
                                ) : (
                                    <XCircle size={32} className="text-red-600" />
                                )}
                            </div>
                            <h3 className={`text-xl font-bold mb-2 ${
                                postulacionResult.success ? 'text-emerald-900' : 'text-red-900'
                            }`}>
                                {postulacionResult.success ? '¡Postulación Exitosa!' : 'Error en la Postulación'}
                            </h3>
                            <p className="text-gray-600 text-sm mb-6 leading-relaxed">
                                {postulacionResult.message}
                            </p>
                            <Button
                                type="button"
                                onClick={() => {
                                    if (postulacionResult.success) {
                                        router.push('/dashboard/egresado/postulaciones');
                                    } else {
                                        setPostulacionResult(null);
                                    }
                                }}
                                className={`w-full ${postulacionResult.success ? '' : ''}`}
                            >
                                {postulacionResult.success ? 'Ver Mis Postulaciones' : 'Entendido'}
                            </Button>
                        </div>
                    </ModalShell>
                )}
            </div>
        </EgresadoLayout>
    );
}
