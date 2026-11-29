"use client";

import { Trash2 } from "lucide-react";

interface CategoriaDeleteModalProps {
    onClose: () => void;
    onConfirm: () => void;
}

export function CategoriaDeleteModal({ onClose, onConfirm }: CategoriaDeleteModalProps) {
    return (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                <div className="size-12 bg-red-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <Trash2 size={22} className="text-red-600" />
                </div>
                <h3 className="text-center font-bold text-gray-900 mb-2">Eliminar categoría</h3>
                <p className="text-center text-sm text-gray-500 mb-5">
                    Esta acción es irreversible y puede afectar convocatorias asociadas.
                </p>
                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="flex-1 px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg font-medium"
                    >
                        Eliminar
                    </button>
                </div>
            </div>
        </div>
    );
}
