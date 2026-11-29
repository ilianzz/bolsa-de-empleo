"use client";

import { useState, useEffect, useMemo } from "react";
import { Loader2 } from "lucide-react";
import { egresadoAdminApi } from "@/lib/admin/egresados";
import { carreraAdminApi } from "@/lib/admin/carreras";
import { CarreraItem, CarreraPayload } from "@/lib/admin/types";
import { ModalShell } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

interface CrearEgresadoModalProps {
    onClose: () => void;
    onCreado: () => void;
}

export function CrearEgresadoModal({ onClose, onCreado }: CrearEgresadoModalProps) {
    const [nombre, setNombre] = useState("");
    const [apellido, setApellido] = useState("");
    const [tipoDoc, setTipoDoc] = useState("CC");
    const [numDoc, setNumDoc] = useState("");
    const [email, setEmail] = useState("");
    const [celular, setCelular] = useState("");
    const [carreras, setCarreras] = useState<CarreraItem[]>([]);
    const [selectedCarreras, setSelectedCarreras] = useState<string[]>([]);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        carreraAdminApi.listar({ only_active: true }).then(setCarreras).catch(() => {});
    }, []);

    const selectedCarrerasSet = useMemo(() => new Set(selectedCarreras), [selectedCarreras]);

    const toggleCarrera = (id: string) => {
        setSelectedCarreras(prev =>
            selectedCarrerasSet.has(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const handleSubmit = async () => {
        if (!nombre.trim() || !apellido.trim() || !email.trim()) return;
        setGuardando(true);
        setError(null);
        try {
            await egresadoAdminApi.crear({
                nombre: nombre.trim(),
                apellido: apellido.trim(),
                tipo_documento: tipoDoc,
                numero_documento: numDoc.trim(),
                email: email.trim(),
                celular: celular.trim() || undefined,
                carreras_ids: selectedCarreras,
            });
            onCreado();
            onClose();
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { detail?: string } }; message?: string };
            const msg = axiosErr?.response?.data?.detail || axiosErr?.message || "Error al crear egresado.";
            setError(typeof msg === "string" ? msg : JSON.stringify(msg));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ModalShell
            open={true}
            onClose={onClose}
            title="Nuevo Egresado"
            footer={
                <div className="flex justify-end gap-2 w-full">
                    <button type="button" onClick={onClose} className="cursor-pointer px-4 py-2 text-xs rounded-lg border border-gray-500 text-gray-600 hover:bg-white transition-colors">
                        Cancelar
                    </button>
                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!nombre.trim() || !apellido.trim() || !email.trim() || guardando}
                        className="text-xs"
                    >
                        {guardando && <Loader2 size={12} className="animate-spin" />}
                        Guardar
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">Nombre *</label>
                        <input placeholder="Nombre Egresado" value={nombre} onChange={e => setNombre(e.target.value)} className="w-full mt-1 text-sm border border-gray-500 rounded-lg px-3 py-2 outline-none focus:border-brand-dark" />
                    </div>
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">Apellido *</label>
                        <input placeholder="Apellido Egresado" value={apellido} onChange={e => setApellido(e.target.value)} className="w-full mt-1 text-sm border border-gray-500 rounded-lg px-3 py-2 outline-none focus:border-brand-dark" />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">Tipo Documento</label>
                        <select value={tipoDoc} onChange={e => setTipoDoc(e.target.value)} className="w-full mt-1 text-sm border border-gray-500 rounded-lg px-3 py-2 outline-none">
                            <option value="CC">CC</option>
                            <option value="CE">CE</option>
                            <option value="TI">TI</option>
                            <option value="PA">PA</option>
                            <option value="OTRO">OTRO</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">N° Documento</label>
                        <input placeholder="Número de Documento" value={numDoc} onChange={e => setNumDoc(e.target.value)} className="w-full mt-1 text-sm border border-gray-500 rounded-lg px-3 py-2 outline-none focus:border-brand-dark" />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">Email *</label>
                        <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} type="email" required className="w-full mt-1 text-sm border border-gray-500 rounded-lg px-3 py-2 outline-none focus:border-brand-dark" />
                    </div>
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">Celular</label>
                        <input placeholder="Celular" value={celular} onChange={e => setCelular(e.target.value)} className="w-full mt-1 text-sm border border-gray-500 rounded-lg px-3 py-2 outline-none focus:border-brand-dark" />
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-semibold text-gray-500 uppercase">Carreras (UniPutumayo)</label>
                    <div className="mt-1 max-h-40 overflow-y-auto border border-gray-500 rounded-lg divide-y divide-gray-100">
                        {carreras.map(c => (
                            <label key={c.id} className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm">
                                <input
                                    type="checkbox"
                                    checked={selectedCarrerasSet.has(c.id)}
                                    onChange={() => toggleCarrera(c.id)}
                                    className="rounded border-gray-500 text-brand-dark"
                                />
                                <span className="font-medium">{c.nombre}</span>
                                <span className="text-gray-400 text-[10px] ml-auto">{c.nivel}</span>
                            </label>
                        ))}
                        {carreras.length === 0 && (
                            <p className="px-3 py-3 text-gray-400 text-xs text-center">No hay carreras activas</p>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">
                        {error}
                    </div>
                )}
            </div>
        </ModalShell>
    );
}
