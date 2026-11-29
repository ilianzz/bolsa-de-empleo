"use client";

import { AlertTriangle } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";

interface UnsavedChangesModalProps {
    isOpen: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    title?: string;
    message?: string;
}

export function UnsavedChangesModal({
    isOpen, onConfirm, onCancel,
    title = "¿Descartar cambios?",
    message = "Tienes cambios sin guardar. ¿Estás seguro de salir?",
}: UnsavedChangesModalProps) {
    return (
        <ModalShell
            open={isOpen}
            onClose={onCancel}
            maxWidth="sm"
            footer={
                <div className="flex justify-end gap-2 w-full">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-xs font-medium text-gray-600 hover:text-gray-800 transition">
                        Cancelar
                    </button>
                    <button type="button" onClick={onConfirm} className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition">
                        Salir sin guardar
                    </button>
                </div>
            }
        >
            <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-amber-50 shrink-0">
                    <AlertTriangle size={20} className="text-amber-500" />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-gray-900">{title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{message}</p>
                </div>
            </div>
        </ModalShell>
    );
}
