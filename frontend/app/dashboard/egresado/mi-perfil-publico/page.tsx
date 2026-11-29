"use client";

import { useEffect, useReducer, useCallback, useMemo } from "react";
import { egresadoApi } from "@/lib/egresadoApi";
import {
    PerfilPublicoCampoConfig,
    PerfilPublicoConfig,
    PerfilPublicoSavePayload,
} from "@/lib/types";
import { PasoConfigItem, SeccionConfigItem } from "@/lib/adminApi";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
import StepIndicator from "@/components/register/StepIndicator";
import { Loader2, Eye, EyeOff, GripVertical, Layout, Save } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { sileo } from "@/lib/sileo";
import { LazyMotion, domAnimation, m as fm, AnimatePresence } from "framer-motion";
import { ICONOS_DISPONIBLES } from "@/app/dashboard/admin/campos-dinamicos/constants";

type State = {
    loading: boolean;
    saving: boolean;
    config: PerfilPublicoCampoConfig[];
    pasosConfig: PasoConfigItem[];
    seccionesConfig: SeccionConfigItem[];
    currentStep: number;
};

type Action =
    | { type: "INITIAL_LOAD"; payload: { config: PerfilPublicoCampoConfig[]; pasos: PasoConfigItem[]; secciones: SeccionConfigItem[] } }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_SAVING"; payload: boolean }
    | { type: "SET_CURRENT_STEP"; payload: number }
    | { type: "TOGGLE_VISIBLE"; payload: { campo_id: string } }
    | { type: "TOGGLE_SECCION"; payload: { seccion: string; paso: number } }
    | { type: "TOGGLE_PASO"; payload: { paso: number } }
    | { type: "REORDER_CAMPOS"; payload: { paso: number; seccion: string | null; sourceIndex: number; destIndex: number } };

const initialState: State = {
    loading: true,
    saving: false,
    config: [],
    pasosConfig: [],
    seccionesConfig: [],
    currentStep: 1,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "INITIAL_LOAD":
            return {
                ...state,
                config: action.payload.config,
                pasosConfig: action.payload.pasos,
                seccionesConfig: action.payload.secciones,
                currentStep: action.payload.pasos.length > 0 ? action.payload.pasos[0].paso : 1,
                loading: false,
            };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_SAVING": return { ...state, saving: action.payload };
        case "SET_CURRENT_STEP": return { ...state, currentStep: action.payload };
        case "TOGGLE_VISIBLE": {
            const newConfig = state.config.map(c =>
                c.campo_config.id === action.payload.campo_id
                    ? { ...c, visible: !c.visible }
                    : c
            );
            return { ...state, config: newConfig };
        }
        case "TOGGLE_SECCION": {
            const { seccion, paso } = action.payload;
            const camposEnSeccion = state.config.filter(
                c => c.campo_config.seccion === seccion && c.campo_config.paso === paso
            );
            const allVisible = camposEnSeccion.every(c => c.visible);
            const newConfig = state.config.map(c => {
                if (c.campo_config.seccion === seccion && c.campo_config.paso === paso) {
                    return { ...c, visible: !allVisible };
                }
                return c;
            });
            return { ...state, config: newConfig };
        }
        case "TOGGLE_PASO": {
            const { paso } = action.payload;
            const camposEnPaso = state.config.filter(c => c.campo_config.paso === paso);
            const allVisible = camposEnPaso.every(c => c.visible);
            const newConfig = state.config.map(c => {
                if (c.campo_config.paso === paso) {
                    return { ...c, visible: !allVisible };
                }
                return c;
            });
            return { ...state, config: newConfig };
        }
        case "REORDER_CAMPOS": {
            const { paso, seccion, sourceIndex, destIndex } = action.payload;
            const camposEnGrupo = state.config
                .map((c, i) => ({ ...c, _originalIndex: i }))
                .filter(c => {
                    if (c.campo_config.paso !== paso) return false;
                    if (seccion === null) return !c.campo_config.seccion;
                    return c.campo_config.seccion === seccion;
                });

            const [moved] = camposEnGrupo.splice(sourceIndex, 1);
            camposEnGrupo.splice(destIndex, 0, moved);

            const newConfig = [...state.config];
            camposEnGrupo.forEach((campo, idx) => {
                const origIdx = (campo as any)._originalIndex;
                newConfig[origIdx] = { ...newConfig[origIdx], orden: idx };
            });

            return { ...state, config: newConfig };
        }
        default: return state;
    }
}

