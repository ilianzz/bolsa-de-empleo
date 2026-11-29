"use client";

import React, { useEffect, useReducer, useCallback, useMemo, useState, useRef } from "react";
import EmpresaLayout from "@/components/empresa/EmpresaLayout";
import { empresaApi, PostulacionEmpresa } from "@/lib/empresaApi";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Settings, Users, X, CheckCircle, Loader2, StopCircle, Briefcase, XCircle } from "lucide-react";
import Link from "next/link";
import { sileo } from "sileo";
import { extractErrorMessage } from "@/lib/api";
import { TableVirtuoso } from "react-virtuoso";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";

// Componentes extraídos
import { PostulanteRowCells } from "./components/PostulanteRow";
import { PdfViewerModal } from "@/components/shared/PdfViewerModal";

interface State {
    postulantes: PostulacionEmpresa[];
    loading: boolean;
    hiring: string | null;
    contratoData: { cargo: string; fechaInicio: string; fechaFin?: string };
    selectedIds: string[];
}

type Action = 
    | { type: 'FETCH_START' }
    | { type: 'FETCH_SUCCESS'; payload: PostulacionEmpresa[] }
    | { type: 'INICIAR_CONTRATACION'; id: string }
    | { type: 'CANCELAR_CONTRATACION' }
    | { type: 'SET_CONTRATO_DATA'; payload: Partial<State['contratoData']> }
    | { type: 'TOGGLE_SELECCION'; id: string }
    | { type: 'TOGGLE_ALL'; ids: string[] }
    | { type: 'CLEAR_SELECCION' };

const initialState: State = {
    postulantes: [],
    loading: true,
    hiring: null,
    contratoData: { cargo: "", fechaInicio: "", fechaFin: "" },
    selectedIds: [],
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case 'FETCH_START':
            return { ...state, loading: true };
        case 'FETCH_SUCCESS':
            return { ...state, loading: false, postulantes: action.payload };
        case 'INICIAR_CONTRATACION':
            return { 
                ...state, 
                hiring: action.id, 
                contratoData: { 
                    cargo: "Cargo por defecto", 
                    fechaInicio: new Date().toISOString().split('T')[0] 
                } 
            };
        case 'CANCELAR_CONTRATACION':
            return { ...state, hiring: null };
        case 'SET_CONTRATO_DATA':
            return { ...state, contratoData: { ...state.contratoData, ...action.payload } };
        case 'TOGGLE_SELECCION':
            return { 
                ...state, 
                selectedIds: state.selectedIds.includes(action.id) 
                    ? state.selectedIds.filter(id => id !== action.id) 
                    : [...state.selectedIds, action.id] 
            };
        case 'TOGGLE_ALL':
            return {
                ...state,
                selectedIds: state.selectedIds.length === action.ids.length ? [] : action.ids
            };
        case 'CLEAR_SELECCION':
            return { ...state, selectedIds: [] };
        default:
            return state;
    }
}

