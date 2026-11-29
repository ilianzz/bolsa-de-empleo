"use client";

import { AlertTriangle, Trash2, Info, Loader2 } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";

interface ConfirmActionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "warning" | "info";
    isLoading?: boolean;
}

const variantConfig = {
    danger: {
        icon: Trash2,
        iconBg: "bg-red-100",
        iconColor: "text-red-600",
        confirmBg: "bg-red-600 hover:bg-red-700",
    },
    warning: {
        icon: AlertTriangle,
        iconBg: "bg-amber-100",
        iconColor: "text-amber-600",
        confirmBg: "bg-amber-600 hover:bg-amber-700",
    },
    info: {
        icon: Info,
        iconBg: "bg-blue-100",
        iconColor: "text-blue-600",
        confirmBg: "bg-[#003B2D] hover:bg-[#004d3a]",
    },
};

export default function ConfirmActionModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    variant = "info",
    isLoading = false,
}: ConfirmActionModalProps) {
    const config = variantConfig[variant];
    const Icon = config.icon;

    return (
        <ModalShell
            open={isOpen}
            onClose={onClose}
            title={title}
            maxWidth="md"
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition-colors"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={`flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white ${config.confirmBg} rounded-xl transition-colors shadow-lg disabled:opacity-50`}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Procesando...
                            </>
                        ) : (
                            confirmText
                        )}
                    </button>
                </>
            }
        >
            <div className={`size-12 ${config.iconBg} ${config.iconColor} rounded-full flex items-center justify-center mx-auto mb-4`}>
                <Icon size={24} />
            </div>
            <p className="text-sm text-gray-500 text-center">{description}</p>
        </ModalShell>
    );
}
