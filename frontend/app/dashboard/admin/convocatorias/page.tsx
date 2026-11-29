"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Loader2, PauseCircle, XCircle, Lock, Plus, GraduationCap, CheckCircle, Clock, Ban, Play, X, DollarSign } from "lucide-react";
import { showEmptyDataNotification } from "@/lib/api";
import { sileo } from "@/lib/sileo";
import { Button } from "@/components/ui/button";
import { empresaAdminApi, EmpresaAdminItem } from "@/lib/adminApi";
import { convocatoriaAdminApi, ConvocatoriaStats } from "@/lib/admin/convocatorias";
import { FilterSelect, getFilterColor } from "@/components/shared/FilterSelect";

import { useConvocatoriasAdmin } from "./hooks/useConvocatoriasAdmin";
import ConvocatoriaTable from "@/components/admin/convocatorias/ConvocatoriaTable";
import AdminConvocatoriaDetailModal from "@/components/admin/convocatorias/AdminConvocatoriaDetailModal";
import ConvocatoriaActionModal from "@/components/admin/convocatorias/ConvocatoriaActionModal";
import { SelectEmpresaTable } from "@/components/admin/convocatorias/SelectEmpresaTable";
import { AdminCreateConvocatoriaForm } from "@/components/admin/convocatorias/AdminCreateConvocatoriaForm";
import { ModalShell } from "@/components/ui/modal";

const OPTIONS_ESTADO = [
    { key: "", label: "Todas" },
    { key: "pendiente", label: "Pendientes" },
    { key: "aprobada", label: "Aprobadas" },
    { key: "rechazada", label: "Rechazadas" },
    { key: "cerrada", label: "Cerradas" },
    { key: "pausada", label: "Pausadas" },
    { key: "cancelada", label: "Canceladas" },
];

function ResumenCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
    return (
        <div className={`flex items-center gap-3 bg-panel-bg rounded-xl border px-4 py-3 shadow-sm ${color}`}>
            <div className={`p-2 rounded-lg bg-current/10`}>
                <Icon size={16} className="shrink-0" />
            </div>
            <div>
                <p className="text-lg font-black leading-tight">{value}</p>
                <p className="text-[10px] text-gray-500 font-medium">{label}</p>
            </div>
        </div>
    );
}

