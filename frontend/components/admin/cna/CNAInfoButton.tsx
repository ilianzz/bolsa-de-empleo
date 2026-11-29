"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import type { CNAInfoContent } from "./cnaModuloInfo";

interface Props {
    info: CNAInfoContent;
    className?: string;
}

export default function CNAInfoButton({ info, className = "" }: Props) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider text-slate-500 border border-gray-200 bg-white hover:border-gray-300 hover:text-slate-700 transition-colors ${className}`}
                aria-label={`Información sobre ${info.titulo}`}
            >
                <Info size={12} />
                Info
            </button>

            <ModalShell
                open={open}
                onClose={() => setOpen(false)}
                title={info.titulo}
                maxWidth="lg"
                footer={
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="px-4 py-2 text-sm font-semibold text-white bg-brand-dark rounded-xl hover:bg-[#004d3a] transition-colors"
                    >
                        Entendido
                    </button>
                }
            >
                <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
                    <section>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            ¿Qué evalúa?
                        </h4>
                        <p>{info.queEvalua}</p>
                    </section>
                    <section>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            ¿De dónde salen los datos?
                        </h4>
                        <p>{info.fuentes}</p>
                    </section>
                    <section>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            Relevancia para acreditación CNA
                        </h4>
                        <p>{info.acreditacion}</p>
                    </section>
                    <section className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            ¿Cómo interpretarlo?
                        </h4>
                        <p>{info.interpretacion}</p>
                    </section>
                </div>
            </ModalShell>
        </>
    );
}
