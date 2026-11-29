"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface ModalShellProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "6xl" | "7xl" | "8xl";
}

const MAX_WIDTHS: Record<string, string> = {
    sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg",
    xl: "max-w-xl", "2xl": "max-w-2xl", "3xl": "max-w-3xl", "4xl": "max-w-4xl", "6xl": "max-w-6xl", "7xl": "max-w-7xl", "8xl": "max-w-[96rem]",
};

export function ModalShell({ open, onClose, title, children, footer, maxWidth = "lg" }: ModalShellProps) {
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
            panelRef.current?.focus();
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [open, onClose]);

    const handleClose = () => {
        onClose();
    };

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) handleClose();
    };

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            aria-label={title || "Modal"}
        >
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
            <div
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={title || "Modal"}
                className={`relative bg-panel-bg rounded-t-2xl sm:rounded-2xl shadow-xl outline-none ${MAX_WIDTHS[maxWidth]} w-full max-h-[92dvh] sm:max-h-[90dvh] flex flex-col border border-gray-500`}
            >
                {title && (
                    <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-500 shrink-0">
                        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
                        <button type="button" onClick={handleClose}
                            className="p-2 sm:p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
                            <X size={18} />
                        </button>
                    </div>
                )}
                {!title && (
                    <button type="button" onClick={handleClose}
                        className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors z-10">
                        <X size={18} />
                    </button>
                )}
                <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    {children}
                </div>
                {footer && (
                    <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-gray-500 shrink-0">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
