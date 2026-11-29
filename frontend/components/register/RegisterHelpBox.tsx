import React from "react";
import { LucideIcon, Info } from "lucide-react";

interface RegisterHelpBoxProps {
    icon?: LucideIcon;
    title: string;
    content: string;
    variant?: "info" | "warning" | "success";
}

const REGISTER_HELP_VARIANTS = {
    info: "bg-blue-50/50 border-blue-100 text-blue-900 icon-bg-white icon-text-blue-500",
    warning: "bg-amber-50/50 border-amber-100 text-amber-900 icon-bg-white icon-text-amber-500",
    success: "bg-emerald-50/50 border-emerald-100 text-emerald-900 icon-bg-white icon-text-emerald-500"
};

export default function RegisterHelpBox({ icon: Icon = Info, title, content, variant = "info" }: RegisterHelpBoxProps) {
    const currentVariant = REGISTER_HELP_VARIANTS[variant];
    const iconColor = currentVariant.split(" ").pop()?.replace("icon-text-", "text-");

    return (
        <div className={`mt-8 border ${currentVariant.split(" ").slice(0, 2).join(" ")} rounded-3xl p-6 flex gap-4 items-start shadow-sm transition-all hover:shadow-md`}>
            <div className={`bg-white p-3 rounded-2xl shadow-sm shrink-0 border border-gray-100`}>
                <Icon className={`h-6 w-6 ${iconColor}`} />
            </div>
            <div>
                <h4 className="text-sm font-black uppercase tracking-widest">{title}</h4>
                <p className="text-xs mt-1.5 leading-relaxed font-medium opacity-80">
                    {content}
                </p>
            </div>
        </div>
    );
}
