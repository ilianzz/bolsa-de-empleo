"use client";

// IMPORTACIONES
import { X, Save, ToggleLeft, ToggleRight } from "lucide-react";
import { PasoConfigPayload } from "@/lib/adminApi";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UnsavedChangesModal } from "@/components/common/UnsavedChangesModal";

// INTERFAZ
interface PasoModalProps {
    isOpen: boolean;
    onClose: () => void;
    pasoEditId: string | null;
    pasoForm: PasoConfigPayload;
    setPasoForm: React.Dispatch<React.SetStateAction<PasoConfigPayload>>;
    guardandoPaso: boolean;
    onSavePaso: () => Promise<void>;
    iconosDisponibles: { name: string; Icon: React.ComponentType<{ size?: number; className?: string }> }[];
}

// COMPONENTE PRINCIPAL
export default function PasoModal({
    isOpen,
    onClose,
    pasoEditId,
    pasoForm,
    setPasoForm,
    guardandoPaso,
    onSavePaso,
    iconosDisponibles
}: PasoModalProps) {
    const ref = useRef<HTMLDivElement>(null);

    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [initialTitulo] = useState(pasoForm.titulo);

    const attemptClose = () => {
        if (pasoForm.titulo !== initialTitulo) {
            setShowExitConfirm(true);
        } else {
            onClose();
        }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) attemptClose();
        };
        if (isOpen) {
            document.addEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "hidden";
        }
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "unset";
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleExternalClick = (e: React.MouseEvent) => {
        if (ref.current && !ref.current.contains(e.target as Node)) {
            attemptClose();
        }
    };

    return (
        <div
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 text-left"
            role="button"
            tabIndex={0}
            aria-label="Cerrar"
            onKeyDown={(e) => { if (e.key === "Escape") attemptClose(); }}
            onClick={handleExternalClick}
        >
            <div ref={ref} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div>
                        <h3 className="font-bold text-gray-900">Configurar Paso {pasoForm.paso}</h3>
                        <p className="text-xs text-gray-500">Metadatos del flujo de registro</p>
                    </div>
                    <button type="button" onClick={attemptClose} className="text-gray-400 hover:text-gray-600">  
                        <X size={20} />
                    </button>
                </div>
                {/* Contenedor de información del paso */}
                <div className="p-6 space-y-5">
                    <div>
                        <label htmlFor="paso-titulo" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Título del Paso
                        </label>
                        <input
                            id="paso-titulo"
                            type="text"
                            value={pasoForm.titulo}
                            onChange={(e) => setPasoForm(f => ({ ...f, titulo: e.target.value }))}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark"
                            placeholder="Ej: Datos Personales"
                        />
                    </div>
                    <div>
                        <p id="paso-icono-label" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
                            Icono del Paso
                        </p>
                        <div className="max-h-[200px] overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
                            <fieldset aria-labelledby="paso-icono-label" className="grid grid-cols-5 sm:grid-cols-8 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-500">
                            {iconosDisponibles.map(({ name, Icon }) => (
                                <button
                                    type="button"
                                    key={name}
                                    onClick={() => setPasoForm(f => ({ ...f, icono: name }))}
                                    className={`p-2 rounded-lg flex items-center justify-center transition ${pasoForm.icono === name ? "bg-brand-dark text-white shadow-md" : "bg-white text-gray-400 hover:text-gray-600 border border-gray-100"}`}
                                    title={name}
                                >
                                    <Icon size={20} />
                                </button>
                            ))}
                        </fieldset>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="paso-descripcion" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Descripción
                        </label>
                        <textarea
                            id="paso-descripcion"
                            value={pasoForm.descripcion}
                            onChange={(e) => setPasoForm(f => ({ ...f, descripcion: e.target.value }))}
                            rows={3}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark resize-none"
                            placeholder="Describe qué debe hacer el usuario en este paso..."
                        />
                    </div>

                    {/* Toggle is_active */}
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <div>
                            <p className="text-xs font-bold text-gray-700">Estado del paso</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">
                                {pasoForm.is_active !== false
                                    ? "Visible en el flujo del formulario"
                                    : "Oculto — no se renderiza"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPasoForm(f => ({ ...f, is_active: f.is_active !== false ? false : true }))}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                pasoForm.is_active !== false
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-gray-200 text-gray-500 border border-gray-500"
                            }`}
                        >
                            {pasoForm.is_active !== false ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                            {pasoForm.is_active !== false ? "Activo" : "Inactivo"}
                        </button>
                    </div>
                </div>
                {/* Botones de guardar y cancelar */}
                <div className="p-6 bg-gray-50 border-t border-gray-100 flex gap-3 justify-end">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm text-gray-600 font-medium hover:text-gray-800 transition">
                        Cancelar
                    </button>
                    <Button
                        type="button"
                        onClick={onSavePaso}
                        disabled={guardandoPaso || !pasoForm.titulo.trim()}
                    >
                        <Save size={16} />
                        {guardandoPaso ? "Guardando..." : pasoEditId ? "Actualizar Paso" : "Crear Paso"}
                    </Button>
                </div>
            </div>

            <UnsavedChangesModal
                isOpen={showExitConfirm}
                onConfirm={onClose}
                onCancel={() => setShowExitConfirm(false)}
            />
        </div>
    );
}
