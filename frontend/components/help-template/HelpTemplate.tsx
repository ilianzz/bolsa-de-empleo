"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, LucideIcon, ChevronRight } from "lucide-react";

interface HelpStep {
    title: string;
    description: string | React.ReactNode;
}

interface HelpTemplateProps {
    title: string;
    description: string;
    icon: LucideIcon;
    steps: HelpStep[];
    importantNote?: string;
    nextHelp?: {
        title: string;
        href: string;
    };
}

export default function HelpTemplate({
    title,
    description,
    icon: Icon,
    steps,
    importantNote,
    nextHelp,
}: HelpTemplateProps) {

    return (
        <div className="bg-panel-bg min-h-screen">
            <div className="bg-gradient-to-r from-primary-blue to-primary-dark pt-20 pb-32 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-10 -mr-10 opacity-10 pointer-events-none">
                    <Icon size={320} />
                </div>

                <div className="max-w-4xl mx-auto relative z-10">
                    <Link
                        href="/"
                        className="inline-flex items-center text-white/80 hover:text-white mb-8 transition-colors text-sm font-medium group"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                        {"Volver al Inicio"}
                    </Link>

                    <div className="flex flex-col md:flex-row md:items-center gap-6">
                        <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 w-fit shrink-0">
                            <Icon size={40} className="text-primary-orange" />
                        </div>
                        <div>
                            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3">
                                {title}
                            </h1>
                            <p className="text-lg md:text-xl text-white/80 max-w-2xl leading-relaxed">
                                {description}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-20 pb-24">
                <div className="bg-panel-bg rounded-[2.5rem] shadow-2xl shadow-blue-900/10 p-8 md:p-12 border border-gray-500">
                    <div className="space-y-12">
                        {steps.map((step, index) => (
                            <div key={step.title} className="flex gap-6 group">
                                <div className="shrink-0 relative">
                                    <div className="flex items-center justify-center h-12 w-12 rounded-2xl bg-primary-orange/10 text-primary-orange font-bold text-xl border border-primary-orange/20 transition-all group-hover:bg-primary-orange group-hover:text-white group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-primary-orange/20">
                                        {index + 1}
                                    </div>
                                    {index !== steps.length - 1 && (
                                        <div className="absolute top-14 bottom-[-48px] left-1/2 w-0.5 bg-gray-100 -translate-x-1/2" />
                                    )}
                                </div>
                                <div className="pt-1">
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                                        {step.title}
                                    </h3>
                                    <p className="text-gray-600 leading-relaxed text-lg">
                                        {step.description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {importantNote && (
                        <div className="mt-16 bg-blue-50/50 rounded-2xl p-6 border border-blue-100 flex gap-4">
                            <div className="shrink-0 pt-1">
                                <CheckCircle2 className="h-6 w-6 text-primary-blue" />
                            </div>
                            <div>
                                <h4 className="font-bold text-primary-blue mb-1 uppercase tracking-wider text-xs">{"A tener en cuenta"}</h4>
                                <p className="text-gray-700 leading-relaxed italic">
                                    &ldquo;{importantNote}&rdquo;
                                </p>
                            </div>
                        </div>
                    )}

                    {nextHelp && (
                        <div className="mt-12 pt-8 border-t border-gray-100 flex justify-end">
                            <Link
                                href={nextHelp.href}
                                className="flex items-center gap-2 text-primary-orange font-bold hover:gap-4 transition-all"
                            >
                                Siguiente: {nextHelp.title}
                                <ChevronRight size={20} />
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
