import React from "react";

export function Campo({ label, value, icon: Icon }: { label: string; value?: React.ReactNode; icon?: React.ElementType }) {
    if (!value && value !== 0) return null;
    
    const safeValue = typeof value === "object" && value !== null && !React.isValidElement(value)
        ? JSON.stringify(value)
        : value;
    
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{label}</span>
            <div className="flex items-center gap-1.5 text-sm text-gray-800 font-medium">
                {typeof Icon === "function" && <Icon size={13} className="text-gray-400 shrink-0" />}
                <span>{safeValue}</span>
            </div>
        </div>
    );
}

export function Divider({ title }: { title: string }) {
    return (
        <div className="flex items-center gap-3 mt-5 mb-3">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest whitespace-nowrap">{title}</span>
            <div className="flex-1 h-px bg-gray-100" />
        </div>
    );
}


