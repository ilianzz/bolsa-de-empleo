"use client";

import React from "react";
import Image from "next/image";
import { Briefcase, GraduationCap, Target, DollarSign, Clock, ArrowRight, Bookmark, BookmarkCheck, Share2, X, MapPinIcon, Users } from "lucide-react";
import Link from "next/link";
import { Convocatoria } from "@/lib/types";
import { EmpresaLogo } from "./OfertaCard";
import cloudinaryLoader from "@/lib/cloudinaryLoader";

function Section({ title, icon, content, theme = "gray" }: {
    title: string;
    icon: React.ReactNode;
    content: string;
    theme?: "gray" | "blue";
}) {
    return (
        <section>
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <span className="p-1.5 rounded-lg">{icon}</span>
                {title}
            </h3>
            <div className="pl-7 border-l-2">
                <p className="text-gray-600 leading-relaxed whitespace-pre-wrap text-sm">{content}</p>
            </div>
        </section>
    );
}

function ModalityBadge({ modalidad, t: translate }: { modalidad?: string; t?: (key: string) => string }) {
    if (!modalidad) return null;
    const mapping: Record<string, string> = {
        remoto: "Remoto",
        presencial: "Presencial",
        hibrido: "Híbrido",
        híbrido: "Híbrido",
    };
    const label = mapping[modalidad.toLowerCase()] ?? modalidad.charAt(0).toUpperCase() + modalidad.slice(1).toLowerCase();
    const cls = MODALITY_COLORS[modalidad.toLowerCase()] ?? "bg-gray-100 text-gray-700";
    return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium">{label}</span>;
}

const MODALITY_COLORS: Record<string, string> = {
    remoto: "bg-blue-100 text-blue-700",
    presencial: "bg-gray-100 text-gray-700",
    híbrido: "bg-violet-100 text-violet-700",
    hibrido: "bg-violet-100 text-violet-700",
};

function ContratoBadge({ tipo }: { tipo?: string }) {
    if (!tipo) return null;
    return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">{tipo.replace(/_/g, " ")}</span>;
}

function CategoriaBadge({ nombre }: { nombre?: string }) {
    if (!nombre) return null;
    return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700 border border-purple-200">{nombre}</span>;
}

interface OfertaDetalleContentProps {
    conv: Convocatoria;
    similares: Convocatoria[];
    readOnly?: boolean;
    t: (key: string) => string;
}

export function OfertaDetalleContent({ conv, similares, readOnly, t }: OfertaDetalleContentProps) {
    return (
        <div className="space-y-6">
            {conv.flyer_path && (
                <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-panel-bg">
                    <Image
                        src={conv.flyer_path}
                        alt="Flyer"
                        width={800}
                        height={500}
                        className="w-full h-auto object-contain max-h-[500px]"
                        sizes="(max-width: 768px) 100vw, 600px"
                        loading="lazy"
                        loader={conv.flyer_path.includes("cloudinary") ? cloudinaryLoader : undefined}
                    />
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {conv.salario_visible && (conv.salario_min || conv.salario_max) && (
                    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                        <DollarSign size={20} className="text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider mb-0.5">{"Salario"}</p>
                            <p className="text-emerald-900 font-bold text-sm truncate">
                                {conv.salario_min && conv.salario_max
                                    ? `$${conv.salario_min.toLocaleString('es-CO')} – $${conv.salario_max.toLocaleString('es-CO')}`
                                    : conv.salario_min
                                    ? `$${conv.salario_min.toLocaleString('es-CO')}`
                                    : conv.salario_max
                                    ? `$${conv.salario_max.toLocaleString('es-CO')}`
                                    : ''}
                            </p>
                        </div>
                    </div>
                )}

                {conv.fecha_cierre && (
                    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-orange-50 border border-orange-100">
                        <Clock size={20} className="text-orange-500 shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[10px] text-orange-700 font-bold uppercase tracking-wider mb-0.5">{"Cierre de convocatoria"}</p>
                            <p className="text-orange-900 font-bold text-sm truncate">
                                {new Date(conv.fecha_cierre).toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" })}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <div className="space-y-5">
                <Section title={"Descripción"} icon={<Briefcase size={14} />} content={conv.descripcion} />
                {conv.requisitos && <Section title={"Requisitos"} icon={<GraduationCap size={14} />} content={conv.requisitos} theme="blue" />}
                {conv.funciones && <Section title={"Funciones"} icon={<Target size={14} />} content={conv.funciones} />}
            </div>

            {!readOnly && similares.length > 0 && (
                <div className="pt-4 border-t border-gray-100">
                    <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                        <Briefcase size={14} className="text-gray-400" />
                        {"Empleos similares"}
                    </h3>
                    <div className="space-y-2">
                        {similares.map((s) => (
                            <Link
                                key={s.id}
                                href={`/bolsa-de-empleo?id=${s.id}`}
                                className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-blue-50 transition-colors group"
                            >
                                <EmpresaLogo nombre={s.empresa_nombre} logo={s.empresa_logo} size={36} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-primary-blue transition-colors">{s.titulo}</p>
                                    <p className="text-xs text-gray-500 truncate">{s.empresa_nombre || "Empresa"} · {s.ubicacion}</p>
                                </div>
                                <ArrowRight size={15} className="text-gray-300 group-hover:text-primary-blue shrink-0 transition-colors" />
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export function OfertaSaveButton({ isEgresado, guardado, guardando, onToggle, t }: {
    isEgresado: boolean;
    guardado: boolean;
    guardando: boolean;
    onToggle: () => void;
    t: (key: string) => string;
}) {
    if (isEgresado) {
        return (
            <button
                type="button"
                onClick={onToggle}
                disabled={guardando}
                className="inline-flex items-center gap-2 border px-5 py-2 rounded-full font-semibold text-sm transition-colors"
            >
                {guardando ? (
                    <div className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : guardado ? (
                    <BookmarkCheck size={15} />
                ) : (
                    <Bookmark size={15} />
                )}
                {guardado ? "Guardado" : "Guardar"}
            </button>
        );
    }

    return (
        <Link
            href="/login?rol=egresado"
            className="inline-flex items-center gap-2 border border-gray-500 text-gray-700 px-5 py-2 rounded-full font-semibold text-sm hover:bg-gray-50 transition-colors"
        >
            <Bookmark size={15} />
            {"Guardar"}
        </Link>
    );
}

export { ModalityBadge, ContratoBadge, CategoriaBadge, Section };
