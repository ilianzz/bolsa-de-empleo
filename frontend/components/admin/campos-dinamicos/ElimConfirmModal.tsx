// IMPORTACIONES
import { AlertTriangle, Trash2 } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";

// INTERFAZ
interface ElimConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    message?: string;
}

// COMPONENTE PRINCIPAL
export default function ElimConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title = "¿Eliminar campo?",
    message = "Esta acción no se puede deshacer y el campo se ocultará de todos los formularios de registro."
}: ElimConfirmModalProps) {
    return (
        <ModalShell
            open={isOpen}
            onClose={onClose}
            title={title}
            maxWidth="sm"
            footer={
                <div className="flex gap-3 w-full">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-100 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                    >
                        <Trash2 size={16} /> Sí, Eliminar
                    </button>
                </div>
            }
        >
            <div className="size-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle size={24} />
            </div>
            <p className="text-sm text-gray-500 text-center">{message}</p>
        </ModalShell>
    );
}
