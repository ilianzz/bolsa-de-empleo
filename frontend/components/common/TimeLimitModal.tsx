"use client";

import { Clock, AlertTriangle } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

interface TimeLimitModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function TimeLimitModal({ isOpen, onClose }: TimeLimitModalProps) {
    return (
        <ModalShell
            open={isOpen}
            onClose={onClose}
            title="Ventana de 24h vencida"
            footer={
                <Button type="button" onClick={onClose}>
                    Entendido
                </Button>
            }
        >
            <div className="flex items-start gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                    <Clock size={20} className="text-red-600" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-600">
                        Solo puedes modificar o reemplazar el CV de una postulación dentro de las <strong>24 horas posteriores</strong> a haberla realizado.
                    </p>
                    <div className="flex items-start gap-2 mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                        <p className="text-xs text-amber-800">
                            Si necesitas actualizar tu CV después de este plazo, ponte en contacto con la empresa directamente o con el administrador del sistema.
                        </p>
                    </div>
                </div>
            </div>
        </ModalShell>
    );
}
