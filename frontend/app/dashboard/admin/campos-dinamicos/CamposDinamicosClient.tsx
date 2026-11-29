"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import {
    Loader2, Mail, Phone, Calendar,
    Hash, List, CheckSquare, FileUp, Type, AlignLeft, Eye,
    GripVertical, Edit2, Trash2, Layout, Layers, Plus, MapPin, Banknote,
    ToggleLeft, ToggleRight, ClipboardCheck, History, X
} from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

import { Button } from "@/components/ui/button";
import AdminLayout from "@/components/admin/AdminLayout";
import { useCamposDinamicos } from "./hooks/useCamposDinamicos";
import { Action } from "./hooks/state";
import { 
    CampoDinamicoItem, 
    CampoDinamicoPayload,
    PasoConfigItem, 
    PasoConfigPayload,
    SeccionConfigItem,
    SeccionConfigPayload,
    campoDinamicoApi,
    encuestaAdminApi,
} from "@/lib/adminApi";
import FieldModal from "@/components/admin/campos-dinamicos/FieldModal";
import PasoModal from "@/components/admin/campos-dinamicos/PasoModal";
import SeccionModal from "@/components/admin/campos-dinamicos/SeccionModal";
import ElimConfirmModal from "@/components/admin/campos-dinamicos/ElimConfirmModal";
import FormPreview from "@/components/admin/campos-dinamicos/FormPreview";
import { sileo } from "@/lib/sileo";

// Module-level constants
const VALID_FORMS = ["graduate", "company", "employer_survey", "graduate_survey", "convocatoria"] as const;
type ValidForm = typeof VALID_FORMS[number];

const TIPO_TO_FORM_MAP: Record<string, ValidForm | undefined> = {
    egresado: "graduate",
    empresa: "company",
    convocatoria: "convocatoria",
    encuesta_egresado: "graduate_survey",
    encuesta_empresa: "employer_survey",
    graduate: "graduate",
    company: "company",
    employer_survey: "employer_survey",
    graduate_survey: "graduate_survey",
};

const FORM_LABELS: Record<string, string> = {
    graduate: "Egresados",
    company: "Empresas",
    employer_survey: "Encuesta Empleadores",
    graduate_survey: "Encuesta Egresados",
    convocatoria: "Convocatorias"
};

const ACCION_LABELS: Record<string, string> = {
    created: "Creado",
    updated: "Actualizado",
    deleted: "Eliminado",
    activated: "Activado",
    deactivated: "Desactivado",
};

const ACCION_COLORS: Record<string, string> = {
    created: "bg-emerald-100 text-emerald-700",
    updated: "bg-blue-100 text-blue-700",
    deleted: "bg-red-100 text-red-700",
    activated: "bg-emerald-100 text-emerald-700",
    deactivated: "bg-gray-100 text-gray-700",
};

