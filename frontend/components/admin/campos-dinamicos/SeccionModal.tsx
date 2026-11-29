"use client";

import { X, Save, ToggleLeft, ToggleRight } from "lucide-react";
import { SeccionConfigPayload } from "@/lib/adminApi";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UnsavedChangesModal } from "@/components/common/UnsavedChangesModal";

interface SeccionModalProps {
    isOpen: boolean;
    onClose: () => void;
    seccionEditId: string | null;
    seccionForm: SeccionConfigPayload;
    setSeccionForm: React.Dispatch<React.SetStateAction<SeccionConfigPayload>>;
    guardandoSeccion: boolean;
    onSaveSeccion: () => Promise<void>;
}

export default function SeccionModal({
    isOpen, onClose, seccionEditId, seccionForm, setSeccionForm, guardandoSeccion, onSaveSeccion
}: SeccionModalProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [initialTitulo] = useState(seccionForm.titulo);

    const attemptClose = () => {
        if (seccionForm.titulo !== initialTitulo) {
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
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            role="button"
            tabIndex={0}
            aria-label="Cerrar"
            onKeyDown={(e) => { if (e.key === "Escape") attemptClose(); }}
            onClick={handleExternalClick}
        >
            <div ref={ref} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div>
                        <h3 className="font-bold text-gray-900">{seccionEditId ? "Editar Sección" : "Nueva Sección"}</h3>
                        <p className="text-xs text-gray-500">Agrupador de campos en el paso {seccionForm.paso}</p>
                    </div>
                    <button type="button" onClick={attemptClose} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6 space-y-5">
                    <div>
                        <label htmlFor="seccion-titulo" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Título de la Sección
                        </label>
                        <input id="seccion-titulo" type="text" value={seccionForm.titulo}
                            onChange={(e) => setSeccionForm(f => ({ ...f, titulo: e.target.value }))}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark"
                            placeholder="Ej: DATOS DE CONTACTO" />
                    </div>
                    <div>
                        <label htmlFor="seccion-orden" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Prioridad / Orden
                        </label>
                        <input id="seccion-orden" type="number" value={seccionForm.orden}
                            onChange={(e) => setSeccionForm(f => ({ ...f, orden: parseInt(e.target.value) || 1 }))}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark" />
                        <p className="text-[10px] text-gray-400 mt-1 italic">Determina qué sección aparece primero dentro del mismo paso.</p>
                    </div>

                    {/* Toggle is_active */}
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <div>
                            <p className="text-xs font-bold text-gray-700">Estado de la sección</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">
                                {seccionForm.is_active !== false ? "Visible en el formulario" : "Oculta — no se renderiza"}
                            </p>
                        </div>
                        <button type="button"
                            onClick={() => setSeccionForm(f => ({ ...f, is_active: f.is_active !== false ? false : true }))}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                seccionForm.is_active !== false
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-gray-200 text-gray-500 border border-gray-200"
                            }`}>
                            {seccionForm.is_active !== false ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                            {seccionForm.is_active !== false ? "Activo" : "Inactivo"}
                        </button>
                    </div>
                </div>
                <div className="p-6 bg-gray-50 border-t border-gray-100 flex gap-3 justify-end">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm text-gray-600 font-medium hover:text-gray-800 transition">
                        Cancelar
                    </button>
                    <Button type="button" onClick={onSaveSeccion}
                        disabled={guardandoSeccion || !seccionForm.titulo.trim()}>
                        <Save size={16} />
                        {guardandoSeccion ? "Guardando..." : seccionEditId ? "Actualizar" : "Crear Sección"}
                    </Button>
                </div>
            </div>

            <UnsavedChangesModal isOpen={showExitConfirm} onConfirm={onClose} onCancel={() => setShowExitConfirm(false)} />
        </div>
    );
}
