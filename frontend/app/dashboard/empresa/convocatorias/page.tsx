"use client";

import { useEffect, useState, useCallback } from "react";
import EmpresaLayout from "@/components/empresa/EmpresaLayout";
import { empresaApi } from "@/lib/empresaApi";
import { Convocatoria } from "@/lib/types";
import { Plus, Users, Edit2, Trash2, Eye, Search, AlertCircle, AlertTriangle, CheckCircle, Clock, XCircle, Lock, FileText, Ban, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useAuthReady } from "@/lib/useAuthFetch";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";
import { sileo } from "@/lib/sileo";
import { showEmptyDataNotification, showConnectionError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import ConfirmActionModal from "@/components/common/ConfirmActionModal";
import AdminConvocatoriaDetailModal from "@/components/admin/convocatorias/AdminConvocatoriaDetailModal";

function ResumenCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
    return (
        <div className={`flex items-center gap-3 bg-panel-bg rounded-xl border px-4 py-3 shadow-sm ${color}`}>
            <div className="p-2 rounded-lg bg-current/10">
                <Icon size={16} className="shrink-0" />
            </div>
            <div>
                <p className="text-lg font-black leading-tight">{value}</p>
                <p className="text-[10px] text-gray-500 font-medium">{label}</p>
            </div>
        </div>
    );
}

