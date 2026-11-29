"use client";

// IMPORTACIONES
import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import { EgresadoAdminItem } from "@/lib/adminApi";

// INTERFAZ
interface DeleteEgresadoModalProps {
    egresado: EgresadoAdminItem;
    onClose: () => void;
    onConfirm: (numeroDocumento: string) => void;
    procesando: boolean;
}

// COMPONENTE PRINCIPAL
export function DeleteEgresadoModal({ egresado, onClose, onConfirm, procesando }: DeleteEgresadoModalProps) {
    const [confirmInput, setConfirmInput] = useState("");

    return (
        <ModalShell
            open={true}
            onClose={onClose}
            maxWidth="md"
            footer={
                <div className="flex gap-3 justify-end w-full">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={procesando}
                        className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => onConfirm(confirmInput)}
                        disabled={confirmInput.trim() !== egresado.numero_documento || procesando}
                        className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:hover:bg-red-600 rounded-xl transition shadow-sm"
                    >
                        {procesando ? "Eliminando..." : "Sí, eliminar definitivamente"}
                    </button>
                </div>
            }
        >
            <div className="flex items-start gap-4 mb-4">
                <div className="bg-red-100 p-3 rounded-full text-red-600 shrink-0">
                    <AlertTriangle size={24} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-gray-900">Eliminar Egresado</h3>
                    <p className="text-sm text-gray-500 mt-1">
                        Estás a punto de eliminar al egresado de la base de datos:
                    </p>
                    <div className="mt-2 text-base text-gray-800 font-semibold bg-gray-50 p-2 rounded-lg border border-gray-100">
                        {egresado.nombre} {egresado.apellido}
                    </div>
                    <p className="text-sm text-red-600 font-medium mt-2">
                        Esta acción es permanente y no se puede deshacer.
                    </p>
                </div>
            </div>
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <label htmlFor="confirmDocumento" className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Para confirmar, escribe el número de documento ({egresado.numero_documento}):
                </label>
                <input
                    id="confirmDocumento"
                    type="text"
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="Escribe el documento aquí..."
                    className="w-full px-3 py-2 border border-gray-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-colors"
                />
            </div>
        </ModalShell>
    );
}