export function CamposDinamicosClient() {
    const searchParams = useSearchParams();
    const {
        tipoForm, campos, loading, modal, form, editId, guardando, reordenando, elimConfirm,
        pasosConfig, pasoModal, pasoEditId, pasoForm, guardandoPaso,
        secciones, seccionModal, seccionEditId, seccionForm, guardandoSeccion,
        dispatch, abrirModal, guardar, eliminar, onDragEnd,
        abrirPasoModal, guardarPaso, eliminarPaso, abrirSeccionModal, guardarSeccion, eliminarSeccion,
        TIPOS, ICONOS_DISPONIBLES
    } = useCamposDinamicos();

    const [previewMode, setPreviewMode] = React.useState(false);
    // Estado de activación de encuestas
    const [encuestaEgresadosActiva, setEncuestaEgresadosActiva] = React.useState<boolean | null>(null);
    const [encuestaEmpleadoresActiva, setEncuestaEmpleadoresActiva] = React.useState<boolean | null>(null);
    const [togglingEncuesta, setTogglingEncuesta] = React.useState(false);
    // Estado del historial
    const [showHistorial, setShowHistorial] = React.useState(false);
    interface HistorialEntry { id: string; accion: string; elemento_etiqueta?: string; elemento_nombre?: string; tipo_elemento: string; usuario_email?: string; created_at: string; }
    const [historialData, setHistorialData] = React.useState<HistorialEntry[]>([]);
    const [loadingHistorial, setLoadingHistorial] = React.useState(false);

    const formParam = searchParams.get("form");
    const tipoParam = searchParams.get("tipo");

    const isValidForm = (value: string | null | undefined): value is ValidForm =>
        typeof value === "string" && VALID_FORMS.includes(value as ValidForm);

    const resolvedForm: ValidForm | null = (() => {
        if (tipoParam) {
            return TIPO_TO_FORM_MAP[tipoParam] ?? (isValidForm(tipoParam) ? tipoParam : null);
        }

        return isValidForm(formParam) ? formParam : null;
    })();

    if (resolvedForm && resolvedForm !== tipoForm) {
        dispatch({ type: "SET_TIPO_FORM", payload: resolvedForm });
    }

    // Cargar estado de encuestas desde EncuestaDefinicion al montar
    React.useEffect(() => {
        encuestaAdminApi.listar("egresado")
            .then((items) => setEncuestaEgresadosActiva(items.some(i => i.activa)))
            .catch(() => console.warn("Error al cargar estado de encuesta egresados"));
        encuestaAdminApi.listar("empresa")
            .then((items) => setEncuestaEmpleadoresActiva(items.some(i => i.activa)))
            .catch(() => console.warn("Error al cargar estado de encuesta empresas"));
    }, []);

    // Cambiar el estado de activación de la primera encuesta del tipo actual
    const handleToggleEncuesta = async () => {
        const role = tipoForm === "graduate_survey" ? "egresado" : "empresa";
        if (!role) return;

        setTogglingEncuesta(true);
        try {
            const items = await encuestaAdminApi.listar(role);
            if (items.length === 0) {
                sileo.error({ description: "No hay encuestas configuradas para este rol." });
                return;
            }
            const target = items.find(i => i.activa) || items[0];
            const result = await encuestaAdminApi.toggle(target.id);

            const activa = result.activa;
            if (role === "egresado") {
                setEncuestaEgresadosActiva(activa);
            } else {
                setEncuestaEmpleadoresActiva(activa);
            }
            sileo.success({
                title: activa ? "Encuesta Activada" : "Encuesta Desactivada",
                description: activa
                    ? "Los usuarios verán la encuesta al iniciar sesión."
                    : "La encuesta ya no aparecerá automáticamente.",
            });
        } catch {
            sileo.error({ description: "No se pudo cambiar el estado de la encuesta." });
        } finally {
            setTogglingEncuesta(false);
        }
    };

    const handleVerHistorial = async () => {
        setLoadingHistorial(true);
        try {
            const data = await campoDinamicoApi.historial(undefined, undefined, 50);
            setHistorialData(data);
            setShowHistorial(true);
        } catch {
            sileo.error({ description: "No se pudo cargar el historial." });
        } finally {
            setLoadingHistorial(false);
        }
    };

    const getAccionLabel = (accion: string) => {
        return ACCION_LABELS[accion] || accion;
    };

    const getAccionColor = (accion: string) => {
        return ACCION_COLORS[accion] || "bg-gray-100 text-gray-700";
    };


    if (loading) {
        return (
            <AdminLayout title="Campos Dinámicos" subtitle="Cargando configuración...">
                <div className="p-8 flex flex-col items-center justify-center min-h-100">
                    <Loader2 className="animate-spin text-brand-dark mb-4" size={40} />
                    <p className="text-gray-500 font-medium">Conectando con el servidor...</p>
                </div>
            </AdminLayout>
        );
    }

    const pasosConCampos = Array.from(new Set(campos.map((c: CampoDinamicoItem) => c.paso)));
    const pasosConfigurados = pasosConfig.map((p: PasoConfigItem) => p.paso);
    const todosLosPasos = Array.from(new Set([...pasosConCampos, ...pasosConfigurados])).sort((a: number, b: number) => a - b);

    const displayPasos = todosLosPasos.length > 0 
        ? todosLosPasos.map((stepNum: number) => {
            const configReal = pasosConfig.find((p: PasoConfigItem) => p.paso === stepNum);
            return configReal || {
                paso: stepNum,
                titulo: `Información General`,
                descripcion: "",
                id: `virtual-step-${stepNum}`,
                tipo_formulario: tipoForm,
                icono: "Layout"
            };
        })
        : [{ paso: 1, titulo: `Información General`, descripcion: "", id: `virtual-step-1`, tipo_formulario: tipoForm, icono: "Layout" }];

    const formLabels: Record<string, string> = {
        graduate: "Egresados",
        company: "Empresas",
        employer_survey: "Encuesta Empleadores",
        graduate_survey: "Encuesta Egresados",
        convocatoria: "Convocatorias"
    };

    return (
        <AdminLayout title={`Campos — ${formLabels[tipoForm] || tipoForm}`} subtitle={`Administra los campos dinámicos del formulario de ${formLabels[tipoForm]?.toLowerCase() || tipoForm}`}>
            <div className="flex flex-col gap-8">
                {/* Contenido Principal */}
                <main className="flex-1 min-w-0 space-y-8">
                    <header className="flex items-center justify-between bg-panel-bg p-6 rounded-2xl shadow-sm border border-gray-500">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-brand-dark/5 rounded-xl">
                                <ClipboardCheck size={22} className="text-brand-dark" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 uppercase">
                                    Formulario: {formLabels[tipoForm] || tipoForm}
                                </h2>
                                <p className="text-sm text-gray-500">Configura los campos dinámicos del formulario</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Toggle de encuesta: solo visible para encuestas */}
                            {(tipoForm === "graduate_survey" || tipoForm === "employer_survey") && (() => {
                                const activa = tipoForm === "graduate_survey" ? encuestaEgresadosActiva : encuestaEmpleadoresActiva;
                                return (
                                    <button
                                        type="button"
                                        id={`toggle-encuesta-${tipoForm}`}
                                        onClick={handleToggleEncuesta}
                                        disabled={togglingEncuesta || activa === null}
                                        title={activa ? "La encuesta está activa. Click para desactivar." : "La encuesta está inactiva. Click para activar."}
                                        className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-black shadow-sm border transition-all active:scale-95 ${
                                            activa
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                                : "bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100"
                                        } disabled:opacity-60`}
                                    >
                                        {togglingEncuesta ? (
                                            <Loader2 size={18} className="animate-spin" />
                                        ) : activa ? (
                                            <ToggleRight size={22} className="text-emerald-600" />
                                        ) : (
                                            <ToggleLeft size={22} className="text-gray-400" />
                                        )}
                                        <span>
                                            Encuesta {activa ? <span className="text-emerald-700">Activa</span> : <span className="text-gray-400">Inactiva</span>}
                                        </span>
                                    </button>
                                );
                            })()}
                            <button 
                                type="button"
                                onClick={handleVerHistorial}
                                disabled={loadingHistorial}
                                className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold border border-gray-500 hover:bg-gray-200 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {loadingHistorial ? <Loader2 size={18} className="animate-spin" /> : <History size={18} />}
                                Historial
                            </button>
                            <Button type="button" onClick={() => setPreviewMode(true)} variant="preview" className="gap-2 px-6 py-2.5 rounded-xl font-black">
                                <Eye size={18} /> Previsualizar
                            </Button>
                        </div>
                    </header>

                    <div className="space-y-6">
                        <DragDropContext onDragEnd={onDragEnd}>
                            {displayPasos.map((pConfig) => (
                                <StepContainer 
                                    key={pConfig.id} pConfig={pConfig} campos={campos} secciones={secciones}
                                    previewMode={previewMode} abrirPasoModal={abrirPasoModal} eliminarPaso={eliminarPaso}
                                    abrirSeccionModal={abrirSeccionModal} eliminarSeccion={eliminarSeccion}
                                    abrirModal={abrirModal} dispatch={dispatch} ICONOS_DISPONIBLES={ICONOS_DISPONIBLES}
                                />
                            ))}
                        </DragDropContext>
                    </div>
                </main>
            </div>
            
            {/* Modales */}
            <FieldModal isOpen={modal} onClose={() => dispatch({ type: "SET_MODAL", payload: false })} editId={editId} tipoForm={tipoForm} form={form} setForm={(f: CampoDinamicoPayload | ((prev: CampoDinamicoPayload) => CampoDinamicoPayload)) => dispatch({ type: "SET_FORM", payload: f as React.SetStateAction<CampoDinamicoPayload> })} guardando={guardando} onSave={guardar} steps={pasosConfig.map((p: { paso: number }) => p.paso)} pasosConfig={pasosConfig} tipos={TIPOS} secciones={secciones} availableFields={campos.map((c: CampoDinamicoItem) => ({ nombre: c.nombre, etiqueta: c.etiqueta }))} />
            <PasoModal isOpen={pasoModal} onClose={() => dispatch({ type: "SET_PASO_MODAL", payload: false })} pasoEditId={pasoEditId} pasoForm={pasoForm} setPasoForm={(f: PasoConfigPayload | ((prev: PasoConfigPayload) => PasoConfigPayload)) => dispatch({ type: "SET_PASO_FORM", payload: f as React.SetStateAction<PasoConfigPayload> })} guardandoPaso={guardandoPaso} onSavePaso={guardarPaso} iconosDisponibles={ICONOS_DISPONIBLES} />
            <SeccionModal isOpen={seccionModal} onClose={() => dispatch({ type: "SET_SECCION_MODAL", payload: false })} seccionEditId={seccionEditId} seccionForm={seccionForm} setSeccionForm={(f: SeccionConfigPayload | ((prev: SeccionConfigPayload) => SeccionConfigPayload)) => dispatch({ type: "SET_SECCION_FORM", payload: f as React.SetStateAction<SeccionConfigPayload> })} guardandoSeccion={guardandoSeccion} onSaveSeccion={guardarSeccion} />
            <ElimConfirmModal isOpen={!!elimConfirm} onClose={() => dispatch({ type: "SET_ELIM_CONFIRM", payload: null })} onConfirm={() => elimConfirm && eliminar(elimConfirm)} />
            <FormPreview isOpen={previewMode} onClose={() => setPreviewMode(false)} tipoForm={tipoForm} campos={campos} pasos={displayPasos} />
            
            {/* Modal de Historial */}
            {showHistorial && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    role="button"
                    tabIndex={0}
                    aria-label="Cerrar historial"
                    onClick={() => setShowHistorial(false)}
                    onKeyDown={(e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") setShowHistorial(false); }}
                >
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-6 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-lg">Historial de Cambios</h3>
                                <p className="text-xs text-gray-500">Registro de modificaciones en campos dinámicos</p>
                            </div>
                            <button type="button" onClick={() => setShowHistorial(false)} className="text-gray-400 hover:text-gray-600 p-1">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto max-h-[60vh]">
                            {historialData.length === 0 ? (
                                <p className="text-center text-gray-500 py-8">No hay registros de historial</p>
                            ) : (
                                <div className="space-y-3">
                                    {historialData.map((item: HistorialEntry) => (
                                        <div key={item.id} className="flex items-start gap-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
                                            <div className={`px-2.5 py-1 rounded-lg text-xs font-bold ${getAccionColor(item.accion)}`}>
                                                {getAccionLabel(item.accion)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-gray-900 truncate">
                                                    {item.elemento_etiqueta || item.elemento_nombre || "Elemento sin nombre"}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {item.tipo_elemento} • {item.usuario_email || "Sistema"}
                                                </p>
                                            </div>
                                            <div className="text-xs text-gray-400 shrink-0">
                                                {new Date(item.created_at).toLocaleString("es-CO", { 
                                                    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" 
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

function StepContainer({ pConfig, campos, secciones, previewMode, abrirPasoModal, eliminarPaso, abrirSeccionModal, eliminarSeccion, abrirModal, dispatch, ICONOS_DISPONIBLES }: {
    pConfig: PasoConfigItem & { id: string };
    campos: CampoDinamicoItem[];
    secciones: SeccionConfigItem[];
    previewMode: boolean;
    abrirPasoModal: (paso?: PasoConfigItem & { id: string }) => void;
    eliminarPaso: (id: string) => Promise<void>;
    abrirSeccionModal: (pasoNum: number, seccion?: SeccionConfigItem) => void;
    eliminarSeccion: (id: string) => Promise<void>;
    abrirModal: (campo?: CampoDinamicoItem, pasoInicial?: number) => void;
    dispatch: React.Dispatch<Action>;
    ICONOS_DISPONIBLES: { name: string; Icon: React.ComponentType<{ size?: number }> }[];
}) {
    const seccionesDelPaso = secciones.filter(s => s.paso === pConfig.paso).sort((a, b) => (a.orden || 0) - (b.orden || 0));
    const nombresSeccionesPaso = new Set(seccionesDelPaso.map(s => s.titulo));
    const camposSinSeccion = campos.filter(c => c.paso === pConfig.paso && (!c.seccion || !nombresSeccionesPaso.has(c.seccion)));

    return (
        <div id={`step-${pConfig.paso}`} className="bg-panel-bg rounded-xl shadow-sm border border-gray-500 group/step scroll-mt-24">
            <div className="px-4 py-3 bg-gray-50/50 border-b flex flex-wrap gap-4 flex-col lg:flex-row items-start lg:items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="size-12 rounded-xl bg-white text-brand-dark flex items-center justify-center border shadow-sm group-hover/step:border-emerald-200 transition-colors">
                        {(() => {
                            const IconData = ICONOS_DISPONIBLES.find(i => i.name === pConfig.icono);
                            const Icon = IconData ? IconData.Icon : Layout;
                            return <Icon size={24} />;
                        })()}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase text-brand-dark bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Paso {pConfig.paso}</span>
                            <h3 className="font-black text-gray-900 text-lg uppercase">{pConfig.titulo || "General"}</h3>
                            <button type="button" onClick={() => abrirPasoModal(pConfig)} className="p-1 text-gray-400 hover:text-brand-dark transition-colors" title="Configurar Paso"><Edit2 size={14} /></button>
                            {pConfig.id && !pConfig.id.startsWith("virtual") && <button type="button" onClick={() => eliminarPaso(pConfig.id)} className="p-1 text-gray-400 hover:text-red-500 transition-colors" title="Eliminar Paso"><Trash2 size={14} /></button>}
                        </div>
                        <p className="text-sm text-gray-500 line-clamp-1 italic">{pConfig.descripcion || "Personaliza este paso."}</p>
                    </div>
                </div>
                {!previewMode && (
                    <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-gray-500 shadow-sm w-full lg:w-auto overflow-x-auto">
                        <span className="text-[10px] font-bold text-gray-800 uppercase tracking-widest px-3 border-r border-gray-500 mr-1 hidden sm:block">
                            Crear -&gt;
                        </span>
                        <button type="button" onClick={() => abrirPasoModal()} className="flex-1 lg:flex-none justify-center flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-brand-dark rounded-lg text-[10px] font-bold uppercase transition hover:bg-emerald-50 hover:text-brand-dark border border-gray-500 hover:border-emerald-100">
                            <Layers size={14} className="text-brand-dark/50" /> Paso
                        </button>
                        <button type="button" onClick={() => abrirSeccionModal(pConfig.paso)} className="flex-1 lg:flex-none justify-center flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-blue-700 rounded-lg text-[10px] font-bold uppercase transition hover:bg-blue-50 hover:text-blue-700 border border-gray-500 hover:border-blue-100">
                            <Layout size={14} className="text-blue-700/50" /> Sección
                        </button>
                        <Button type="button" onClick={() => abrirModal(undefined, pConfig.paso)} className="flex-1 lg:flex-none text-[10px]">
                            <Plus size={14} /> Campo
                        </Button>
                    </div>
                )}
            </div>
            <div className="p-4 space-y-6">
                {seccionesDelPaso.map(sec => (
                    <div key={sec.id} className="space-y-4">
                        <div className="flex items-center justify-between border-l-4 border-blue-700 pl-4 py-1">
                            <h4 className="font-extrabold text-blue-800 uppercase tracking-widest text-sm">{sec.titulo}</h4>
                            {!previewMode && (
                                <div className="flex items-center gap-1">
                                    <button type="button" onClick={() => abrirSeccionModal(pConfig.paso, sec)} className="p-1 text-gray-400 hover:text-blue-600 transition-colors"><Edit2 size={14} /></button>
                                    <button type="button" onClick={() => eliminarSeccion(sec.id)} className="p-1 text-gray-400 hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                                </div>
                            )}
                        </div>
                        <Droppable droppableId={`seccion-${sec.id}`} direction="vertical">
                            {(prov, snap) => (
                                <div ref={prov.innerRef} {...prov.droppableProps} className={`relative grid grid-cols-12 gap-4 min-h-25 p-4 rounded-2xl border-2 border-dashed transition-all duration-200 ${snap.isDraggingOver ? "border-blue-400 bg-blue-50/30 overflow-visible" : "border-gray-500 bg-gray-50/20 hover:border-blue-100"}`}>
                                    {snap.isDraggingOver && (
                                        <div className="absolute inset-x-4 top-4 bottom-4 pointer-events-none rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/20 z-10" />
                                    )}
                                    {campos.filter(c => c.seccion === sec.titulo && c.paso === sec.paso).map((campo: CampoDinamicoItem, idx: number) => (
                                        <CampoCard key={campo.id} campo={campo} index={idx} previewMode={previewMode} onEdit={abrirModal} onEliminar={(id: string) => dispatch({ type: "SET_ELIM_CONFIRM", payload: id })} />
                                    ))}
                                    {prov.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>
                ))}
                {camposSinSeccion.length > 0 && (
                    <div className="space-y-4">
                        <div className="border-l-4 border-gray-500 pl-4 py-1"><span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Campos sin sección específica</span></div>
                        <Droppable droppableId={`sin-seccion-${pConfig.paso}`} direction="vertical">
                            {(prov, snap) => (
                                <div ref={prov.innerRef} {...prov.droppableProps} className={`relative grid grid-cols-12 gap-4 min-h-25 p-4 rounded-2xl border-2 border-dashed transition-all duration-200 ${snap.isDraggingOver ? "border-emerald-300 bg-emerald-50/30 overflow-visible" : "border-gray-500 bg-gray-50/20 hover:border-emerald-100"}`}>
                                    {snap.isDraggingOver && (
                                        <div className="absolute inset-x-4 top-4 bottom-4 pointer-events-none rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50/20 z-10" />
                                    )}
                                    {camposSinSeccion.map((campo: CampoDinamicoItem, idx: number) => (
                                        <CampoCard key={campo.id} campo={campo} index={idx} previewMode={previewMode} onEdit={abrirModal} onEliminar={(id: string) => dispatch({ type: "SET_ELIM_CONFIRM", payload: id })} />
                                    ))}
                                    {prov.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>
                )}
            </div>
        </div>
    );
}

function CampoCard({ campo, index, onEdit, onEliminar, previewMode }: {
    campo: CampoDinamicoItem;
    index: number;
    onEdit: (campo: CampoDinamicoItem) => void;
    onEliminar: (id: string) => void;
    previewMode: boolean;
}) {
    const getIcon = () => {
        const size = 16; const cls = "text-[#18668F]";
        switch(campo.tipo) {
            case "email": return <Mail size={size} className={cls} />;
            case "tel": return <Phone size={size} className={cls} />;
            case "date": return <Calendar size={size} className={cls} />;
            case "number": return <Hash size={size} className={cls} />;
            case "select": return <List size={size} className={cls} />;
            case "checkbox": return <CheckSquare size={size} className={cls} />;
            case "file": return <FileUp size={size} className={cls} />;
            case "textarea": return <AlignLeft size={size} className={cls} />;
            case "ubicacion": return <MapPin size={size} className={cls} />;
            case "salario": return <Banknote size={size} className={cls} />;
            default: return <Type size={size} className={cls} />;
        }
    };

    const colSpan = campo.ancho || 12;
    return (
        <Draggable draggableId={String(campo.id)} index={index} isDragDisabled={previewMode}>
            {(prov, snap) => (
                <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    className="relative group"
                    style={{
                        ...prov.draggableProps.style,
                        gridColumn: `span ${colSpan}`,
                        zIndex: snap.isDragging ? 9999 : undefined,
                    }}
                >
                    <div className={`p-4 rounded-xl border-2 bg-panel-bg transition-all ${snap.isDragging ? "shadow-2xl border-[#18668F] scale-[1.02] ring-2 ring-[#18668F]/20" : "border-gray-500 hover:border-[#18668F]/20 hover:shadow-md"}`}>
                        <div className="flex items-center gap-2 mb-3">
                            <div className="p-1.5 bg-blue-50 rounded shrink-0">{getIcon()}</div>
                            <span id={`campo-width-ref-${campo.id}`} className="text-[13px] font-extrabold text-[#18668F] truncate uppercase tracking-tight">{campo.etiqueta}</span>
                            {campo.obligatorio && <span className="text-red-500 text-xs animate-pulse font-black">*</span>}
                        </div>
                        <div className={`relative w-full rounded-xl px-4 flex items-center text-sm bg-gray-50 border-2 border-gray-500 ${campo.tipo === "textarea" ? "h-20 pt-2 items-start" : "h-11"}`}>
                            <span className="text-gray-400 truncate italic">{campo.placeholder || "Sin placeholder..."}</span>
                            {!previewMode && (
                                <button
                                    type="button"
                                    className="absolute inset-0 w-full h-full cursor-pointer bg-transparent border-none appearance-none"
                                    onClick={() => onEdit(campo)}
                                    aria-label={`Editar campo ${campo.etiqueta}`}
                                />
                            )}
                        </div>
                        {!previewMode && (
                            <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-all flex gap-1 z-20 scale-90 group-hover:scale-100">
                                <div {...prov.dragHandleProps} className="p-2 bg-gray-900 text-white rounded-lg shadow-lg cursor-grab active:cursor-grabbing hover:bg-gray-700 transition-colors"><GripVertical size={16} /></div>
                                <button type="button" onClick={() => onEdit(campo)} className="p-1.5 bg-[#18668F] text-white rounded-lg shadow-lg hover:bg-blue-800 transition-colors"><Edit2 size={14} /></button>
                                <button type="button" onClick={() => onEliminar(campo.id)} className="p-1.5 bg-red-600 text-white rounded-lg shadow-lg hover:bg-red-700 transition-colors"><Trash2 size={14} /></button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Draggable>
    );
}

