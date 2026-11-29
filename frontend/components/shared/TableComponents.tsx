"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginatedData {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
}

interface PaginacionProps {
    data: PaginatedData;
    page: number;
    onPageChange: (p: number) => void;
    totalLabel?: string;
}

export function Paginacion({ data, page, onPageChange, totalLabel }: PaginacionProps) {
    const totalPages = data.total_pages || Math.ceil(data.total / (data.page_size || 15));
    if (totalPages <= 1) return null;

    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(1, page - delta); i <= Math.min(totalPages, page + delta); i++) {
        range.push(i);
    }
    const showFirst = range[0] > 1;
    const showLast = range[range.length - 1] < totalPages;

    return (
        <div className="flex items-center justify-between px-5 py-3 bg-surface-strong border-t border-gray-200 flex-wrap gap-2">
            <p className="text-xs text-gray-500">
                {totalLabel ? `${totalLabel}: ` : ""}{data.total.toLocaleString()} registros
                {" · "}Pág. {data.page} de {totalPages}
            </p>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => onPageChange(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-white transition"
                >
                    <ChevronLeft size={12} /> Ant.
                </button>
                {showFirst && (
                    <>
                        <button type="button" onClick={() => onPageChange(1)} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 hover:bg-white transition">1</button>
                        {range[0] > 2 && <span className="text-gray-400 text-xs px-1">…</span>}
                    </>
                )}
                {range.map((p) => (
                    <button
                        type="button"
                        key={`page-${p}`}
                        onClick={() => onPageChange(p)}
                        className={`px-3 py-1.5 text-xs rounded-lg border transition ${p === page ? "bg-brand-dark text-white border-brand-dark" : "border-gray-200 hover:bg-white text-gray-600"}`}
                    >
                        {p}
                    </button>
                ))}
                {showLast && (
                    <>
                        {range[range.length - 1] < totalPages - 1 && <span className="text-gray-400 text-xs px-1">…</span>}
                        <button type="button" onClick={() => onPageChange(totalPages)} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 hover:bg-white transition">{totalPages}</button>
                    </>
                )}
                <button
                    type="button"
                    onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-white transition"
                >
                    Sig. <ChevronRight size={12} />
                </button>
            </div>
        </div>
    );
}

interface SkeletonRowsProps {
    rows?: number;
    columns: number;
}

export function SkeletonRows({ rows = 8, columns }: SkeletonRowsProps) {
    return (
        <>
            {Array.from({ length: rows }).map((_, idx) => (
                <tr key={`sk-${idx}`} className="border-b border-gray-500">
                    {Array.from({ length: columns }).map((__, c) => (
                        <td key={`sk-${idx}-${c}`} className="px-3 py-3">
                            <div className="h-3 bg-gray-100 rounded animate-pulse" />
                        </td>
                    ))}
                </tr>
            ))}
        </>
    );
}

interface EmptyTableRowProps {
    colSpan: number;
    message?: string;
    icon?: React.ReactNode;
    action?: React.ReactNode;
}

export function EmptyTableRow({ colSpan, message = "No se encontraron registros.", icon, action }: EmptyTableRowProps) {
    return (
        <tr>
            <td colSpan={colSpan} className="px-5 py-14">
                <div className="flex flex-col items-center justify-center w-full mx-auto max-w-lg">
                    {icon && <div className="flex justify-center mb-2 text-gray-200 w-full">{icon}</div>}
                    <p className="text-gray-400 text-sm text-center">{message}</p>
                    {action && <div className="mt-2 flex justify-center w-full">{action}</div>}
                </div>
            </td>
        </tr>
    );
}

export function TableContainer({ children, heightClass = "lg:h-[calc(100dvh-220px)] max-lg:h-[calc(100dvh-260px)] min-h-[400px]" }: { children: React.ReactNode; heightClass?: string }) {
    return (
        <div className={`bg-panel-bg rounded-xl border border-gray-500 shadow-sm flex flex-col overflow-hidden ${heightClass}`}>
            {children}
        </div>
    );
}

export const virtuosoTableComponents = {
    Scroller: React.forwardRef<HTMLDivElement, any>(({ style, ...props }, ref) => (
        <div {...props} ref={ref} className="overflow-auto flex-grow relative" style={style} />
    )),
    Table: (props: any) => (
        <table {...props} className="w-full text-[11px] border-separate border-spacing-0" style={{ tableLayout: 'fixed' }} />
    ),
    TableHead: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
        <thead ref={ref} {...props} className="sticky top-0 z-10 bg-surface-strong" />
    )),
    TableBody: React.forwardRef<HTMLTableSectionElement, any>((props, ref) => (
        <tbody {...props} ref={ref} className="divide-y divide-gray-100" />
    )),
    TableRow: (props: any) => (
        <tr {...props} className="hover:bg-blue-50/30 transition-colors border-b border-gray-500" />
    ),
};

export const HEADER_CLASS = "text-left px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide bg-surface-strong border-b border-gray-500";
export const HEADER_CLASS_CENTER = "text-center px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide bg-surface-strong border-b border-gray-500";
export const HEADER_CLASS_RIGHT = "text-right px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide bg-surface-strong border-b border-gray-500";
export const CELL_CLASS = "px-3 py-2.5 text-xs border-b border-gray-500";
export const CELL_CLASS_CENTER = "px-3 py-2.5 text-xs text-center border-b border-gray-500";
