"use client";

import { useEffect, useState, useCallback } from "react";
import { egresadoApi, Postulacion } from "@/lib/egresadoApi";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
import { Loader2, Clock, HelpCircle } from "lucide-react";
import { useAuthReady } from "@/lib/useAuthFetch";
import { sileo } from "@/lib/sileo";
import { extractErrorMessage } from "@/lib/api";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";
import PostulacionStats from "./PostulacionStats";
import PostulacionCard from "./PostulacionCard";
import { Virtuoso } from "react-virtuoso";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";
import TimeLimitModal from "@/components/common/TimeLimitModal";
import { ModalShell } from "@/components/ui/modal";

const FILTROS_ESTADOS = [
    { key: "", label: "Todas" },
    { key: "postulado", label: "Postulado" },
    { key: "considerado", label: "Considerado" },
    { key: "contrato_pendiente", label: "Oferta de contrato" },
    { key: "contrato_aceptado", label: "Contrato Aceptado" },
    { key: "contrato_rechazado", label: "Contrato Rechazado" },
    { key: "rechazado", label: "Rechazado" },
    { key: "contratado", label: "Contratado" },
    { key: "no_contratado", label: "No Contratado" },
    { key: "cancelado", label: "Cancelado" },
];

export default function MisPostulacionesPage() {
    const [postulaciones, setPostulaciones] = useState<Postulacion[]>([]);
    const [loading, setLoading] = useState(true);
    const [subiendo, setSubiendo] = useState<string | null>(null);
    const [cancelando, setCancelando] = useState<string | null>(null);
    const [filtroEstado, setFiltroEstado] = useState("");
    const [cancelModal, setCancelModal] = useState<{ isOpen: boolean; id: string | null; titulo: string }>({ isOpen: false, id: null, titulo: "" });
    const [showTimeLimitModal, setShowTimeLimitModal] = useState(false);
    const [showHelpModal, setShowHelpModal] = useState(false);

function calcularHorasRestantes(fechaPostulacion: string): number {
    const tieneTimezone = /[+-]\d{2}:\d{2}$/.test(fechaPostulacion) || fechaPostulacion.endsWith("Z");
    const fecha = tieneTimezone ? fechaPostulacion : fechaPostulacion + "Z";
    const postulacion = new Date(fecha).getTime();
    const ahora = Date.now();
    const diffMs = ahora - postulacion;
    const horasPasadas = diffMs / (1000 * 60 * 60);
    return Math.max(0, 24 - horasPasadas);
}

    const isReady = useAuthReady();
    useEffect(() => {
        if (!isReady) return;
        cargarPostulaciones();
    }, [isReady]);

    const cargarPostulaciones = async () => {
        setLoading(true);
        try {
            const data = await egresadoApi.misPostulaciones();
            setPostulaciones(data.items);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubirDocumento = async (postulacionId: string, file: File, fechaPostulacion?: string) => {
        if (!file) return;

        if (fechaPostulacion) {
            const hrsRestantes = calcularHorasRestantes(fechaPostulacion);
            if (hrsRestantes <= 0) {
                setShowTimeLimitModal(true);
                return;
            }
        }

        setSubiendo(postulacionId);
        try {
            await egresadoApi.subirDocumentoPostulacion(postulacionId, file);
            sileo.success({ description: "CV subido correctamente. El análisis se está procesando." });
            cargarPostulaciones();
        } catch (error) {
            console.error("Error al subir CV:", error);
            const msg = extractErrorMessage(error);
            if (msg?.toLowerCase().includes("24h")) {
                setShowTimeLimitModal(true);
            } else {
                sileo.error({ description: msg || "Error al subir documento. Verifica que sea un PDF válido." });
            }
        } finally {
            setSubiendo(null);
        }
    };

    const handleCancelarPostulacion = (postulacionId: string, titulo: string) => {
        setCancelModal({ isOpen: true, id: postulacionId, titulo });
    };

    const confirmCancelar = async () => {
        if (!cancelModal.id) return;
        setCancelando(cancelModal.id);
        try {
            await egresadoApi.cancelarPostulacion(cancelModal.id);
            sileo.success({ description: "Postulación cancelada exitosamente." });
            cargarPostulaciones();
            setCancelModal({ isOpen: false, id: null, titulo: "" });
        } catch (error) {
            console.error(error);
            sileo.error({ description: "Error al cancelar postulación." });
        } finally {
            setCancelando(null);
        }
    };

    const filtradas = filtroEstado
        ? postulaciones.filter((p) => p.estado.toLowerCase() === filtroEstado)
        : postulaciones;

    const stats = {
        total: postulaciones.length,
        postuladas: postulaciones.filter((p) => p.estado.toLowerCase() === "postulado").length,
        consideradas: postulaciones.filter((p) => p.estado.toLowerCase() === "considerado").length,
        ofertadas: postulaciones.filter((p) => p.estado.toLowerCase() === "ofertado").length,
        rechazadas: postulaciones.filter((p) => p.estado.toLowerCase() === "rechazado").length,
        contratadas: postulaciones.filter((p) => p.estado.toLowerCase() === "contratado").length,
        noContratadas: postulaciones.filter((p) => p.estado.toLowerCase() === "no_contratado").length,
        contratoPendiente: postulaciones.filter((p) => p.estado.toLowerCase() === "contrato_pendiente").length,
        contratoAceptado: postulaciones.filter((p) => p.estado.toLowerCase() === "contrato_aceptado").length,
        contratoRechazado: postulaciones.filter((p) => p.estado.toLowerCase() === "contrato_rechazado").length,
        canceladas: postulaciones.filter((p) => p.estado.toLowerCase() === "cancelado").length,
    };

    if (loading) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-emerald-600" /></div>;

    return (
        <EgresadoLayout title="Mis Postulaciones" subtitle="Gestiona tus aplicaciones y documentos.">
            <div className="max-w-5xl mx-auto">
                <PostulacionStats {...stats} />

                <div className="flex items-start gap-2 mb-5 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <Clock size={16} className="shrink-0 mt-0.5 text-blue-600" />
                    <p className="text-xs text-blue-800">
                        <strong>Importante:</strong> Tienes <strong>24 horas</strong> después de postularte para modificar o reemplazar el CV de tu postulación.
                        Una vez vencido este plazo, el CV queda fijo.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowHelpModal(true)}
                        className="shrink-0 ml-auto p-1.5 rounded-full text-blue-500 hover:bg-blue-100 transition-colors"
                        title="¿Cómo funcionan los estados?"
                    >
                        <HelpCircle size={18} />
                    </button>
                </div>

                <div className="mb-6">
                    <FilterSelect
                        options={FILTROS_ESTADOS.map(f => ({ value: f.key, label: f.label, color: getFilterColor(f.key) }))}
                        value={filtroEstado}
                        onChange={setFiltroEstado}
                        placeholder="Filtrar por estado"
                    />
                </div>

                {filtradas.length === 0 ? (
                    <div className="text-center py-12 bg-panel-bg rounded-xl border border-gray-500 shadow-sm">
                        <p className="text-gray-500">
                            {postulaciones.length === 0
                                ? "Aún no te has postulado a ninguna convocatoria."
                                : "No hay postulaciones en este estado."}
                        </p>
                    </div>
                ) : (
                    <Virtuoso
                        useWindowScroll
                        data={filtradas}
                        computeItemKey={(_, post) => post.id || post._id || `${post.convocatoria_titulo}-${post.fecha_postulacion}`}
                        components={{
                            Item: (props) => <div {...props} className="pb-4" />,
                        }}
                        itemContent={(_, post) => (
                            <PostulacionCard
                                postulacion={post}
                                onSubirDocumento={(pid, file) => handleSubirDocumento(pid, file, post.fecha_postulacion)}
                                onCancelar={handleCancelarPostulacion}
                                subiendo={subiendo}
                                cancelando={cancelando}
                            />
                        )}
                    />
                )}
            </div>
            <ConfirmActionModal
                isOpen={cancelModal.isOpen}
                onClose={() => setCancelModal({ isOpen: false, id: null, titulo: "" })}
                onConfirm={confirmCancelar}
                title="¿Cancelar postulación?"
                description={`Se cancelará tu postulación a: ${cancelModal.titulo}`}
                confirmText="Cancelar Postulación"
                variant="warning"
                isLoading={!!cancelando}
            />
            <TimeLimitModal isOpen={showTimeLimitModal} onClose={() => setShowTimeLimitModal(false)} />

            <ModalShell open={showHelpModal} onClose={() => setShowHelpModal(false)} maxWidth="lg">
                <div className="p-6 space-y-6">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">¿Cómo funcionan los estados de postulación?</h3>
                        <p className="text-sm text-gray-500">Cada postulación pasa por diferentes etapas. Aquí te explicamos qué significa cada una.</p>
                    </div>

                    <div className="bg-gradient-to-r from-emerald-50 to-blue-50 p-4 rounded-xl border border-emerald-100">
                        <p className="text-xs font-semibold text-gray-700 mb-3">Flujo ideal (happy path):</p>
                        <div className="flex items-center gap-2 text-xs flex-wrap">
                            {["Postulado", "Considerado", "Contrato Pendiente", "Contrato Aceptado", "Contratado"].map((step, i) => (
                                <div key={step} className="flex items-center gap-2">
                                    <span className="px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 font-medium">
                                        {step}
                                    </span>
                                    {i < 4 && <span className="text-emerald-400 font-bold">→</span>}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Significado de cada estado</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {[
                                { estado: "Postulado", desc: "Has aplicado a la convocatoria. Estado inicial.", color: "bg-yellow-50 border-yellow-200 text-yellow-800" },
                                { estado: "Considerado", desc: "La empresa te tiene en cuenta para evaluación.", color: "bg-emerald-50 border-emerald-200 text-emerald-800" },
                                { estado: "Contrato Pendiente", desc: "La empresa te envió una oferta de contrato. Revisa la sección de contratos.", color: "bg-amber-50 border-amber-200 text-amber-800" },
                                { estado: "Contrato Aceptado", desc: "Aceptaste la oferta de contrato.", color: "bg-emerald-50 border-emerald-200 text-emerald-800" },
                                { estado: "Contrato Rechazado", desc: "Rechazaste la oferta de contrato.", color: "bg-red-50 border-red-200 text-red-800" },
                                { estado: "Contratado", desc: "¡Felicidades! Has sido contratado.", color: "bg-brand-dark/10 border-brand-dark/20 text-brand-dark" },
                                { estado: "No Contratado", desc: "El proceso finalizó sin que fueras considerado.", color: "bg-orange-50 border-orange-200 text-orange-800" },
                                { estado: "Rechazado", desc: "La empresa no continuó con tu perfil.", color: "bg-red-50 border-red-200 text-red-800" },
                                { estado: "Cancelado", desc: "Cancelaste tu postulación.", color: "bg-gray-50 border-gray-200 text-gray-600" },
                            ].map(({ estado, desc, color }) => (
                                <div key={estado} className={`flex items-start gap-2 p-3 rounded-lg border ${color}`}>
                                    <div className="shrink-0 mt-0.5 size-2 rounded-full bg-current" />
                                    <div>
                                        <p className="text-xs font-semibold">{estado}</p>
                                        <p className="text-[11px] opacity-80">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </ModalShell>
        </EgresadoLayout>
    );
}