export default function PostulantesPage() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;
    
    const [state, dispatch] = useReducer(reducer, initialState);
    const { postulantes, loading, hiring, contratoData, selectedIds } = state;

    const [hvModal, setHvModal] = useState<{ open: boolean; url: string | null; nombre: string }>(
        { open: false, url: null, nombre: "" }
    );

    const [bulkText, setBulkText] = useState<string>("Gracias por postularte. En este momento no continuaremos con tu proceso.");
    const [acceptanceText, setAcceptanceText] = useState<string>("¡Felicidades! Has sido considerado para continuar con el proceso de selección. Te contactaremos pronto.");
    const [configOpen, setConfigOpen] = useState(false);
    const [configTab, setConfigTab] = useState<"aceptacion" | "rechazo">("aceptacion");
    const [soloFijados, setSoloFijados] = useState(false);
    const [pinnedIds, setPinnedIds] = useState<Record<string, true>>({});
    const [seleccionFinalizada, setSeleccionFinalizada] = useState(false);
    const [seleccionCerrada, setSeleccionCerrada] = useState(false);
    const [vacantes, setVacantes] = useState<number>(1);
    const [bulkAdvanceModal, setBulkAdvanceModal] = useState<{ isOpen: boolean; selectedCount: number; rejectCount: number }>({ isOpen: false, selectedCount: 0, rejectCount: 0 });
    const [procesandoLote, setProcesandoLote] = useState(false);
    const [rechazarModal, setRechazarModal] = useState<{ isOpen: boolean; postulacionId: string | null; motivo: string }>({ isOpen: false, postulacionId: null, motivo: "" });
    const [rechazando, setRechazando] = useState(false);
    const [contratarModal, setContratarModal] = useState<{ isOpen: boolean }>({ isOpen: false });
    const [procesandoContratacion, setProcesandoContratacion] = useState(false);
    const [pararSeleccionAlert, setPararSeleccionAlert] = useState(false);
    const [backfillRunning, setBackfillRunning] = useState(false);
    const [contratarDirecto, setContratarDirecto] = useState<{ isOpen: boolean; postulante: PostulacionEmpresa | null }>({ isOpen: false, postulante: null });
    const [contratarFechaFin, setContratarFechaFin] = useState<string>("");
    const [contratarIndefinido, setContratarIndefinido] = useState(false);
    const [configPos, setConfigPos] = useState({ top: 0, left: 0 });
    const configBtnRef = useRef<HTMLButtonElement>(null);

    const handleConfigToggle = useCallback(() => {
        if (!configOpen && configBtnRef.current) {
            const rect = configBtnRef.current.getBoundingClientRect();
            setConfigPos({ top: rect.bottom + 4, left: rect.left });
        }
        setConfigOpen(o => !o);
    }, [configOpen]);

    const pinnedStorageKey = useMemo(() => `empresa:convocatoria:${id}:pinned`, [id]);

    useEffect(() => {
        if (!id) return;
        try {
            const raw = localStorage.getItem(pinnedStorageKey);
            if (!raw) {
                setPinnedIds({});
                return;
            }
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
                const next: Record<string, true> = {};
                for (const value of Array.isArray(parsed) ? parsed : Object.keys(parsed)) {
                    if (typeof value === "string") next[value] = true;
                }
                setPinnedIds(next);
            } else {
                setPinnedIds({});
            }
        } catch {
            setPinnedIds({});
        }
    }, [id, pinnedStorageKey]);

    const togglePinned = useCallback(
        (postulacionId: string) => {
            setPinnedIds((prev) => {
                const next = { ...prev };
                if (next[postulacionId]) {
                    delete next[postulacionId];
                } else {
                    next[postulacionId] = true;
                }
                try {
                    localStorage.setItem(pinnedStorageKey, JSON.stringify(Object.keys(next)));
                } catch {
                    // Ignorar fallos de storage
                }
                return next;
            });
        },
        [pinnedStorageKey]
    );

    const fetchConvocatoriaDetalle = useCallback(async () => {
        if (!id) return;
        try {
            const conv = await empresaApi.getConvocatoriaDetalle(id);
            setSeleccionFinalizada(!!(conv as any).seleccion_finalizada);
            setSeleccionCerrada(prev => typeof (conv as any).seleccion_cerrada !== 'undefined' ? !!(conv as any).seleccion_cerrada : prev);
            if ((conv as any).vacantes) setVacantes((conv as any).vacantes);
        } catch {
            // ignore
        }
    }, [id]);

    const fetchPostulantes = useCallback(async () => {
        if (!id) return;
        dispatch({ type: 'FETCH_START' });
        try {
            const res = await empresaApi.getPostulaciones(id);
            dispatch({ type: 'FETCH_SUCCESS', payload: res.items });
            await fetchConvocatoriaDetalle();
        } catch (error: unknown) {
            console.error("Error cargando postulantes", error);
            sileo.error({ description: "Error al cargar la lista de postulantes. Por favor, reintenta." });
        }
    }, [id, fetchConvocatoriaDetalle]);

    useEffect(() => {
        fetchPostulantes();
    }, [fetchPostulantes]);

    const handleRechazar = (postulacionId: string) => {
        setRechazarModal({ isOpen: true, postulacionId, motivo: "" });
    };

    const confirmRechazar = async () => {
        if (!rechazarModal.postulacionId || !rechazarModal.motivo.trim()) return;
        setRechazando(true);
        try {
            await empresaApi.gestionarPostulacion(rechazarModal.postulacionId, "RECHAZADO", { motivo_rechazo: rechazarModal.motivo });
            sileo.success({ description: "Postulante rechazado" });
            fetchPostulantes();
            setRechazarModal({ isOpen: false, postulacionId: null, motivo: "" });
        } catch (error) {
            console.error("Error rechazando", error);
            sileo.error({ description: "Error al rechazar" });
        } finally {
            setRechazando(false);
        }
    };

    const confirmarContrato = async (postulante: PostulacionEmpresa) => {
        try {
            await empresaApi.crearContrato(postulante.id, contratoData.cargo, contratoData.fechaInicio, contratoData.fechaFin);
            sileo.success({ description: "Oferta de contrato enviada exitosamente" });
            dispatch({ type: 'CANCELAR_CONTRATACION' });
            fetchPostulantes();
        } catch (error) {
            console.error("Error contratando", error);
            sileo.error({ description: "Error al crear contrato. Verifica los datos." });
        }
    };

    const handleBulkAdvance = () => {
        if (selectedIds.length === 0) {
            sileo.warning({ description: "Debes seleccionar al menos un postulante." });
            return;
        }

        const postulantesNoSeleccionados = postulantes.filter(p => !selectedIds.includes(p.id));
        const rejectIds = postulantesNoSeleccionados.map(p => p.id);

        setBulkAdvanceModal({ isOpen: true, selectedCount: selectedIds.length, rejectCount: rejectIds.length });
    };

    const confirmBulkAdvance = async () => {
        setProcesandoLote(true);
        const postulantesNoSeleccionados = postulantes.filter(p => !selectedIds.includes(p.id));
        const rejectIds = postulantesNoSeleccionados.map(p => p.id);
        try {
            await empresaApi.bulkActionPostulaciones(selectedIds, rejectIds);
            sileo.success({ description: "Acción en lote completada. Se notificará a los egresados." });
            fetchPostulantes();
            dispatch({ type: 'CLEAR_SELECCION' });
            setBulkAdvanceModal({ isOpen: false, selectedCount: 0, rejectCount: 0 });
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al procesar la acción en lote." });
        } finally {
            setProcesandoLote(false);
        }
    };

    const handleBulkReject = async () => {
        if (selectedIds.length === 0) return;
        const msg = bulkText.trim();
        if (!msg) {
            sileo.error({ description: "Configura un mensaje de rechazo en ⚙ Config." });
            return;
        }
        const results = await Promise.allSettled(
            selectedIds.map((postId) => empresaApi.gestionarPostulacion(postId, "RECHAZADO", { motivo_rechazo: msg }))
        );
        const ok = results.filter((r) => r.status === "fulfilled").length;
        const fail = results.length - ok;
        if (fail === 0) {
            sileo.success({ description: `Se rechazaron ${ok} postulante(s).` });
        } else {
            sileo.error({ description: `Rechazados: ${ok}. Fallidos: ${fail}.` });
        }
        dispatch({ type: 'CLEAR_SELECCION' });
        fetchPostulantes();
    };

    const handlePararSeleccion = async () => {
        if (!id) return;
        const considerados = postulantes.filter(
            p => String(p.estado).toUpperCase() === "CONSIDERADO"
        );
        if (considerados.length === 0) {
            setPararSeleccionAlert(true);
            return;
        }
        try {
            await empresaApi.pararSeleccion(id);
            setSeleccionCerrada(true);
            dispatch({ type: 'CLEAR_SELECCION' });
            sileo.success({ description: "La convocatoria ha finalizado su proceso de selección. Ahora pasará a fase de contratación." });
            // Refrescar solo postulaciones sin fetchConvocatoriaDetalle
            // para evitar que el detalle (sin seleccion_cerrada en backend antiguo) sobrescriba el estado local
            dispatch({ type: 'FETCH_START' });
            const postRes = await empresaApi.getPostulaciones(id);
            dispatch({ type: 'FETCH_SUCCESS', payload: postRes.items });
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al detener la selección. Intenta de nuevo." });
        }
    };

    const handleBackfillMatchmaking = async () => {
        if (!id) return;
        setBackfillRunning(true);
        try {
            const res = await empresaApi.backfillMatchmaking(id);
            sileo.success({ description: res.message });
            setTimeout(() => fetchPostulantes(), 3000);
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al recalcular scores." });
        } finally {
            setBackfillRunning(false);
        }
    };

    const handleContratarDirecto = (postulante: PostulacionEmpresa) => {
        const contratadosCount = postulantes.filter(p => String(p.estado).toUpperCase() === "CONTRATO_ACEPTADO").length;
        const pendientesCount = postulantes.filter(p => String(p.estado).toUpperCase() === "CONTRATO_PENDIENTE").length;
        if (contratadosCount + pendientesCount >= vacantes) {
            sileo.error({ description: `No hay vacantes disponibles. La convocatoria tiene ${vacantes} vacante(s).` });
            return;
        }
        setContratarFechaFin("");
        setContratarIndefinido(false);
        setContratarDirecto({ isOpen: true, postulante });
    };

    const confirmContratarDirecto = async () => {
        if (!contratarDirecto.postulante) return;
        setProcesandoContratacion(true);
        try {
            await empresaApi.crearContrato(
                contratarDirecto.postulante.id,
                "Cargo por definir",
                new Date().toISOString().split('T')[0],
                contratarIndefinido ? undefined : (contratarFechaFin || undefined),
            );
            sileo.success({ description: `Oferta de contrato enviada a ${contratarDirecto.postulante.egresado_nombre}.` });
            setContratarDirecto({ isOpen: false, postulante: null });
            fetchPostulantes();
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al procesar la contratación." });
        } finally {
            setProcesandoContratacion(false);
        }
    };

    const handleOpenContratarModal = () => {
        if (selectedIds.length === 0) {
            sileo.warning({ description: "Debes seleccionar al menos un postulante." });
            return;
        }
        const idsConsiderados = postulantes
            .filter(p => String(p.estado).toUpperCase() === "CONSIDERADO" && selectedIds.includes(p.id))
            .map(p => p.id);
        if (idsConsiderados.length === 0) {
            sileo.warning({ description: "Solo puedes contratar postulantes en estado 'Considerado'." });
            return;
        }
        const contratadosCount = postulantes.filter(p => String(p.estado).toUpperCase() === "CONTRATO_ACEPTADO").length;
        const pendientesCount = postulantes.filter(p => String(p.estado).toUpperCase() === "CONTRATO_PENDIENTE").length;
        const espaciosDisponibles = vacantes - contratadosCount - pendientesCount;
        if (idsConsiderados.length > espaciosDisponibles) {
            sileo.error({ description: `Solo puedes contratar ${espaciosDisponibles} postulante(s) más. La convocatoria tiene ${vacantes} vacante(s).` });
            return;
        }
        setContratarFechaFin("");
        setContratarIndefinido(false);
        setContratarModal({ isOpen: true });
    };

    const confirmContratacion = async () => {
        setProcesandoContratacion(true);
        const idsConsiderados = postulantes
            .filter(p => String(p.estado).toUpperCase() === "CONSIDERADO" && selectedIds.includes(p.id))
            .map(p => p.id);
        try {
            const res = await empresaApi.contratarPostulantesBulk(
                idsConsiderados,
                new Date().toISOString().split('T')[0],
                contratarIndefinido ? undefined : (contratarFechaFin || undefined),
            );
            sileo.success({ description: res.message || `${idsConsiderados.length} oferta(s) de contrato creada(s) exitosamente.` });
            dispatch({ type: 'CLEAR_SELECCION' });
            setContratarModal({ isOpen: false });
            fetchPostulantes();
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al procesar la contratación." });
        } finally {
            setProcesandoContratacion(false);
        }
    };

    const visiblePostulantes = useMemo(() => {
        const filtered = soloFijados ? postulantes.filter((p) => !!pinnedIds[p.id]) : postulantes;
        // Mantener orden existente, pero fijados primero
        const pinned: PostulacionEmpresa[] = [];
        const rest: PostulacionEmpresa[] = [];
        for (const p of filtered) {
            if (pinnedIds[p.id]) pinned.push(p);
            else rest.push(p);
        }
        return [...pinned, ...rest];
    }, [postulantes, pinnedIds, soloFijados]);

    const visibleIds = useMemo(
        () => visiblePostulantes.map((p, idx) => p.id || (p as any)._id || String(idx)),
        [visiblePostulantes]
    );

    const contratadosCount = useMemo(
        () => postulantes.filter(p => String(p.estado).toUpperCase() === "CONTRATO_ACEPTADO").length,
        [postulantes]
    );
    const pendientesCount = useMemo(
        () => postulantes.filter(p => String(p.estado).toUpperCase() === "CONTRATO_PENDIENTE").length,
        [postulantes]
    );
    const consideradosCount = useMemo(
        () => postulantes.filter(p => String(p.estado).toUpperCase() === "CONSIDERADO").length,
        [postulantes]
    );
    const espaciosDisponibles = vacantes - contratadosCount - pendientesCount;

    const openHvModal = useCallback((payload: { url: string; nombre: string }) => {
        setHvModal({ open: true, url: payload.url, nombre: payload.nombre });
    }, []);
    const closeHvModal = useCallback(() => {
        setHvModal({ open: false, url: null, nombre: "" });
    }, []);

    const [pararSeleccionConfirmOpen, setPararSeleccionConfirmOpen] = useState(false);
    const [cancelarConvocatoriaModal, setCancelarConvocatoriaModal] = useState<{ isOpen: boolean; justificacion: string }>({ isOpen: false, justificacion: "" });
    const [cancelandoConvocatoria, setCancelandoConvocatoria] = useState(false);
    const [cerrarConvocatoriaModalOpen, setCerrarConvocatoriaModalOpen] = useState(false);
    const [cerrandoConvocatoria, setCerrandoConvocatoria] = useState(false);

    const handleCancelarConvocatoria = async () => {
        if (!id || !cancelarConvocatoriaModal.justificacion.trim()) return;
        setCancelandoConvocatoria(true);
        try {
            await empresaApi.cancelarConvocatoria(id, cancelarConvocatoriaModal.justificacion);
            sileo.success({ description: "Convocatoria cancelada exitosamente. Se notificó a los postulantes." });
            router.push("/dashboard/empresa/convocatorias");
        } catch (error) {
            sileo.error({ description: "Error al cancelar la convocatoria." });
        } finally {
            setCancelandoConvocatoria(false);
        }
    };

    const handleCerrarConvocatoria = async () => {
        if (!id) return;
        setCerrandoConvocatoria(true);
        try {
            await empresaApi.cerrarConvocatoria(id);
            sileo.success({ description: "Convocatoria cerrada exitosamente." });
            setCerrarConvocatoriaModalOpen(false);
            router.push("/dashboard/empresa/convocatorias");
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al cerrar la convocatoria." });
        } finally {
            setCerrandoConvocatoria(false);
        }
    };

    const handleContratarDirectoSinSeleccion = async () => {
        // Avanza a CONSIDERADO y luego crea contratos
        if (selectedIds.length === 0) {
            sileo.warning({ description: "Debes seleccionar al menos un postulante." });
            return;
        }
        setProcesandoContratacion(true);
        try {
            await empresaApi.bulkActionPostulaciones(selectedIds, []);
            const res = await empresaApi.crearContratosBulk(
                selectedIds,
                contratarIndefinido ? undefined : (contratarFechaFin || undefined),
            );
            sileo.success({ description: res.message || `${selectedIds.length} oferta(s) de contrato creada(s).` });
            dispatch({ type: 'CLEAR_SELECCION' });
            fetchPostulantes();
        } catch (error) {
            sileo.error({ description: extractErrorMessage(error) || "Error al procesar la contratación." });
        } finally {
            setProcesandoContratacion(false);
        }
    };

    return (
        <EmpresaLayout>
            <div className="flex items-center justify-between mb-4">
                <Link href="/dashboard/empresa/convocatorias" className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm">
                    <ArrowLeft size={18} /> Volver a convocatorias
                </Link>
                {!seleccionFinalizada && (
                    <button
                        type="button"
                        onClick={() => setCancelarConvocatoriaModal({ isOpen: true, justificacion: "" })}
                        className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg transition border border-red-200"
                    >
                        <XCircle size={14} />
                        Cancelar convocatoria
                    </button>
                )}
            </div>

            {seleccionFinalizada && (
                <div className="mb-4 flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-primary-green bg-[var(--success-bg)] text-sm text-foreground">
                    <CheckCircle size={18} className="text-primary-green shrink-0" />
                    <span>La convocatoria ha finalizado su proceso de selección. Solo los considerados permanecen activos; ahora puedes gestionar sus contratos desde la sección de contratos.</span>
                </div>
            )}
            {seleccionCerrada && !seleccionFinalizada && (
                <div className="mb-4 flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-amber-400 bg-amber-50 text-sm text-foreground">
                    <CheckCircle size={18} className="text-amber-600 shrink-0" />
                    <span>La convocatoria ha finalizado su proceso de selección. Ahora pasará a fase de contratación. Selecciona uno o más postulantes y usa el botón "Contratar" para crear ofertas de contrato.</span>
                </div>
            )}

            {postulantes.length === 0 ? (
                <div className="bg-panel-bg p-12 rounded-xl text-center border border-gray-500">
                    <Users className="mx-auto text-gray-300 mb-4" size={48} />
                    <p className="text-gray-500">Aún no hay postulantes para esta convocatoria.</p>
                </div>
            ) : (
                <div className="overflow-x-auto bg-panel-bg rounded-xl shadow-sm border border-gray-500">
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-panel-bg rounded-t-xl">
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-500">
                                {selectedIds.length} seleccionado{selectedIds.length !== 1 && 's'}
                            </span>
                            <span className="text-xs text-gray-400 border-l border-gray-300 pl-3">
                                {contratadosCount}/{vacantes} contratos aceptados
                            </span>
                            {pendientesCount > 0 && (
                                <span className="text-xs text-amber-500">
                                    {pendientesCount} ofertas pendientes
                                </span>
                            )}
                            {consideradosCount > 0 && (
                                <span className="text-xs text-blue-500">
                                    {consideradosCount} en proceso
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={handleBackfillMatchmaking}
                                disabled={backfillRunning}
                                className="text-xs text-gray-400 hover:text-blue-600 underline decoration-dotted transition disabled:opacity-50"
                                title="Recalcular scores de compatibilidad IA para postulantes sin score"
                            >
                                {backfillRunning ? "Recalculando..." : "Calificar IA"}
                            </button>
                            <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                                <input
                                    type="checkbox"
                                    checked={soloFijados}
                                    onChange={(e) => setSoloFijados(e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                />
                                Solo fijados
                            </label>
                            <div className="inline-flex">
                                <button
                                    ref={configBtnRef}
                                    type="button"
                                    onClick={handleConfigToggle}
                                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition"
                                    title="Configurar mensajes"
                                >
                                    <Settings size={16} />
                                </button>
                                {configOpen && (
                                    <div
                                        style={{ position: 'fixed', top: configPos.top, left: configPos.left, zIndex: 9999 }}
                                        className="w-96 max-w-[calc(100vw-1rem)] bg-panel-bg rounded-xl shadow-xl border border-gray-500 p-4"
                                    >
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-sm font-bold text-gray-900">Mensajes personalizados</h4>
                                            <button type="button" onClick={() => setConfigOpen(false)} className="text-gray-400 hover:text-gray-600">      
                                                <X size={16} />
                                            </button>
                                        </div>
                                        <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
                                            <button
                                                type="button"
                                                onClick={() => setConfigTab("aceptacion")}
                                                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                                                    configTab === "aceptacion" ? "bg-white text-emerald-700 shadow-sm" : "text-gray-500"
                                                }`}
                                            >
                                                Aceptación
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setConfigTab("rechazo")}
                                                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                                                    configTab === "rechazo" ? "bg-white text-red-700 shadow-sm" : "text-gray-500"
                                                }`}
                                            >
                                                Rechazo
                                            </button>
                                        </div>
                                        {configTab === "aceptacion" ? (
                                            <textarea
                                                value={acceptanceText}
                                                onChange={(e) => setAcceptanceText(e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none"
                                                rows={4}
                                                placeholder="Mensaje para quienes continuarán el proceso..."
                                            />
                                        ) : (
                                            <textarea
                                                value={bulkText}
                                                onChange={(e) => setBulkText(e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none"
                                                rows={4}
                                                placeholder="Mensaje de rechazo..."
                                            />
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {(seleccionCerrada || consideradosCount > 0 || selectedIds.length > 0) ? (
                            <div className="flex items-center gap-2">
                                {!seleccionCerrada ? (
                                    <button
                                        type="button"
                                        onClick={() => setPararSeleccionConfirmOpen(true)}
                                        disabled={consideradosCount === 0}
                                        className="bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-600 transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                        title={consideradosCount === 0 ? "Debe haber al menos 1 postulante en estado 'Considerado'" : "Finalizar selección e iniciar etapa de contratación"}
                                    >
                                        <StopCircle size={16} />
                                        Parar selección
                                    </button>
                                ) : (
                                    <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-500 border border-gray-500">
                                        <StopCircle size={14} className="inline mr-1" />
                                        Selección cerrada
                                    </span>
                                )}
                                {!seleccionCerrada ? (
                                    <button
                                        type="button"
                                        onClick={handleBulkAdvance}
                                        disabled={procesandoLote}
                                        className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {procesandoLote ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                                        Continuar proceso...
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleOpenContratarModal}
                                        disabled={selectedIds.length === 0 || espaciosDisponibles <= 0}
                                        className="px-4 py-2 bg-brand-dark text-white rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-[#004d3a] transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Briefcase size={16} />
                                        Contratar ({espaciosDisponibles} disp.)
                                    </button>
                                )}
                                {seleccionCerrada && contratadosCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setCerrarConvocatoriaModalOpen(true)}
                                        className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-amber-600 hover:bg-amber-50 rounded-lg transition border border-amber-200"
                                    >
                                        <CheckCircle size={14} />
                                        Cerrar convocatoria
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => dispatch({ type: 'CLEAR_SELECCION' })}
                                    className="px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                                >
                                    Limpiar
                                </button>
                            </div>
                        ) : null}
                    </div>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-500 overflow-x-auto">
                        <TableVirtuoso
                            useWindowScroll
                            data={visiblePostulantes}
                            computeItemKey={(index, p) => p.id || (p as any)._id || String(index)}
                            fixedHeaderContent={() => (
                                <tr className="border-b border-gray-500 bg-surface-strong">
                                    <th className="px-3 py-3 text-left w-12">
                                        <input
                                            type="checkbox"
                                            className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                            checked={selectedIds.length === visibleIds.length && visibleIds.length > 0}
                                            onChange={() => dispatch({ type: "TOGGLE_ALL", ids: visibleIds })}
                                        />
                                    </th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Candidato</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">IA Match</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Estado</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Fecha</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Documentos</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Contacto</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Acciones</th>
                                </tr>
                            )}
                            itemContent={(idx, p) => {
                                const postId = p.id || (p as any)._id || String(idx);
                                const inhabilitado = (seleccionFinalizada || seleccionCerrada) && String(p.estado).toUpperCase() !== "CONSIDERADO";
                                return (
                                    <PostulanteRowCells
                                        post={p}
                                        isInhabilitado={inhabilitado}
                                        isHiring={hiring === p.id}
                                        onIniciarContratacion={() => dispatch({ type: "INICIAR_CONTRATACION", id: postId })}
                                        onRechazar={() => handleRechazar(postId)}
                                        onContratarDirecto={() => handleContratarDirecto(p)}
                                        contratoData={contratoData}
                                        onContratoChange={(updates) => dispatch({ type: "SET_CONTRATO_DATA", payload: updates })}
                                        onConfirmarContrato={() => confirmarContrato(p)}
                                        onCancelarContratacion={() => dispatch({ type: "CANCELAR_CONTRATACION" })}
                                        isSelected={selectedIds.includes(postId)}
                                        onSelect={() => dispatch({ type: "TOGGLE_SELECCION", id: postId })}
                                        isPinned={!!pinnedIds[postId]}
                                        onTogglePinned={() => togglePinned(postId)}
                                        onRefresh={fetchPostulantes}
                                        onOpenHv={(payload) => setHvModal({ open: true, url: payload.url, nombre: payload.nombre })}
                                        seleccionCerrada={seleccionCerrada}
                                    />
                                );
                            }}
                            components={{
                                Table: (props: any) => <table {...props} className="w-full text-[11px] border-separate border-spacing-0" />,
                                TableBody: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
                                    <tbody {...props} ref={ref} className="divide-y divide-gray-100" />
                                )),
                                TableRow: ({ item, ...props }: any) => {
                                    const rowIndex = props["data-item-index"] ?? props["data-index"];
                                    const postId = item.id || (item as any)._id || String(rowIndex);
                                    const esSeleccionado = String(item.estado).toUpperCase() === "CONSIDERADO";
                                    const isInhabilitado = (seleccionFinalizada || seleccionCerrada) && !esSeleccionado;
                                    const isSelected = selectedIds.includes(postId);

                                    return (
                                        <tr
                                            {...props}
                                            className={`group transition-all duration-200 ${
                                                isInhabilitado
                                                    ? "opacity-55 bg-surface-muted/50"
                                                    : isSelected
                                                        ? "bg-[var(--nav-active-bg)] hover:bg-[var(--nav-hover-bg)]"
                                                        : esSeleccionado
                                                            ? "bg-[var(--success-bg)]"
                                                            : "hover:bg-[var(--nav-hover-bg)]"
                                            }`}
                                        />
                                    );
                                },
                            }}
                        />
                    </div>
                </div>
            )}

            <PdfViewerModal
                isOpen={hvModal.open}
                title={hvModal.nombre ? `CV_${hvModal.nombre.replace(/\s+/g, "_")}.pdf` : "CV"}
                url={hvModal.url}
                nombreUsuario={hvModal.nombre || undefined}
                onClose={closeHvModal}
            />

            {/* Modal de confirmación de acción en lote */}
            <ConfirmActionModal
                isOpen={bulkAdvanceModal.isOpen}
                onClose={() => setBulkAdvanceModal({ isOpen: false, selectedCount: 0, rejectCount: 0 })}
                onConfirm={confirmBulkAdvance}
                title="Confirmar Acción en Lote"
                description={`Se continuará el proceso para ${bulkAdvanceModal.selectedCount} postulante(s) y se rechazará a ${bulkAdvanceModal.rejectCount} postulante(s). ¿Deseas continuar?`}
                confirmText="Confirmar y Notificar"
                variant="info"
                isLoading={procesandoLote}
            />

            {/* Modal de rechazo con motivo */}
            {rechazarModal.isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6">
                            <div className="flex items-start justify-between">
                                <div className="size-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                                    <X size={24} />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setRechazarModal({ isOpen: false, postulacionId: null, motivo: "" })}
                                    disabled={rechazando}
                                    className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mt-4">Motivo del rechazo</h3>
                            <p className="text-sm text-gray-500 mt-2">
                                Ingresa el motivo por el cual rechazas a este postulante.
                            </p>
                            <div className="mt-4">
                                <label htmlFor="motivo-rechazo" className="block text-xs font-bold text-gray-700 mb-1.5">
                                    Motivo <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    id="motivo-rechazo"
                                    value={rechazarModal.motivo}
                                    onChange={(e) => setRechazarModal(prev => ({ ...prev, motivo: e.target.value }))}
                                    className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none transition-all"
                                    rows={3}
                                    placeholder="Escribe el motivo del rechazo..."
                                />
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => setRechazarModal({ isOpen: false, postulacionId: null, motivo: "" })}
                                disabled={rechazando}
                                className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={confirmRechazar}
                                disabled={rechazando || !rechazarModal.motivo.trim()}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-lg disabled:opacity-50"
                            >
                                {rechazando ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Procesando...
                                    </>
                                ) : (
                                    "Rechazar"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de contratación (bulk) con fecha de finalización */}
            {contratarModal.isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6">
                            <div className="flex items-start justify-between">
                                <div className="size-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                                    <Briefcase size={24} />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setContratarModal({ isOpen: false })}
                                    disabled={procesandoContratacion}
                                    className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mt-4">Contratar</h3>
                            <p className="text-sm text-gray-500 mt-2">
                                Se enviará oferta de contrato a <strong>{selectedIds.length} postulante(s)</strong>. Vacantes disponibles: {espaciosDisponibles} de {vacantes}.
                            </p>
                            <div className="mt-5 space-y-4">
                                <div>
                                    <label htmlFor="fecha-fin-bulk" className="block text-xs font-bold text-gray-700 mb-1.5">
                                        Fecha estimada de finalización / terminación del contrato
                                    </label>
                                    <input
                                        id="fecha-fin-bulk"
                                        type="date"
                                        value={contratarFechaFin}
                                        onChange={(e) => setContratarFechaFin(e.target.value)}
                                        min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                                        disabled={contratarIndefinido}
                                        className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 transition-all disabled:opacity-50 disabled:bg-gray-100"
                                    />
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={contratarIndefinido}
                                        onChange={(e) => setContratarIndefinido(e.target.checked)}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                    />
                                    <span className="text-sm text-gray-700">Contrato a término indefinido (sin fecha de finalización)</span>
                                </label>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => setContratarModal({ isOpen: false })}
                                disabled={procesandoContratacion}
                                className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={confirmContratacion}
                                disabled={procesandoContratacion}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#003B2D] hover:bg-[#004d3a] rounded-xl transition-colors shadow-lg disabled:opacity-50"
                            >
                                {procesandoContratacion ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Procesando...
                                    </>
                                ) : (
                                    "Crear oferta(s) de contrato"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de contratación directa individual con fecha de finalización */}
            {contratarDirecto.isOpen && contratarDirecto.postulante && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6">
                            <div className="flex items-start justify-between">
                                <div className="size-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                                    <Briefcase size={24} />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setContratarDirecto({ isOpen: false, postulante: null })}
                                    disabled={procesandoContratacion}
                                    className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mt-4">Contratar</h3>
                            <div className="mt-3 space-y-2 text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                                <p><strong>Postulante:</strong> {contratarDirecto.postulante.egresado_nombre}</p>
                                <p><strong>Cargo:</strong> {contratarDirecto.postulante.convocatoria?.titulo || "Cargo por definir"}</p>
                                <p><strong>Modalidad:</strong> {typeof contratarDirecto.postulante.convocatoria?.modalidad === 'string' ? contratarDirecto.postulante.convocatoria.modalidad : "Por definir"}</p>
                            </div>
                            <div className="mt-5 space-y-4">
                                <div>
                                    <label htmlFor="fecha-fin-individual" className="block text-xs font-bold text-gray-700 mb-1.5">
                                        Fecha estimada de finalización / terminación del contrato
                                    </label>
                                    <input
                                        id="fecha-fin-individual"
                                        type="date"
                                        value={contratarFechaFin}
                                        onChange={(e) => setContratarFechaFin(e.target.value)}
                                        min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                                        disabled={contratarIndefinido}
                                        className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 transition-all disabled:opacity-50 disabled:bg-gray-100"
                                    />
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={contratarIndefinido}
                                        onChange={(e) => setContratarIndefinido(e.target.checked)}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                    />
                                    <span className="text-sm text-gray-700">Contrato a término indefinido (sin fecha de finalización)</span>
                                </label>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => setContratarDirecto({ isOpen: false, postulante: null })}
                                disabled={procesandoContratacion}
                                className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={confirmContratarDirecto}
                                disabled={procesandoContratacion}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#003B2D] hover:bg-[#004d3a] rounded-xl transition-colors shadow-lg disabled:opacity-50"
                            >
                                {procesandoContratacion ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Procesando...
                                    </>
                                ) : (
                                    "Crear oferta de contrato"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Alerta: parar selección sin considerados */}
            <ConfirmActionModal
                isOpen={pararSeleccionAlert}
                onClose={() => setPararSeleccionAlert(false)}
                onConfirm={() => setPararSeleccionAlert(false)}
                title="Sin postulantes considerados"
                description="Debe haber al menos un postulante en estado 'Considerado' antes de detener la selección. Selecciona los postulantes que deseas avanzar y vuelve a intentar."
                confirmText="Entendido"
                variant="warning"
            />

            {/* Confirmación de Parar Selección */}
            <ConfirmActionModal
                isOpen={pararSeleccionConfirmOpen}
                onClose={() => setPararSeleccionConfirmOpen(false)}
                onConfirm={() => { setPararSeleccionConfirmOpen(false); handlePararSeleccion(); }}
                title="¿Detener selección?"
                description="Esta acción es irreversible. Una vez que cierres la selección, no podrás reanudarla y pasarás a la etapa de contratación. ¿Deseas continuar?"
                confirmText="Sí, detener selección"
                variant="warning"
            />

            {/* Modal Cerrar Convocatoria */}
            <ConfirmActionModal
                isOpen={cerrarConvocatoriaModalOpen}
                onClose={() => setCerrarConvocatoriaModalOpen(false)}
                onConfirm={handleCerrarConvocatoria}
                title="¿Cerrar convocatoria?"
                description="Esta acción cerrará la convocatoria definitivamente, indicando que la empresa está satisfecha con los contratos realizados. No se podrá deshacer. ¿Deseas continuar?"
                confirmText="Sí, cerrar convocatoria"
                variant="info"
                isLoading={cerrandoConvocatoria}
            />

            {/* Modal Cancelar Convocatoria */}
            {cancelarConvocatoriaModal.isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6">
                            <div className="flex items-start justify-between">
                                <div className="size-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                                    <XCircle size={24} />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setCancelarConvocatoriaModal({ isOpen: false, justificacion: "" })}
                                    disabled={cancelandoConvocatoria}
                                    className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mt-4">¿Cancelar convocatoria?</h3>
                            <p className="text-sm text-gray-500 mt-2">
                                Esta acción cancelará la convocatoria y notificará a todos los postulantes. No se puede deshacer.
                            </p>
                            <div className="mt-4">
                                <label htmlFor="justificacion-cancelacion" className="block text-xs font-bold text-gray-700 mb-1.5">
                                    Justificación <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    id="justificacion-cancelacion"
                                    value={cancelarConvocatoriaModal.justificacion}
                                    onChange={(e) => setCancelarConvocatoriaModal(prev => ({ ...prev, justificacion: e.target.value }))}
                                    className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none transition-all"
                                    rows={3}
                                    placeholder="Escribe el motivo de cancelación para los postulantes..."
                                />
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => setCancelarConvocatoriaModal({ isOpen: false, justificacion: "" })}
                                disabled={cancelandoConvocatoria}
                                className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleCancelarConvocatoria}
                                disabled={cancelandoConvocatoria || !cancelarConvocatoriaModal.justificacion.trim()}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-lg disabled:opacity-50"
                            >
                                {cancelandoConvocatoria ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Cancelando...
                                    </>
                                ) : (
                                    "Cancelar convocatoria"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </EmpresaLayout>
    );
}