export default function MiPerfilPublicoPage() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { loading, saving, config, pasosConfig, seccionesConfig, currentStep } = state;

    const loadData = useCallback(async () => {
        dispatch({ type: "SET_LOADING", payload: true });
        try {
            const data: PerfilPublicoConfig = await egresadoApi.obtenerConfigPerfilPublico();
            dispatch({
                type: "INITIAL_LOAD",
                payload: {
                    config: data.config,
                    pasos: data.pasos as unknown as PasoConfigItem[],
                    secciones: data.secciones as unknown as SeccionConfigItem[],
                },
            });
        } catch {
            sileo.error({ description: "Error al cargar la configuración del perfil público." });
        } finally {
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleSave = async () => {
        dispatch({ type: "SET_SAVING", payload: true });
        try {
            const payload: PerfilPublicoSavePayload = {
                configs: config.map(c => ({
                    campo_id: c.campo_config.id,
                    visible: c.visible,
                    orden: c.orden,
                })),
            };
            await egresadoApi.guardarConfigPerfilPublico(payload);
            sileo.success({ description: "Configuración del perfil público guardada." });
        } catch {
            sileo.error({ description: "Error al guardar la configuración." });
        } finally {
            dispatch({ type: "SET_SAVING", payload: false });
        }
    };

    const onDragEnd = (result: any) => {
        if (!result.destination) return;
        const { source, destination } = result;

        const sourceDroppableId = source.droppableId;
        const destDroppableId = destination.droppableId;

        const parseDroppableId = (id: string): { paso: number; seccion: string | null } => {
            if (id.startsWith("seccion-")) {
                const parts = id.replace("seccion-", "").split("||");
                return { paso: parseInt(parts[0]), seccion: parts[1] };
            }
            return { paso: parseInt(id.replace("sin-seccion-", "")), seccion: null };
        };

        const sourceParsed = parseDroppableId(sourceDroppableId);
        const destParsed = parseDroppableId(destDroppableId);

        if (sourceParsed.paso !== destParsed.paso || sourceParsed.seccion !== destParsed.seccion) return;

        dispatch({
            type: "REORDER_CAMPOS",
            payload: {
                paso: sourceParsed.paso,
                seccion: sourceParsed.seccion,
                sourceIndex: source.index,
                destIndex: destination.index,
            },
        });
    };

    const camposDelPaso = useMemo(
        () => config.filter(c => c.campo_config.paso === currentStep),
        [config, currentStep]
    );

    const seccionesDelPaso = useMemo(
        () => seccionesConfig.filter(s => s.paso === currentStep).sort((a, b) => a.orden - b.orden),
        [seccionesConfig, currentStep]
    );

    const nombresSeccionesDelPaso = useMemo(
        () => new Set(seccionesDelPaso.map(s => s.titulo)),
        [seccionesDelPaso]
    );

    const camposSinSeccionDelPaso = useMemo(
        () => camposDelPaso.filter(c => !c.campo_config.seccion || !nombresSeccionesDelPaso.has(c.campo_config.seccion)),
        [camposDelPaso, nombresSeccionesDelPaso]
    );

    const currentPasoInfo = pasosConfig.find(p => p.paso === currentStep);

    if (loading) return (
        <EgresadoLayout title="Mi Perfil Público" subtitle="Cargando configuración...">
            <div className="flex flex-col justify-center items-center py-32 space-y-4">
                <Loader2 className="animate-spin text-brand-dark" size={48} />
                <p className="text-gray-400 font-medium animate-pulse">Sincronizando configuración...</p>
            </div>
        </EgresadoLayout>
    );

    return (
        <EgresadoLayout title="Mi Perfil Público" subtitle="Configura qué información ven las empresas de tu perfil.">
            <div className="max-w-4xl mx-auto space-y-10 pb-20">
                <StepIndicator
                    currentStep={currentStep}
                    totalSteps={pasosConfig.length}
                    pasosConfig={pasosConfig}
                />

                <AnimatePresence mode="wait">
                    <fm.div
                        key={`step-${currentStep}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden"
                    >
                        <div className="px-10 py-12 border-b border-gray-50 flex flex-col md:flex-row md:items-center gap-8">
                            <div className="size-16 rounded-xl bg-gray-50 flex items-center justify-center text-brand-dark shrink-0 border border-gray-100">
                                {(() => {
                                    const IconData = ICONOS_DISPONIBLES.find(i => i.name === currentPasoInfo?.icono);
                                    const Icon = IconData ? IconData.Icon : Layout;
                                    return <Icon size={30} strokeWidth={1.5} />;
                                })()}
                            </div>
                            <div className="space-y-1 flex-1">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-2xl font-black text-gray-900 tracking-tight uppercase">
                                            {currentPasoInfo?.titulo || "Información"}
                                        </h2>
                                        <span className="text-[10px] font-bold text-brand-dark uppercase tracking-widest bg-emerald-50/50 px-2 py-0.5 rounded border border-emerald-100/30">
                                            {camposDelPaso.filter(c => c.visible).length}/{camposDelPaso.length} visibles
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => dispatch({ type: "TOGGLE_PASO", payload: { paso: currentStep } })}
                                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-brand-dark border border-brand-dark rounded-lg hover:bg-brand-dark hover:text-white transition"
                                    >
                                        {camposDelPaso.every(c => c.visible) ? <EyeOff size={16} /> : <Eye size={16} />}
                                        {camposDelPaso.every(c => c.visible) ? "Ocultar todos" : "Mostrar todos"}
                                    </button>
                                </div>
                                <p className="text-sm text-gray-400 font-medium leading-relaxed">
                                    {currentPasoInfo?.descripcion || "Configura la visibilidad de los campos de esta sección."}
                                </p>
                            </div>
                        </div>

                        <div className="p-10 md:p-14">
                            <DragDropContext onDragEnd={onDragEnd}>
                                {seccionesDelPaso.length > 0 && (
                                    <div className="space-y-8">
                                        {seccionesDelPaso.map(sec => {
                                            const camposSec = camposDelPaso.filter(c => c.campo_config.seccion === sec.titulo);
                                            const allVisible = camposSec.every(c => c.visible);

                                            return (
                                                <div key={sec.id} className="space-y-4">
                                                    <div className="flex items-center justify-between border-l-4 border-brand-dark pl-4 py-1">
                                                        <div className="flex items-center gap-3">
                                                            <h4 className="font-extrabold text-brand-dark uppercase tracking-widest text-sm">
                                                                {sec.titulo}
                                                            </h4>
                                                            <span className="text-[10px] font-bold text-gray-400 uppercase">
                                                                {camposSec.filter(c => c.visible).length}/{camposSec.length}
                                                            </span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => dispatch({ type: "TOGGLE_SECCION", payload: { seccion: sec.titulo, paso: sec.paso } })}
                                                            className={`p-1.5 rounded-lg transition-colors ${allVisible ? "text-brand-dark hover:bg-emerald-50" : "text-gray-400 hover:bg-gray-50"}`}
                                                            title={allVisible ? "Ocultar sección" : "Mostrar sección"}
                                                        >
                                                            {allVisible ? <Eye size={18} /> : <EyeOff size={18} />}
                                                        </button>
                                                    </div>
                                                    <Droppable droppableId={`seccion-${sec.paso}||${sec.titulo}`} direction="vertical">
                                                        {(prov, snap) => (
                                                            <div
                                                                ref={prov.innerRef}
                                                                {...prov.droppableProps}
                                                                className={`space-y-3 min-h-[60px] p-4 rounded-2xl border-2 border-dashed transition-all ${
                                                                    snap.isDraggingOver
                                                                        ? "border-brand-dark bg-brand-dark/5"
                                                                        : "border-gray-200 bg-gray-50/30 hover:border-emerald-200"
                                                                }`}
                                                            >
                                                                {camposSec.map((campo, idx) => (
                                                                    <CampoConfigCard
                                                                        key={campo.campo_config.id}
                                                                        campo={campo}
                                                                        index={idx}
                                                                        onToggle={() => dispatch({ type: "TOGGLE_VISIBLE", payload: { campo_id: campo.campo_config.id } })}
                                                                    />
                                                                ))}
                                                                {prov.placeholder}
                                                            </div>
                                                        )}
                                                    </Droppable>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {camposSinSeccionDelPaso.length > 0 && (
                                    <div className={`space-y-4 ${seccionesDelPaso.length > 0 ? "mt-8" : ""}`}>
                                        <div className="border-l-4 border-gray-300 pl-4 py-1">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                                                Sin sección específica
                                            </span>
                                        </div>
                                        <Droppable droppableId={`sin-seccion-${currentStep}`} direction="vertical">
                                            {(prov, snap) => (
                                                <div
                                                    ref={prov.innerRef}
                                                    {...prov.droppableProps}
                                                    className={`space-y-3 min-h-[60px] p-4 rounded-2xl border-2 border-dashed transition-all ${
                                                        snap.isDraggingOver
                                                            ? "border-brand-dark bg-brand-dark/5"
                                                            : "border-gray-200 bg-gray-50/30 hover:border-emerald-200"
                                                    }`}
                                                >
                                                    {camposSinSeccionDelPaso.map((campo, idx) => (
                                                        <CampoConfigCard
                                                            key={campo.campo_config.id}
                                                            campo={campo}
                                                            index={idx}
                                                            onToggle={() => dispatch({ type: "TOGGLE_VISIBLE", payload: { campo_id: campo.campo_config.id } })}
                                                        />
                                                    ))}
                                                    {prov.placeholder}
                                                </div>
                                            )}
                                        </Droppable>
                                    </div>
                                )}

                                {camposDelPaso.length === 0 && (
                                    <div className="text-center py-20 bg-gray-50/30 rounded-xl border border-dashed border-gray-200">
                                        <p className="text-gray-400 text-sm font-medium">No hay campos en esta sección.</p>
                                    </div>
                                )}
                            </DragDropContext>
                        </div>

                        <div className="px-6 py-6 sm:px-10 sm:py-8 bg-gray-50/30 border-t border-gray-100 flex flex-col sm:flex-row items-center sm:justify-between gap-4">
                            <button
                                type="button"
                                onClick={() => {
                                    const currentIndex = pasosConfig.findIndex(p => p.paso === currentStep);
                                    if (currentIndex > 0) {
                                        dispatch({ type: "SET_CURRENT_STEP", payload: pasosConfig[currentIndex - 1].paso });
                                    }
                                }}
                                disabled={pasosConfig.length === 0 || currentStep === pasosConfig[0]?.paso}
                                className="w-full sm:w-auto text-sm font-bold text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-20 flex items-center justify-center gap-2"
                            >
                                Anterior
                            </button>

                            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="w-full sm:w-auto text-sm font-bold text-brand-dark hover:text-[#004d3a] transition-all flex items-center justify-center gap-2"
                                >
                                    <Save size={14} className={saving ? "animate-spin" : ""} />
                                    Guardar
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        const currentIndex = pasosConfig.findIndex(p => p.paso === currentStep);
                                        if (currentIndex < pasosConfig.length - 1) {
                                            dispatch({ type: "SET_CURRENT_STEP", payload: pasosConfig[currentIndex + 1].paso });
                                        }
                                    }}
                                    disabled={pasosConfig.length === 0 || currentStep === pasosConfig[pasosConfig.length - 1]?.paso}
                                    className="w-full sm:w-auto bg-brand-dark text-white px-8 py-3.5 rounded-xl text-sm font-black hover:bg-black transition-all shadow-lg shadow-brand-dark/10 active:scale-95 flex items-center justify-center gap-3 disabled:opacity-40"
                                >
                                    Siguiente
                                </button>
                            </div>
                        </div>
                    </fm.div>
                </AnimatePresence>

                {/* Resumen de configuración */}
                <div className="bg-panel-bg rounded-2xl shadow-sm border border-gray-500 p-8">
                    <h3 className="text-lg font-black text-gray-900 uppercase mb-4">Resumen de Configuración</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                            <p className="text-2xl font-black text-brand-dark">{config.filter(c => c.visible).length}</p>
                            <p className="text-xs font-bold text-gray-500 uppercase">Campos visibles</p>
                        </div>
                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                            <p className="text-2xl font-black text-gray-600">{config.filter(c => !c.visible).length}</p>
                            <p className="text-xs font-bold text-gray-500 uppercase">Campos ocultos</p>
                        </div>
                        <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                            <p className="text-2xl font-black text-blue-600">{pasosConfig.length}</p>
                            <p className="text-xs font-bold text-gray-500 uppercase">Pasos</p>
                        </div>
                        <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                            <p className="text-2xl font-black text-purple-600">{seccionesConfig.length}</p>
                            <p className="text-xs font-bold text-gray-500 uppercase">Secciones</p>
                        </div>
                    </div>
                </div>
            </div>
        </EgresadoLayout>
    );
}

function CampoConfigCard({ campo, index, onToggle }: {
    campo: PerfilPublicoCampoConfig;
    index: number;
    onToggle: () => void;
}) {
    return (
        <Draggable draggableId={campo.campo_config.id} index={index}>
            {(prov, snap) => (
                <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 bg-panel-bg transition-all ${
                        snap.isDragging ? "shadow-2xl border-brand-dark scale-[1.01] ring-2 ring-brand-dark/20" : "border-gray-200 hover:border-emerald-200 hover:shadow-md"
                    } ${!campo.visible ? "opacity-50" : ""}`}
                    style={{
                        ...prov.draggableProps.style,
                        zIndex: snap.isDragging ? 9999 : undefined,
                    }}
                >
                    <div {...prov.dragHandleProps} className="p-2 -ml-1 text-gray-400 hover:text-brand-dark cursor-grab active:cursor-grabbing transition-colors rounded-lg hover:bg-gray-100">
                        <GripVertical size={20} />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-gray-900 truncate">
                                {campo.campo_config.etiqueta}
                            </span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase bg-gray-100 px-1.5 py-0.5 rounded">
                                {campo.campo_config.tipo}
                            </span>
                        </div>
                        {campo.valor && (
                            <p className="text-xs text-gray-400 truncate mt-0.5">
                                Valor: {typeof campo.valor === "string" ? campo.valor : JSON.stringify(campo.valor)}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onToggle}
                        className={`p-2 rounded-lg transition-all ${
                            campo.visible
                                ? "text-brand-dark bg-emerald-50 hover:bg-emerald-100"
                                : "text-gray-400 bg-gray-50 hover:bg-gray-100"
                        }`}
                        title={campo.visible ? "Ocultar campo" : "Mostrar campo"}
                    >
                        {campo.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                </div>
            )}
        </Draggable>
    );
}
