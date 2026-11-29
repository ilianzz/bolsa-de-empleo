"use client";

import { useEffect, useReducer, useCallback, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { categoriaApi, CategoriaItem, CategoriaPayload, carreraAdminApi } from "@/lib/adminApi";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";
import { sileo } from "@/lib/sileo";
import { CarreraItem } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import { ICON_COMPONENTS } from "./iconConfig";
import { CategoriaModal } from "./components/CategoriaModal";
import { CategoriaDeleteModal } from "./components/CategoriaDeleteModal";

type State = {
    categorias: CategoriaItem[];
    loading: boolean;
    modo: "crear" | "editar" | null;
    editando: CategoriaItem | null;
    form: CategoriaPayload;
    guardando: boolean;
    elimConfirm: string | null;
};

type Action =
    | { type: "SET_CATEGORIAS"; payload: CategoriaItem[] }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_MODO"; payload: { modo: "crear" | "editar" | null; cat?: CategoriaItem } }
    | { type: "SET_FORM"; payload: Partial<CategoriaPayload> }
    | { type: "SET_GUARDANDO"; payload: boolean }
    | { type: "SET_ELIM_CONFIRM"; payload: string | null };

const initialState: State = {
    categorias: [],
    loading: true,
    modo: null,
    editando: null,
    form: { nombre: "", color: "#003B2D", icono: "Briefcase", carreras_ids: [] },
    guardando: false,
    elimConfirm: null,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_CATEGORIAS": return { ...state, categorias: Array.isArray(action.payload) ? action.payload : [] };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_MODO": {
            if (action.payload.modo === "crear") {
                return { ...state, modo: "crear", editando: null, form: { nombre: "", color: "#003B2D", icono: "Briefcase", carreras_ids: [] } };
            }
            if (action.payload.modo === "editar" && action.payload.cat) {
                const cat = action.payload.cat;
                return {
                    ...state,
                    modo: "editar",
                    editando: cat,
                    form: { nombre: cat.nombre, color: cat.color ?? "var(--brand-dark)", icono: cat.icono ?? "Briefcase", carreras_ids: cat.carreras_ids ?? [] }
                };
            }
            return { ...state, modo: null, editando: null };
        }
        case "SET_FORM": return { ...state, form: { ...state.form, ...action.payload } };
        case "SET_GUARDANDO": return { ...state, guardando: action.payload };
        case "SET_ELIM_CONFIRM": return { ...state, elimConfirm: action.payload };
        default: return state;
    }
}

export default function CategoriasAdminPage() {
    const [carreras, setCarreras] = useState<CarreraItem[]>([]);

    const [state, dispatch] = useReducer(reducer, initialState);
    const { categorias, loading, modo, editando, form, guardando, elimConfirm } = state;

    useEffect(() => {
        carreraAdminApi.listar({ only_active: true }).then((d) => setCarreras(Array.isArray(d) ? d : [])).catch(() => setCarreras([]));
    }, []);

    const cargar = useCallback(async () => {
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            const data = await categoriaApi.listar();
            dispatch({ type: "SET_CATEGORIAS", payload: Array.isArray(data) ? data : [] });
        } catch {
            sileo.error({ description: "Error al cargar categorías." });
            dispatch({ type: "SET_CATEGORIAS", payload: [] });
        } finally {
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, []);

    useEffect(() => { cargar(); }, [cargar]);

    const guardar = async () => {
        if (!form.nombre.trim()) return;
        dispatch({ type: "SET_GUARDANDO", payload: true });
        try {
            if (modo === "crear") {
                await categoriaApi.crear(form);
                sileo.success({ description: "Categoría creada exitosamente." });
            } else if (modo === "editar" && editando) {
                await categoriaApi.actualizar(editando.id, form);
                sileo.success({ description: "Categoría actualizada." });
            }
            dispatch({ type: "SET_MODO", payload: { modo: null } });
            cargar();
        } catch {
            sileo.error({ description: "Error al guardar la categoría." });
        } finally {
            dispatch({ type: "SET_GUARDANDO", payload: false });
        }
    };

    const eliminar = async (id: string) => {
        try {
            await categoriaApi.eliminar(id);
            sileo.success({ description: "Categoría eliminada." });
            dispatch({ type: "SET_ELIM_CONFIRM", payload: null });
            cargar();
        } catch {
            sileo.error({ description: "Error al eliminar." });
        }
    };

    return (
        <AdminLayout title="Categorías" subtitle="Formulario: Egresados">

            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <p className="text-sm text-gray-500">{(Array.isArray(categorias) ? categorias.length : 0)} categoría{(Array.isArray(categorias) ? categorias.length : 0) !== 1 ? "s" : ""}</p>
                <Button
                    type="button"
                    onClick={() => dispatch({ type: "SET_MODO", payload: { modo: "crear" } })}
                >
                    <Plus size={16} /> Nueva Categoría
                </Button>
            </div>

            {/* Grid de categorías */}
            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, skeletonIdx) => (
                        <div key={`skeleton-card-${skeletonIdx}`} className="bg-panel-bg rounded-xl border border-gray-500 p-5 h-28 animate-pulse" />
                    ))}
                </div>
            ) : !Array.isArray(categorias) || categorias.length === 0 ? (
                <div className="bg-panel-bg rounded-xl border border-dashed border-gray-500 p-12 text-center">
                    <Tag size={36} className="text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-400 text-sm">Aún no hay categorías. ¡Crea la primera!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(Array.isArray(categorias) ? categorias : []).map((cat) => (
                        <div key={cat.id} className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5 flex flex-col gap-3">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div
                                        className="size-10 rounded-lg flex items-center justify-center text-white shadow-sm shrink-0"
                                        style={{ backgroundColor: cat.color ?? "var(--brand-dark)" }}
                                    >
                                        {cat.icono && ICON_COMPONENTS[cat.icono] ? (
                                            (() => {
                                                const Icon = ICON_COMPONENTS[cat.icono];
                                                return <Icon size={20} />;
                                            })()
                                        ) : (
                                            <Tag size={20} />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-900 text-sm">{cat.nombre}</h3>
                                        <p className="text-xs text-gray-400 font-mono">{cat.slug}</p>
                                        {Array.isArray(cat.carreras_nombres) && cat.carreras_nombres.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-1.5">
                                                {(Array.isArray(cat.carreras_nombres) ? cat.carreras_nombres : []).map((nom, i) => (
                                                    <span key={i} className="px-2 py-0.5 text-[10px] font-medium bg-blue-100 text-blue-700 rounded-full truncate max-w-[140px]">
                                                        {nom}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex gap-1 shrink-0 ml-2">
                                    <button
                                        type="button"
                                        onClick={() => dispatch({ type: "SET_MODO", payload: { modo: "editar", cat } })}
                                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                    >
                                        <Pencil size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => dispatch({ type: "SET_ELIM_CONFIRM", payload: cat.id })}
                                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {modo && (
                <CategoriaModal
                    modo={modo}
                    form={form}
                    guardando={guardando}
                    carreras={carreras}
                    onClose={() => dispatch({ type: "SET_MODO", payload: { modo: null } })}
                    onFormChange={(payload) => dispatch({ type: "SET_FORM", payload })}
                    onGuardar={guardar}
                />
            )}

            {elimConfirm && (
                <CategoriaDeleteModal
                    onClose={() => dispatch({ type: "SET_ELIM_CONFIRM", payload: null })}
                    onConfirm={() => eliminar(elimConfirm)}
                />
            )}
        </AdminLayout>
    );
}
