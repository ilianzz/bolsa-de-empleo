"use client";

import { useState, useEffect, useMemo } from "react";
import {
    Copy, User, Mail, Phone, AlertTriangle, CheckCircle2, Loader2,
} from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import { egresadoAdminApi } from "@/lib/adminApi";
import { GrupoDuplicado, DuplicadoEgresadoItem } from "@/lib/admin/types";
import { sileo } from "@/lib/sileo";

interface Props {
    egresadoId: string;
    numeroDocumento: string;
    onClose: () => void;
    onMerged: () => void;
}

export function MergeEgresadosModal({ egresadoId, numeroDocumento, onClose, onMerged }: Props) {
    const [grupo, setGrupo] = useState<GrupoDuplicado | null>(null);
    const [loading, setLoading] = useState(true);
    const [merging, setMerging] = useState(false);
    const [selectedMaster, setSelectedMaster] = useState<string>(egresadoId);
    const [selectedDuplicates, setSelectedDuplicates] = useState<string[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await egresadoAdminApi.listarDuplicados();
                const found = res.grupos.find(g => g.numero_documento === numeroDocumento);
                if (found) {
                    setGrupo(found);
                    const currentIds = found.egresados.map(e => e.id);
                    setSelectedMaster(egresadoId);
                    setSelectedDuplicates(currentIds.filter(id => id !== egresadoId));
                }
            } catch {
                sileo.error({ description: "Error al cargar duplicados" });
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [egresadoId, numeroDocumento]);

    const handleMerge = async () => {
        if (selectedDuplicates.length === 0) {
            sileo.warning({ description: "No hay duplicados seleccionados para unificar." });
            return;
        }
        setMerging(true);
        try {
            const res = await egresadoAdminApi.unificarEgresados(selectedMaster, selectedDuplicates);
            sileo.success({ description: res.message || "Egresados unificados exitosamente." });
            onMerged();
            onClose();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Error al unificar egresados";
            sileo.error({ description: msg });
        } finally {
            setMerging(false);
        }
    };

    const selectedDuplicatesSet = useMemo(() => new Set(selectedDuplicates), [selectedDuplicates]);

    const toggleDuplicate = (id: string) => {
        setSelectedDuplicates(prev =>
            selectedDuplicatesSet.has(id) ? prev.filter(d => d !== id) : [...prev, id]
        );
    };

    const footerContent = grupo ? (
        <div className="flex items-center justify-between w-full">
            <p className="text-[10px] text-gray-500">
                {selectedDuplicates.length} duplicado(s) serán unificados en el master
            </p>
            <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">
                    Cancelar
                </button>
                <button
                    type="button"
                    onClick={handleMerge}
                    disabled={merging || selectedDuplicates.length === 0}
                    className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-1.5"
                >
                    {merging ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
                    {merging ? "Unificando..." : "Unificar"}
                </button>
            </div>
        </div>
    ) : undefined;

    return (
        <ModalShell
            open={true}
            onClose={onClose}
            title="Unificar Egresados Duplicados"
            footer={footerContent}
        >
            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 size={24} className="animate-spin text-gray-400" />
                </div>
            ) : !grupo ? (
                <div className="text-center py-16 text-gray-400">
                    <CheckCircle2 size={32} className="mx-auto mb-2 text-emerald-400" />
                    <p className="text-sm">No se encontraron duplicados para este documento.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    <p className="text-xs text-gray-500">
                        Documento: <strong>{grupo.numero_documento}</strong> &mdash; {grupo.total} registros encontrados
                    </p>

                    {grupo.egresados.map((eg: DuplicadoEgresadoItem) => {
                        const isMaster = eg.id === selectedMaster;
                        const isDuplicate = selectedDuplicatesSet.has(eg.id) && !isMaster;
                        return (
                            <div
                                key={eg.id}
                                className={`rounded-xl border p-4 transition-colors ${
                                    isMaster
                                        ? "border-emerald-300 bg-emerald-50 ring-1 ring-emerald-200"
                                        : isDuplicate
                                        ? "border-purple-200 bg-purple-50/50"
                                        : "border-gray-500 bg-white hover:border-gray-300"
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div className={`p-2 rounded-lg shrink-0 ${
                                        isMaster ? "bg-emerald-100" : "bg-gray-100"
                                    }`}>
                                        <User size={16} className={isMaster ? "text-emerald-600" : "text-gray-400"} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm font-bold text-gray-800 uppercase">
                                                {eg.nombre} {eg.apellido}
                                            </span>
                                            {isMaster && (
                                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                                                    MASTER
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[10px] text-gray-500">
                                            {eg.email && (
                                                <span className="flex items-center gap-1"><Mail size={9} />{eg.email}</span>
                                            )}
                                            {eg.celular && (
                                                <span className="flex items-center gap-1"><Phone size={9} />{eg.celular}</span>
                                            )}
                                        </div>
                                        {eg.carreras && eg.carreras.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-1.5">
                                                {eg.carreras.map((c, i) => (
                                                    <span key={i} className="text-[9px] font-medium bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                                        {c.carrera_nombre}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2 mt-1.5">
                                            {eg.cuenta?.existe ? (
                                                <span className="text-[9px] text-green-600 font-medium">✓ Con cuenta</span>
                                            ) : (
                                                <span className="text-[9px] text-gray-400">Sin cuenta</span>
                                            )}
                                            {!eg.is_active && (
                                                <span className="text-[9px] text-red-500 font-medium flex items-center gap-0.5">
                                                    <AlertTriangle size={9} /> Inactivo
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5 shrink-0">
                                        {eg.id !== egresadoId ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedMaster(eg.id);
                                                        setSelectedDuplicates(prev => [...prev.filter(d => d !== eg.id), egresadoId]);
                                                    }}
                                                    className={`text-[10px] px-2 py-1 rounded-lg font-medium border transition-colors ${
                                                        isMaster
                                                            ? "bg-emerald-600 text-white border-emerald-600"
                                                            : "border-gray-500 text-gray-500 hover:border-emerald-300 hover:text-emerald-600"
                                                    }`}
                                                >
                                                    {isMaster ? "Master" : "Hacer Master"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleDuplicate(eg.id)}
                                                    className={`text-[10px] px-2 py-1 rounded-lg font-medium border transition-colors ${
                                                        isDuplicate
                                                            ? "bg-purple-600 text-white border-purple-600"
                                                            : "border-gray-500 text-gray-500 hover:border-purple-300 hover:text-purple-600"
                                                    }`}
                                                    disabled={isMaster}
                                                >
                                                    {isDuplicate ? "Unir" : "Incluir"}
                                                </button>
                                            </>
                                        ) : (
                                            <span className="text-[10px] text-gray-400 italic">Actual</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </ModalShell>
    );
}
