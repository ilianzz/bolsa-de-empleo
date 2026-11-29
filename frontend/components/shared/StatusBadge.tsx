"use client";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
    pendiente: { label: "Pendiente", className: "bg-amber-50 text-amber-700" },
    aceptado: { label: "Aceptado", className: "bg-emerald-50 text-emerald-700" },
    aprobado: { label: "Aprobado", className: "bg-emerald-50 text-emerald-700" },
    aprobada: { label: "Aprobada", className: "bg-emerald-50 text-emerald-700" },
    rechazado: { label: "Rechazado", className: "bg-red-50 text-red-700" },
    rechazada: { label: "Rechazada", className: "bg-red-50 text-red-700" },
    cerrada: { label: "Cerrada", className: "bg-gray-100 text-gray-700" },
    rechazado_egresado: { label: "Rechazado", className: "bg-red-50 text-red-700" },
    activo: { label: "Activo", className: "bg-blue-50 text-blue-700" },
    finalizado: { label: "Finalizado", className: "bg-slate-100 text-slate-600" },
    expirado: { label: "Expirado", className: "bg-gray-100 text-gray-500" },
    cancelado: { label: "Cancelado", className: "bg-gray-100 text-gray-500" },
    suspendida: { label: "Suspendida", className: "bg-gray-100 text-gray-500" },
    tiene_cuenta: { label: "Cuenta", className: "bg-emerald-50 text-emerald-700" },
    sin_cuenta: { label: "Sin cuenta", className: "bg-gray-50 text-gray-400" },
    cuenta_activa: { label: "Activa", className: "bg-emerald-50 text-emerald-700" },
    cuenta_inactiva: { label: "Inactiva", className: "bg-amber-50 text-amber-700" },
    cuenta_sin_verificar: { label: "Sin verificar", className: "bg-red-50 text-red-700" },
    cuenta_eliminada: { label: "Eliminada", className: "bg-gray-100 text-gray-500" },
    inactivo: { label: "Inactivo", className: "bg-red-50 text-red-700" },
};

interface StatusBadgeProps {
    status: string;
    label?: string;
    className?: string;
}

export function StatusBadge({ status, label, className = "" }: StatusBadgeProps) {
    const config = STATUS_CONFIG[status] ?? { label: status, className: "bg-gray-100 text-gray-500" };
    return (
        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className} ${className}`}>
            {label ?? config.label}
        </span>
    );
}
