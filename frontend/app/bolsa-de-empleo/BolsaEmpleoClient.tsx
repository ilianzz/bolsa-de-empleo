"use client";

import { useReducer, useEffect, useCallback, useState, useMemo, useRef } from "react";
import { publicApi } from "@/lib/publicApi";
import { Convocatoria } from "@/lib/types";
import { useSearchParams } from "next/navigation";
import { useCategorias, Categoria } from "@/hooks/useCategorias";
import { useAuth } from "@/context/AuthContext";
import { egresadoApi } from "@/lib/egresadoApi";

import { BolsaFilters, SidebarFilters } from "./components/BolsaFilters";
import { OfertaDetalle } from "./components/OfertaDetalle";
import { BolsaToolbar } from "./BolsaToolbar";
import { ConvocatoriaListView, ConvocatoriaDetalleOverlay } from "./components/ConvocatoriaViews";

interface State {
    convocatorias: Convocatoria[];
    selectedConv: Convocatoria | null;
    loading: boolean;
    loadingDetalle: boolean;
    filters: {
        busqueda: string;
        ciudad: string;
        modalidad: string;
        categorias_ids: string[];
        salario_range: string;
        salario_min?: string;
        salario_max?: string;
        empresa?: string;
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
    | { type: 'INCREMENT_PAGE' };

const initialState: State = {
    convocatorias: [],
    selectedConv: null,
    loading: true,
    loadingDetalle: false,
    filters: { busqueda: "", ciudad: "", modalidad: "", categorias_ids: [], salario_range: "", salario_min: undefined, salario_max: undefined },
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
        case 'RESET_FILTERS': return { ...state, filters: initialState.filters, page: 1 };
        case 'SET_SORT': return { ...state, sortBy: action.payload, page: 1 };
        case 'TOGGLE_VIEW_MODE': return { ...state, viewMode: state.viewMode === 'list' ? 'grid' : 'list' };
        case 'SET_PAGE': return { ...state, page: action.payload };
        case 'INCREMENT_PAGE': return { ...state, page: state.page + 1 };
        default: return state;
    }
}

export function BolsaEmpleoClient() {
    const searchParams = useSearchParams();
    const { getCategoriaById } = useCategorias();
    
    const initialFiltersRef = useRef({
        busqueda: searchParams.get("q") || "",
        ciudad: searchParams.get("ciudad") || "",
        modalidad: searchParams.get("modalidad") || "",
        categorias_ids: searchParams.get("categorias_ids")?.split(",").filter(Boolean) || [],
    });
    const initialFilters = initialFiltersRef.current;

    const initialIdRef = useRef(searchParams.get("id") || null);
    const initialId = initialIdRef.current;

    const [state, dispatch] = useReducer(reducer, {
        ...initialState,
        filters: { ...initialState.filters, ...initialFilters }
    });

    const { convocatorias, selectedConv, loading, loadingDetalle, filters, showFilters, sortBy, viewMode, page, hasMore, totalCount } = state;
    const [searchInput, setSearchInput] = useState(filters.busqueda);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const lastRequest = useRef<number>(0);
    const abortControllerRef = useRef<AbortController | null>(null);
    const { user, isAuthenticated } = useAuth();
    const isEgresado = isAuthenticated && user?.rol === "egresado";
    const [guardadosSet, setGuardadosSet] = useState<Set<string>>(new Set());
    const lastDetailRequest = useRef<number>(0);
    const convocatoriasRef = useRef(convocatorias);
    const selectedConvRef = useRef(selectedConv);
    
    useEffect(() => { convocatoriasRef.current = convocatorias; }, [convocatorias]);
    useEffect(() => { selectedConvRef.current = selectedConv; }, [selectedConv]);

    const handleCardClick = useCallback(async (conv: Convocatoria) => {
        if (conv.id === selectedConvRef.current?.id) return;
        const requestId = Date.now();
        lastDetailRequest.current = requestId;
        dispatch({ type: 'SET_DETALLE_START' });
        try {
            const d = await publicApi.getConvocatoriaDetalle(conv.id);
            if (lastDetailRequest.current === requestId) {
                dispatch({ type: 'SET_DETALLE_SUCCESS', payload: d });
            }
        } catch {
            if (lastDetailRequest.current === requestId) {
                dispatch({ type: 'SET_DETALLE_SUCCESS', payload: null });
            }
        }
    }, []);
    
    const toggleGuardado = useCallback(async (id: string, guardar: boolean) => {
        setGuardadosSet(prev => {
            const next = new Set(prev);
            if (guardar) next.add(id); else next.delete(id);
            return next;
        });
        try {
            if (guardar) await egresadoApi.guardarConvocatoria(id);
            else await egresadoApi.quitarGuardado(id);
        } catch { setGuardadosSet(prev => { const next = new Set(prev); if (!guardar) next.add(id); else next.delete(id); return next; }); }
    }, []);

    const activeCategorias = useMemo(() => filters.categorias_ids.flatMap(id => { const cat = getCategoriaById(id); return cat ? [cat] : []; }) as Categoria[], [filters.categorias_ids]);

    const fetchConvocatorias = useCallback(async () => {
        if (filters.salario_min && filters.salario_max && Number(filters.salario_max) < Number(filters.salario_min)) {
            dispatch({ type: 'FETCH_SUCCESS', payload: { items: [], total: 0, hasMore: false } });
            return;
        }
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

        const requestId = Date.now();
        lastRequest.current = requestId;
        
        dispatch({ type: 'FETCH_START' });
        try {
            const apiFilters: Record<string, unknown> = {};

            Object.entries(filters).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    if (key === 'categorias_ids' && Array.isArray(value) && value.length > 0) {
                        apiFilters['categorias_ids'] = value.join(',');
                    } else if (key === 'salario_min' || key === 'salario_max') {
                        if (value !== "" && Number(value) > 0) apiFilters[key] = Number(value);
                    } else if (value !== "") {
                        apiFilters[key] = value;
                    }
                }
            });

            const data = await publicApi.getConvocatorias(
                page, 20, { ...apiFilters, sort: sortBy },
                { signal: controller.signal }
            );
            
            if (lastRequest.current === requestId) {
                const payload = {
                    items: data.items,
                    total: data.total || data.items.length,
                    hasMore: data.items.length === 20
                };
                dispatch({ type: page === 1 ? 'FETCH_SUCCESS' : 'APPEND_ITEMS', payload });
            }
        } catch (e: unknown) {
            if (e && typeof e === 'object' && 'name' in e && (e as any).name === 'CanceledError') return;
            if (lastRequest.current === requestId) {
                dispatch({ type: 'FETCH_SUCCESS', payload: { items: [], total: 0, hasMore: false } });
            }
        }
    }, [filters, sortBy, page]);

    useEffect(() => {
        const params = new URLSearchParams();
        if (filters.busqueda) params.set('q', filters.busqueda);
        if (filters.ciudad) params.set('ciudad', filters.ciudad);
        if (filters.modalidad) params.set('modalidad', filters.modalidad);
        if (filters.categorias_ids.length > 0) params.set('categorias_ids', filters.categorias_ids.join(','));
        if (sortBy !== 'recent') params.set('sort', sortBy);
        if (selectedConv) params.set('id', selectedConv.id);
        
        const queryString = params.toString();
        const newUrl = queryString ? `/bolsa-de-empleo?${queryString}` : '/bolsa-de-empleo';
        
        if (window.location.search !== `?${queryString}`) {
            window.history.replaceState(null, '', newUrl);
        }
    }, [filters, sortBy, selectedConv]);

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
            { rootMargin: '300px' }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMore, loading]);

    const urlCategorias = searchParams.get("categorias_ids") || "";
    const filtersRef = useRef(filters.categorias_ids);
    useEffect(() => { filtersRef.current = filters.categorias_ids; }, [filters.categorias_ids]);

    useEffect(() => {
        const urlIds = urlCategorias ? urlCategorias.split(",").filter(Boolean) : [];
        if (JSON.stringify(urlIds) !== JSON.stringify(filtersRef.current)) {
            dispatch({ type: 'SET_FILTERS', payload: { categorias_ids: urlIds } });
        }
    }, [urlCategorias]);

    useEffect(() => {
        if (!isEgresado) return;
        (async () => {
            try {
                const res = await egresadoApi.listarGuardados(1, 200);
                const ids = new Set<string>(res.items.map((c: any) => c.id));
                setGuardadosSet(ids);
            } catch { /* ignore */ }
        })();
    }, [isEgresado]);

    useEffect(() => {
        fetchConvocatorias();
    }, [fetchConvocatorias]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (filters.busqueda !== searchInput) {
                dispatch({ type: 'SET_FILTERS', payload: { busqueda: searchInput } });
            }
        }, 200);
        return () => clearTimeout(timer);
    }, [searchInput, filters.busqueda]);

    useEffect(() => {
        if (initialId) {
            const requestId = Date.now();
            lastDetailRequest.current = requestId;
            dispatch({ type: 'SET_DETALLE_START' });
            publicApi.getConvocatoriaDetalle(initialId)
                .then((d) => {
                    if (lastDetailRequest.current === requestId) {
                        dispatch({ type: 'SET_DETALLE_SUCCESS', payload: d });
                    }
                })
                .catch(() => {
                    if (lastDetailRequest.current === requestId) {
                        dispatch({ type: 'SET_DETALLE_SUCCESS', payload: null });
                    }
                });
        }
    }, [initialId]);

    useEffect(() => {
        if (!selectedConv) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                const list = convocatoriasRef.current;
                const current = selectedConvRef.current;
                if (!current) return;
                const currentIdx = list.findIndex(c => c.id === current.id);
                const nextIdx = e.key === 'ArrowDown'
                    ? Math.min(currentIdx + 1, list.length - 1)
                    : Math.max(currentIdx - 1, 0);
                if (nextIdx !== currentIdx && list[nextIdx]) {
                    const next = list[nextIdx];
                    const requestId = Date.now();
                    lastDetailRequest.current = requestId;
                    dispatch({ type: 'SET_DETALLE_START' });
                    publicApi.getConvocatoriaDetalle(next.id)
                        .then((d) => {
                            if (lastDetailRequest.current === requestId) {
                                dispatch({ type: 'SET_DETALLE_SUCCESS', payload: d });
                            }
                        });
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedConv]);

    return (
        <div className="flex-1 flex flex-col overflow-hidden bg-background">
            <BolsaFilters 
                filters={{ ...filters, categorias_ids: filters.categorias_ids || [] }} 
                showFilters={showFilters} 
                onFilterChange={(u) => { 
                    dispatch({ type: 'SET_FILTERS', payload: u }); 
                    if (u.busqueda !== undefined) setSearchInput(u.busqueda); 
                }} 
                onToggleFilters={() => dispatch({ type: 'TOGGLE_FILTERS' })} 
                onResetFilters={() => { 
                    dispatch({ type: 'RESET_FILTERS' }); 
                    setSearchInput(""); 
                }} 
                onSearch={(e) => { 
                    e.preventDefault(); 
                    dispatch({ type: 'SET_FILTERS', payload: { busqueda: searchInput } }); 
                }} 
                onSearchImmediate={(term) => {
                    dispatch({ type: 'SET_FILTERS', payload: { busqueda: term } });
                }}
                searchInput={searchInput} 
                onSearchInputChange={setSearchInput} 
            />
            
            <BolsaToolbar 
                loading={loading} 
                totalCount={totalCount} 
                activeCategorias={activeCategorias} 
                busqueda={filters.busqueda} 
                viewMode={viewMode} 
                sortBy={sortBy} 
                onToggleViewMode={() => dispatch({ type: "TOGGLE_VIEW_MODE" })} 
                onSortChange={(s) => dispatch({ type: "SET_SORT", payload: s })} 
                onClearCategorias={() => dispatch({ type: "SET_FILTERS", payload: { categorias_ids: [] } })} 
            />
            
            <div className="flex-1 min-h-0 overflow-hidden">
                <div className="h-full flex flex-col md:flex-row gap-2 px-1">
                    <aside className="hidden md:flex md:flex-col w-64 shrink-0 h-full overflow-y-auto pr-2">
                        <SidebarFilters 
                            filters={{ ...filters, categorias_ids: filters.categorias_ids || [] }} 
                            onFilterChange={(u) => dispatch({ type: 'SET_FILTERS', payload: u })} 
                        />
                    </aside>
                    
                    <section className="flex-1 flex flex-col min-h-0 min-w-0">
                        <ConvocatoriaListView
                            convocatorias={convocatorias}
                            selectedConv={selectedConv}
                            loading={loading}
                            hasMore={hasMore}
                            viewMode={viewMode}
                            guardadosSet={guardadosSet}
                            isEgresado={isEgresado}
                            onCardClick={handleCardClick}
                            onToggleGuardar={toggleGuardado}
                            onLoadMore={() => dispatch({ type: 'INCREMENT_PAGE' })}
                            sentinelRef={sentinelRef}
                        />
                    </section>
                    
                </div>
            </div>

            <ConvocatoriaDetalleOverlay
                selectedConv={selectedConv}
                loadingDetalle={loadingDetalle}
                onClose={() => dispatch({ type: 'SET_DETALLE_SUCCESS', payload: null })}
                t={(key: string) => {
                    const map: Record<string, string> = {
                        "vacancyDetail": "Detalle de la vacante",
                        "loadingDetails": "Cargando detalles...",
                        "loading": "Cargando bolsa de empleo...",
                        "empty": "No se encontraron vacantes.",
                        "loadMore": "Cargar más",
                        "allLoaded": "— Todas las vacantes cargadas —"
                    };
                    return map[key] || key;
                }}
            />
        </div>
    );
}