export default function ConvocatoriasAdminPage() {
    const {
        state,
        dispatch,
        cargar,
        detalleConv,
        setDetalleConv,
        cargandoDetalle,
        verDetalle,
        ejecutarAccion,
        ejecutarCrud,
        categoriasCache,
        setCategoriasCache,
    } = useConvocatoriasAdmin();

    const { data, loading, filtroEstado, filtroSalarioMin, filtroSalarioMax, page, modal, motivo, observaciones, procesando, crudModal, crudMotivo } = state;

    const [showSelectEmpresa, setShowSelectEmpresa] = useState(false);
    const [selectedEmpresa, setSelectedEmpresa] = useState<EmpresaAdminItem | null>(null);
    const [empresasList, setEmpresasList] = useState<EmpresaAdminItem[]>([]);
    const [loadingEmpresas, setLoadingEmpresas] = useState(false);
    const [stats, setStats] = useState<ConvocatoriaStats | null>(null);

    const cargarEmpresas = async () => {
        setLoadingEmpresas(true);
        try {
            const res = await empresaAdminApi.listar({ estado: "aprobada", page_size: 200 });
            setEmpresasList(res.items);
        } catch {
            sileo.error({ description: "Error al cargar lista de empresas." });
        } finally {
            setLoadingEmpresas(false);
        }
    };

    const handleNuevaConvocatoria = () => {
        setShowSelectEmpresa(true);
        setSelectedEmpresa(null);
        if (empresasList.length === 0) cargarEmpresas();
    };

    const handleSelectEmpresa = (emp: EmpresaAdminItem) => {
        setSelectedEmpresa(emp);
        setShowSelectEmpresa(false);
    };

    const handleBackFromForm = () => {
        setSelectedEmpresa(null);
        setShowSelectEmpresa(true);
    };

    const handleBackFromSelect = () => {
        setShowSelectEmpresa(false);
        setSelectedEmpresa(null);
    };

    const handleConvocatoriaCreada = () => {
        setShowSelectEmpresa(false);
        setSelectedEmpresa(null);
        cargar();
    };

    useEffect(() => {
        if (!loading && data && data.total === 0) {
            showEmptyDataNotification("No se encontraron convocatorias.");
        }
    }, [loading, data]);

    useEffect(() => {
        convocatoriaAdminApi.stats().then(setStats).catch(() => {});
    }, []);

    if (loading && !data) {
        return (
            <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="animate-spin text-brand-dark mb-4" size={40} />
                <p className="text-gray-500 font-medium">Cargando convocatorias...</p>
            </div>
        );
    }

    return (
        <AdminLayout title="Convocatorias" subtitle="Gestión y supervisión de todas las convocatorias de la plataforma">

            {stats && !showSelectEmpresa && !selectedEmpresa && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
                    <ResumenCard label="Total" value={stats.total.toLocaleString()} icon={GraduationCap} color="text-brand-dark border-gray-500" />
                    <ResumenCard label="Pendientes" value={stats.pendientes.toLocaleString()} icon={Clock} color="text-amber-600 border-gray-500" />
                    <ResumenCard label="Aprobadas" value={stats.aprobadas.toLocaleString()} icon={CheckCircle} color="text-emerald-600 border-gray-500" />
                    <ResumenCard label="Rechazadas" value={stats.rechazadas.toLocaleString()} icon={X} color="text-red-600 border-gray-500" />
                    <ResumenCard label="Cerradas" value={stats.cerradas.toLocaleString()} icon={Lock} color="text-gray-600 border-gray-500" />
                    <ResumenCard label="Pausadas" value={stats.pausadas.toLocaleString()} icon={Play} color="text-amber-600 border-gray-500" />
                    <ResumenCard label="Canceladas" value={stats.canceladas.toLocaleString()} icon={Ban} color="text-red-600 border-gray-500" />
                </div>
            )}

            {/* Barra de filtros — oculta durante creación */}
            {!showSelectEmpresa && !selectedEmpresa && (
                <div className="flex flex-col gap-3 mb-5">
                    <div className="flex items-center gap-2 bg-panel-bg border border-gray-500 rounded-xl px-4 py-2.5 shadow-sm w-full flex-wrap">
                        <FilterSelect
                            options={OPTIONS_ESTADO.map(o => ({ value: o.key, label: o.label, color: getFilterColor(o.key) }))}
                            value={filtroEstado}
                            onChange={(key) => dispatch({ type: "SET_FILTRO_ESTADO", payload: key })}
                            placeholder="Filtrar estado"
                            className="min-w-[160px]"
                        />

                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1">
                                <DollarSign size={13} className="text-gray-400" />
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={filtroSalarioMin ? Number(filtroSalarioMin).toLocaleString("es-CO") : ""}
                                    onChange={(e) => {
                                        const raw = e.target.value.replace(/\D/g, "");
                                        dispatch({ type: "SET_FILTRO_SALARIO_MIN", payload: raw });
                                    }}
                                    placeholder="Salario min"
                                    className={`w-24 text-xs border rounded-lg px-2 py-1.5 bg-transparent focus:outline-none focus:ring-1 focus:ring-brand-dark text-center ${
                                        filtroSalarioMin && filtroSalarioMax && Number(filtroSalarioMax) < Number(filtroSalarioMin)
                                            ? "border-red-500 bg-red-50"
                                            : "border-gray-500"
                                    }`}
                                />
                                <span className="text-gray-400 text-xs">—</span>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={filtroSalarioMax ? Number(filtroSalarioMax).toLocaleString("es-CO") : ""}
                                    onChange={(e) => {
                                        const raw = e.target.value.replace(/\D/g, "");
                                        dispatch({ type: "SET_FILTRO_SALARIO_MAX", payload: raw });
                                    }}
                                    placeholder="Salario max"
                                    className={`w-24 text-xs border rounded-lg px-2 py-1.5 bg-transparent focus:outline-none focus:ring-1 focus:ring-brand-dark text-center ${
                                        filtroSalarioMin && filtroSalarioMax && Number(filtroSalarioMax) < Number(filtroSalarioMin)
                                            ? "border-red-500 bg-red-50"
                                            : "border-gray-500"
                                    }`}
                                />
                            </div>
                            {filtroSalarioMin && filtroSalarioMax && Number(filtroSalarioMax) < Number(filtroSalarioMin) && (
                                <p className="text-[10px] text-red-600">El salario máximo debe ser mayor o igual al salario mínimo</p>
                            )}
                        </div>

                        <div className="h-5 w-px bg-gray-500" />

                        <span className="text-[10px] text-gray-600 whitespace-nowrap">
                            {data?.total.toLocaleString() ?? 0} convocatoria{(data?.total ?? 0) !== 1 ? "s" : ""}
                        </span>

                        <button
                            type="button"
                            onClick={cargar}
                            className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors"
                            title="Actualizar"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M1 4v6h6M23 20v-6h-6" />
                                <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" />
                            </svg>
                        </button>

                        <div className="h-5 w-px bg-gray-500" />

                        <Button type="button" onClick={handleNuevaConvocatoria} className="text-xs px-3 py-1.5">
                            <Plus size={13} /> Nueva Convocatoria
                        </Button>
                    </div>
                </div>
            )}

            {/* Flujo de creación */}
            {showSelectEmpresa && (
                <SelectEmpresaTable
                    empresas={empresasList}
                    loading={loadingEmpresas}
                    onSelect={handleSelectEmpresa}
                    onBack={handleBackFromSelect}
                />
            )}

            {selectedEmpresa && (
                <AdminCreateConvocatoriaForm
                    empresa={selectedEmpresa}
                    onBack={handleBackFromForm}
                    onCreated={handleConvocatoriaCreada}
                />
            )}

            {/* Tabla Modular — oculta durante creación */}
            {!showSelectEmpresa && !selectedEmpresa && <ConvocatoriaTable 
                data={data}
                loading={loading}
                page={page}
                dispatch={dispatch}
                verDetalle={verDetalle}
                cargar={cargar}
                onCrudAction={(conv, type) => dispatch({ type: "SET_CRUD_MODAL", payload: { conv, type } })}
            />}

            {/* Modales Modulares */}
            <AdminConvocatoriaDetailModal 
                detalle={detalleConv}
                loading={cargandoDetalle}
                onClose={() => setDetalleConv(null)}
            />

            <ConvocatoriaActionModal 
                modal={modal}
                motivo={motivo}
                observaciones={observaciones}
                categoriasSeleccionadas={state.categoriasSeleccionadas}
                procesando={procesando}
                dispatch={dispatch}
                ejecutarAccion={ejecutarAccion}
                categoriasCache={categoriasCache}
                setCategoriasCache={setCategoriasCache}
            />

            {/* CRUD Modals */}
            {crudModal?.type === "pausar" && crudModal.conv && (
                <ModalShell open onClose={() => dispatch({ type: "SET_CRUD_MODAL", payload: null })}
                    footer={
                        <div className="flex gap-3 justify-end w-full">
                            <button type="button" onClick={() => dispatch({ type: "SET_CRUD_MODAL", payload: null })}
                                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg">Cancelar</button>
                            <button type="button" onClick={ejecutarCrud} disabled={procesando}
                                className="px-4 py-2 text-sm text-white bg-amber-600 hover:bg-amber-700 rounded-lg font-medium disabled:opacity-50">
                                {procesando ? "Procesando..." : crudModal.conv.estado === "pausada" ? "Reanudar" : "Pausar"}
                            </button>
                        </div>
                    }>
                    <div className="flex items-center gap-3 pb-4 border-b border-gray-100 mb-4">
                        <div className="size-10 bg-amber-100 rounded-xl flex items-center justify-center">
                            <PauseCircle size={20} className="text-amber-600" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900">{crudModal.conv.estado === "pausada" ? "Reanudar" : "Pausar"} Convocatoria</h3>
                            <p className="text-sm text-gray-500">{crudModal.conv.titulo}</p>
                        </div>
                    </div>
                    <p className="text-sm text-gray-600">
                        {crudModal.conv.estado === "pausada"
                            ? "¿Reanudar esta convocatoria? Volverá a estar visible para los egresados."
                            : "¿Pausar esta convocatoria? Los egresados no podrán verla ni postularse."}
                    </p>
                </ModalShell>
            )}

            {crudModal?.type === "cancelar" && crudModal.conv && (
                <ModalShell open onClose={() => dispatch({ type: "SET_CRUD_MODAL", payload: null })}
                    footer={
                        <div className="flex gap-3 justify-end w-full">
                            <button type="button" onClick={() => dispatch({ type: "SET_CRUD_MODAL", payload: null })}
                                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg">Cancelar</button>
                            <button type="button" onClick={ejecutarCrud} disabled={procesando || !crudMotivo.trim()}
                                className="px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg font-medium disabled:opacity-50">
                                {procesando ? "Procesando..." : "Cancelar Convocatoria"}
                            </button>
                        </div>
                    }>
                    <div className="flex items-center gap-3 pb-4 border-b border-gray-100 mb-4">
                        <div className="size-10 bg-red-100 rounded-xl flex items-center justify-center">
                            <XCircle size={20} className="text-red-600" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900">Cancelar Convocatoria</h3>
                            <p className="text-sm text-gray-500">{crudModal.conv.titulo}</p>
                        </div>
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Motivo de cancelación *</label>
                        <textarea value={crudMotivo} onChange={(e) => dispatch({ type: "SET_CRUD_MOTIVO", payload: e.target.value })}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
                            rows={3} placeholder="Indica el motivo de la cancelación..." />
                    </div>
                    <p className="text-sm text-gray-600">¿Estás seguro de cancelar esta convocatoria? Esta acción notificará a la empresa.</p>
                </ModalShell>
            )}

            {crudModal?.type === "cerrar" && crudModal.conv && (
                <ModalShell open onClose={() => dispatch({ type: "SET_CRUD_MODAL", payload: null })}
                    footer={
                        <div className="flex gap-3 justify-end w-full">
                            <button type="button" onClick={() => dispatch({ type: "SET_CRUD_MODAL", payload: null })}
                                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg">Cancelar</button>
                            <button type="button" onClick={ejecutarCrud} disabled={procesando}
                                className="px-4 py-2 text-sm text-white bg-gray-700 hover:bg-gray-800 rounded-lg font-medium disabled:opacity-50">
                                {procesando ? "Procesando..." : "Cerrar Convocatoria"}
                            </button>
                        </div>
                    }>
                    <div className="flex items-center gap-3 pb-4 border-b border-gray-100 mb-4">
                        <div className="size-10 bg-gray-100 rounded-xl flex items-center justify-center">
                            <Lock size={20} className="text-gray-600" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900">Cerrar Convocatoria</h3>
                            <p className="text-sm text-gray-500">{crudModal.conv.titulo}</p>
                        </div>
                    </div>
                    <p className="text-sm text-gray-600">¿Cerrar esta convocatoria anticipadamente? Los egresados ya no podrán postularse.</p>
                </ModalShell>
            )}

        </AdminLayout>
    );
}