export default function MisConvocatoriasPage() {
    const [convocatorias, setConvocatorias] = useState<Convocatoria[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("");
    const [filterDebounced, setFilterDebounced] = useState("");
    const [filterEstado, setFilterEstado] = useState<string>("");
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
    const [eliminando, setEliminando] = useState(false);
    const [cerrarModal, setCerrarModal] = useState<{ isOpen: boolean; id: string | null; titulo: string }>({ isOpen: false, id: null, titulo: "" });
    const [cerrando, setCerrando] = useState(false);
    const [detalleConv, setDetalleConv] = useState<any>(null);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setFilterDebounced(filter), 300);
        return () => clearTimeout(t);
    }, [filter]);

    const fetchConvocatorias = async () => {
        try {
            const res = await empresaApi.getConvocatorias(1, filterEstado || undefined);
            setConvocatorias(res.items);
        } catch (error) {
            const isTimeout = error instanceof Error && (error as { code?: string }).code === 'ECONNABORTED';
            if (!isTimeout) showConnectionError(error);
        } finally {
            setLoading(false);
        }
    };

    const isReady = useAuthReady();
    useEffect(() => {
        if (!isReady) return;
        fetchConvocatorias();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isReady, filterEstado]);

    useEffect(() => {
        if (!loading && convocatorias.length === 0) {
            showEmptyDataNotification("No tienes convocatorias publicadas aún. Crea tu primera oferta laboral.");
        }
    }, [loading, convocatorias]);

    const handleDelete = (id: string) => {
        const conv = convocatorias.find(c => c.id === id);
        if (!conv) return;
        if (conv.estado !== "pendiente" && conv.estado !== "rechazada" && conv.estado !== "cerrada") {
            sileo.warning({ description: "No puedes eliminar una convocatoria en este estado." });
            return;
        }
        setDeleteModal({ isOpen: true, id });
    };

    const handleCerrar = (id: string, titulo: string) => {
        setCerrarModal({ isOpen: true, id, titulo });
    };

    const confirmCerrar = async () => {
        if (!cerrarModal.id) return;
        setCerrando(true);
        try {
            await empresaApi.cerrarConvocatoria(cerrarModal.id);
            setConvocatorias(prev => prev.map(c => c.id === cerrarModal.id ? { ...c, estado: "cerrada" } : c));
            sileo.success({ description: "Convocatoria cerrada exitosamente." });
            setCerrarModal({ isOpen: false, id: null, titulo: "" });
        } catch (error: any) {
            const msg = error?.response?.data?.detail || error?.message || "Error al cerrar la convocatoria.";
            sileo.error({ description: msg });
        } finally {
            setCerrando(false);
        }
    };

    const verDetalle = async (id: string) => {
        setCargandoDetalle(true);
        try {
            const detalle = await empresaApi.getConvocatoriaDetalle(id);
            setDetalleConv(detalle);
        } catch (error) {
            sileo.error({ description: "Error al cargar el detalle de la convocatoria." });
        } finally {
            setCargandoDetalle(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteModal.id) return;
        setEliminando(true);
        try {
            await empresaApi.deleteConvocatoria(deleteModal.id);
            setConvocatorias(prev => prev.filter(c => c.id !== deleteModal.id));
            sileo.success({ description: "Convocatoria eliminada correctamente." });
            setDeleteModal({ isOpen: false, id: null });
        } catch (error) {
            showConnectionError(error);
        } finally {
            setEliminando(false);
        }
    };

    const isExpired = (conv: Convocatoria) => conv.fecha_cierre && new Date(conv.fecha_cierre) < new Date();

    const getEstadoBadge = (conv: Convocatoria) => {
        if (isExpired(conv)) {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border bg-red-50 text-red-700 border-red-200">
                    <XCircle size={12} />
                    Vencida
                </span>
            );
        }
        const estados: Record<string, { label: string; class: string; icon: React.ElementType }> = {
            pendiente: { label: "Pendiente", class: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Clock },
            aprobada: { label: "Aprobada", class: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
            rechazada: { label: "Rechazada", class: "bg-red-100 text-red-700 border-red-200", icon: XCircle },
            cerrada: { label: "Cerrada", class: "bg-gray-100 text-gray-700 border-gray-200", icon: XCircle },
            pausada: { label: "Pausada", class: "bg-blue-100 text-blue-700 border-blue-200", icon: AlertCircle },
            cancelada: { label: "Cancelada", class: "bg-gray-100 text-gray-500 border-gray-200", icon: XCircle },
        };
        const config = estados[conv.estado.toLowerCase()] || estados.pendiente;
        const Icon = config.icon;
        return (
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.class}`}>
                <Icon size={12} />
                {config.label}
            </span>
        );
    };

    const filtered = filterDebounced.trim()
        ? convocatorias.filter(c =>
            c.titulo.toLowerCase().includes(filterDebounced.toLowerCase()) ||
            (c.ubicacion || "").toLowerCase().includes(filterDebounced.toLowerCase())
        )
        : convocatorias;

    const empresaStats = {
        total: convocatorias.length,
        aprobadas: convocatorias.filter(c => c.estado?.toLowerCase() === "aprobada").length,
        pendientes: convocatorias.filter(c => c.estado?.toLowerCase() === "pendiente").length,
        rechazadas: convocatorias.filter(c => c.estado?.toLowerCase() === "rechazada").length,
        cerradas: convocatorias.filter(c => c.estado?.toLowerCase() === "cerrada").length,
        canceladas: convocatorias.filter(c => c.estado?.toLowerCase() === "cancelada").length,
        vencidas: convocatorias.filter(c => isExpired(c) && c.estado !== "cancelada" && c.estado !== "cerrada").length,
    };

    return (
        <EmpresaLayout
            title="Gestión de Convocatorias"
            subtitle="Administra tus convocatorias, revisa postulantes y mantente al día con el proceso de selección"
        >
            {convocatorias.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
                    <ResumenCard label="Total" value={empresaStats.total} icon={GraduationCap} color="text-brand-dark border-gray-500" />
                    <ResumenCard label="Aprobadas" value={empresaStats.aprobadas} icon={CheckCircle} color="text-emerald-600 border-gray-500" />
                    <ResumenCard label="Pendientes" value={empresaStats.pendientes} icon={Clock} color="text-amber-600 border-gray-500" />
                    <ResumenCard label="Rechazadas" value={empresaStats.rechazadas} icon={XCircle} color="text-red-600 border-gray-500" />
                    <ResumenCard label="Cerradas" value={empresaStats.cerradas} icon={Lock} color="text-gray-600 border-gray-500" />
                    <ResumenCard label="Canceladas" value={empresaStats.canceladas} icon={Ban} color="text-red-600 border-gray-500" />
                    <ResumenCard label="Vencidas" value={empresaStats.vencidas} icon={AlertCircle} color="text-orange-600 border-gray-500" />
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
                <div className="w-full flex-1">
                </div>
                <Link href="/dashboard/empresa/convocatorias/nueva">
                    <Button variant="default" className="flex items-center gap-2"><Plus size={18} /> Nueva Convocatoria</Button>
                </Link>
            </div>

            {/* U3: Filtros lineales debajo del top bar */}
            <div className="flex gap-3 w-full mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="Buscar por título o ubicación..."
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-500 bg-panel-bg focus:border-[#F5A623] outline-none"
                    />
                </div>
                <FilterSelect
                    options={[
                        { value: "", label: "Todas", color: getFilterColor("todas") },
                        { value: "pendiente", label: "Pendientes", color: getFilterColor("pendiente") },
                        { value: "aprobada", label: "Aprobadas", color: getFilterColor("aprobado") },
                        { value: "rechazada", label: "Rechazadas", color: getFilterColor("rechazado") },
                        { value: "pausada", label: "Pausadas", color: getFilterColor("pausada") },
                        { value: "cerrada", label: "Cerradas", color: getFilterColor("cerrada") },
                    ]}
                    value={filterEstado}
                    onChange={setFilterEstado}
                    placeholder="Filtrar estado"
                />
            </div>

            {loading ? (
                <div className="text-center py-10">Cargando...</div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-12 bg-panel-bg rounded-xl border border-gray-200">
                    <AlertCircle className="mx-auto text-gray-300 mb-2" size={48} />
                    <p className="text-gray-500">No se encontraron convocatorias.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {filtered.map((conv) => (
                        <div
                            key={conv.id}
                            className={`bg-panel-bg p-6 rounded-xl border shadow-sm ${conv.seleccion_finalizada ? "border-2 border-primary-green" : "border-gray-500"
                                }`}
                        >
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="flex-1">
                                    <div className="flex items-start gap-3 mb-2">
                                        <h3 className="text-lg font-bold text-gray-900 flex-1">{conv.titulo}</h3>
                                        {getEstadoBadge(conv)}
                                    </div>
                                    <div className="flex flex-wrap gap-2 mt-2 text-sm text-gray-500">
                                        <span>📅 {new Date(conv.created_at).toLocaleDateString()}</span>
                                        <span>• 📍 {conv.ubicacion}</span>
                                        {conv.total_postulaciones !== undefined && (
                                            <span className="flex items-center gap-1 text-blue-600 font-medium">
                                                <Users size={14} />
                                                {conv.total_postulaciones} postulante{conv.total_postulaciones !== 1 ? 's' : ''}
                                            </span>
                                        )}
                                        {conv.vistas !== undefined && (
                                            <span className="flex items-center gap-1 text-gray-500">
                                                <Eye size={14} />
                                                {conv.vistas} vista{conv.vistas !== 1 ? 's' : ''}
                                            </span>
                                        )}
                                    </div>

                                    {/* Observaciones y motivo de rechazo */}
                                    {conv.observaciones_admin && (
                                        <div className="mt-3 p-3 bg-blue-50 border border-gray-500 rounded-lg">
                                            <div className="flex items-start gap-2">
                                                <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={16} />
                                                <div>
                                                    <p className="text-xs font-semibold text-blue-900 mb-1">Observaciones del administrador:</p>
                                                    <p className="text-sm text-blue-800">{conv.observaciones_admin}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {conv.motivo_rechazo && conv.estado === 'rechazada' && (
                                        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                                            <div className="flex items-start gap-2">
                                                <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={16} />
                                                <div>
                                                    <p className="text-xs font-semibold text-red-900 mb-1">Motivo de rechazo:</p>
                                                    <p className="text-sm text-red-800">{conv.motivo_rechazo}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-3">
                                    {(conv.estado === 'aprobada' || (conv.total_postulaciones || 0) > 0) && !isExpired(conv) && (
                                        <div className="relative">
                                            {conv.seleccion_finalizada && (
                                                <span className="absolute -top-1.5 -left-1.5 z-10 size-5 bg-primary-green text-white rounded-md flex items-center justify-center shadow" title="Selección finalizada">
                                                    <CheckCircle size={12} />
                                                </span>
                                            )}
                                            {(conv.total_postulaciones || 0) > 0 && !conv.seleccion_finalizada && (
                                                <span className="absolute -top-2 -right-2 z-10 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                                                    {conv.total_postulaciones}
                                                </span>
                                            )}
                                            <Link
                                                href={`/dashboard/empresa/convocatorias/${conv.id}/postulantes`}
                                                className={`p-2 rounded-lg inline-flex ${conv.seleccion_finalizada
                                                        ? "text-primary-green border-2 border-primary-green bg-[var(--success-bg)]"
                                                        : (conv.total_postulaciones || 0) > 0
                                                            ? "text-primary-blue hover:bg-surface-muted ring-pulse-square"
                                                            : "text-primary-blue hover:bg-surface-muted"
                                                    }`}
                                                title="Ver Postulantes"
                                            >
                                                <Users size={20} />
                                            </Link>
                                        </div>
                                    )}
                                    {isExpired(conv) && (
                                        <button type="button" disabled
                                            className="p-2 rounded-lg text-gray-300 cursor-not-allowed"
                                            title="Plazo de convocatoria vencido"
                                        >
                                            <Users size={20} />
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => verDetalle(conv.id)}
                                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                        title="Ver detalles"
                                    >
                                        <Eye size={20} />
                                    </button>

                                    {conv.estado === 'pendiente' ? (
                                        <Link
                                            href={`/dashboard/empresa/convocatorias/nueva?id=${conv.id}`}
                                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
                                            title="Editar convocatoria"
                                        >
                                            <Edit2 size={20} />
                                        </Link>
                                    ) : (
                                        <button
                                            type="button"
                                            className="p-2 rounded-lg text-gray-300 cursor-not-allowed"
                                            title="Edición disponible solo en estado pendiente"
                                            disabled
                                        >
                                            <Edit2 size={20} />
                                        </button>
                                    )}

                                    {conv.estado === 'aprobada' && (
                                        <button
                                            type="button"
                                            onClick={() => handleCerrar(conv.id, conv.titulo)}
                                            className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition"
                                            title="Cerrar convocatoria"
                                        >
                                            <Lock size={20} />
                                        </button>
                                    )}

                                    {(conv.estado === "pendiente" || conv.estado === "rechazada" || conv.estado === "cerrada") && (
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(conv.id)}
                                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                            title="Eliminar"
                                        >
                                            <Trash2 size={20} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <ConfirmActionModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, id: null })}
                onConfirm={confirmDelete}
                title="¿Estás seguro de eliminar esta convocatoria?"
                description="Esta acción no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
                isLoading={eliminando}
            />

            <ConfirmActionModal
                isOpen={cerrarModal.isOpen}
                onClose={() => setCerrarModal({ isOpen: false, id: null, titulo: "" })}
                onConfirm={confirmCerrar}
                title="¿Cerrar esta convocatoria?"
                description={`Se cerrará la convocatoria: ${cerrarModal.titulo}. Los egresados ya no podrán postularse.`}
                confirmText="Cerrar Convocatoria"
                variant="warning"
                isLoading={cerrando}
            />

            <AdminConvocatoriaDetailModal
                detalle={detalleConv}
                loading={cargandoDetalle}
                onClose={() => setDetalleConv(null)}
            />
        </EmpresaLayout>
    );
}
