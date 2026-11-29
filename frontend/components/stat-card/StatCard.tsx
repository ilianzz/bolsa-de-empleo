// IMPORTACIONES
import { ReactNode, ElementType } from "react";

// INTERFACES
interface StatCardProps {
    label?: string;
    value: number | string;
    icon: ReactNode | ElementType;
    color: string;
    bg?: string;
    title?: string; // Compatibilidad con admin y empresa (empresa usa title)
    description?: string; // Para empresa dashboard
}

// COMPONENTE STAT CARD
export function StatCard({ label, title, value, icon, color, bg, description }: StatCardProps) {
    // Normalizar props: admin usa label/bg, empresa usa title/description/color directo
    const displayTitle = title || label;
    const Icon = icon as ElementType; // Lucide icon component or ReactNode

    // Estilo Admin (tiene bg prop)
    if (bg) {
        return (
            <div className="bg-panel-bg rounded-xl border border-gray-500 p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
                <div className={`size-12 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                    <div className={color}>{typeof icon === 'function' ? <Icon /> : icon}</div>
                </div>
                <div>
                    <p className="text-xs text-gray-500 font-medium">{displayTitle}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
                </div>
            </div>
        );
    }

    // Estilo Empresa (color prop es clase de bg, icon es componente)
    return (
        <div className="bg-panel-bg rounded-xl shadow-sm border border-gray-500 p-6 flex items-center gap-4">
            <div className={`p-3 rounded-lg ${color} bg-opacity-10 text-white shrink-0`}>
                {/* @ts-ignore */}
                <Icon size={24} className="text-white" />
            </div>
            <div>
                <p className="text-gray-500 text-sm">{displayTitle}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                {description && <p className="text-xs text-gray-400 mt-1">{description}</p>}
            </div>
        </div>
    );
}
