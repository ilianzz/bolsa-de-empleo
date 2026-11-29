"use client";

import { useState } from "react";
import Link from "next/link";
import {
    ArrowRight, Briefcase, CodeXml, Stethoscope, HeartPulse,
    Microscope, Building2, PieChart, Landmark, Store,
    ClipboardList, HardHat, Wrench, GraduationCap, Scale,
    Palette, Users, Activity, Baby, Cpu, Globe, Database,
    Smartphone, FileText, Presentation, TrendingUp, School,
    Backpack, Book, Shovel, Cog, Hammer, Gavel, Handshake,
    Music, Camera, Film, Leaf, Truck, Car, Home, ChevronDown
} from "lucide-react";
import { useCategorias } from "@/hooks/useCategorias";

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
    "Stethoscope": Stethoscope,
    "HeartPulse": HeartPulse,
    "Microscope": Microscope,
    "Activity": Activity,
    "Baby": Baby,
    "Briefcase": Briefcase,
    "Building2": Building2,
    "PieChart": PieChart,
    "Landmark": Landmark,
    "FileText": FileText,
    "Presentation": Presentation,
    "TrendingUp": TrendingUp,
    "CodeXml": CodeXml,
    "Cpu": Cpu,
    "Globe": Globe,
    "Database": Database,
    "Smartphone": Smartphone,
    "Users": Users,
    "Store": Store,
    "ClipboardList": ClipboardList,
    "Handshake": Handshake,
    "HardHat": HardHat,
    "Wrench": Wrench,
    "Shovel": Shovel,
    "Cog": Cog,
    "Hammer": Hammer,
    "GraduationCap": GraduationCap,
    "School": School,
    "Backpack": Backpack,
    "Book": Book,
    "Scale": Scale,
    "Gavel": Gavel,
    "Palette": Palette,
    "Music": Music,
    "Camera": Camera,
    "Film": Film,
    "Leaf": Leaf,
    "Truck": Truck,
    "Car": Car,
    "Home": Home,
};

export default function CategoriesSection() {

    const { categorias, loading } = useCategorias();
    const [showAll, setShowAll] = useState(false);
    const displayCategorias = showAll ? categorias : categorias.slice(0, 6);
    const hasMore = categorias.length > 6;

    if (loading) {
        return (
            <section className="py-20 bg-background">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <div className="h-10 w-80 bg-gray-200 animate-pulse rounded-lg mx-auto mb-4"></div>
                        <div className="h-5 w-96 bg-gray-200 animate-pulse rounded mx-auto"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {["sk-1", "sk-2", "sk-3"].map((skId) => (
                            <div key={skId} className="min-h-[280px] bg-gray-200 animate-pulse rounded-3xl"></div>
                        ))}
                    </div>
                </div>
            </section>
        );
    }
    if (categorias.length === 0) return null;

    return (
        <section className="py-20 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h2 className="text-gray-900 text-3xl md:text-4xl font-extrabold tracking-tight leading-none">
                        Descubre <span className="text-primary-blue">Convocatorias por categoría</span>
                    </h2>
                    <p className="text-gray-500 max-w-2xl mx-auto">
                        {"Encuentra la oportunidad perfecta filtrando por tu área de especialización."}
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-20 pt-10 transition-all duration-500 ease-in-out">
                    {displayCategorias.map((cat) => {
                        const IconComponent = (cat.icono && ICON_MAP[cat.icono]) || ICON_MAP[cat.slug?.toLowerCase()] || Briefcase;

                        return (
                            <div key={cat.id} className="relative group">
                                <div className="bg-panel-bg border-2 border-gray-500 rounded-[32px] p-8 pt-16 text-center transition-all duration-300 hover:border-[#80BF1F] hover:shadow-2xl hover:shadow-[#80BF1F]/10 flex flex-col items-center min-h-[220px] justify-between">

                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 size-20 bg-panel-bg border-2 border-gray-500 rounded-full flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:border-[#80BF1F]">
                                        <div
                                            className="size-14 rounded-full flex items-center justify-center text-white"
                                            style={{ backgroundColor: cat.color || "#80BF1F" }}
                                        >
                                            <IconComponent size={28} strokeWidth={2.5} />
                                        </div>
                                    </div>

                                    <h3 className="text-2xl font-bold text-gray-900 mb-6 px-4 leading-tight">
                                        {cat.nombre}
                                    </h3>

                                    <Link
                                        href={`/bolsa-de-empleo?categoria=${cat.id}`}
                                        className="inline-flex items-center gap-2 bg-primary-blue text-white text-sm font-bold px-8 py-3 rounded-xl hover:bg-primary-green transition-all duration-300 shadow-lg shadow-primary-blue/10 hover:shadow-primary-green/30"
                                        aria-label={"Ir a ofertas"}
                                    >
                                        {"Ir a ofertas"} <ArrowRight size={18} />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {hasMore && (
                    <div className="mt-16 flex justify-center">
                        <button
                            type="button"
                            onClick={() => setShowAll(!showAll)}
                            className="cursor-pointer group flex flex-col items-center gap-3 transition-all active:scale-95"
                        >
                            <span className="text-sm font-black uppercase tracking-[0.2em] text-gray-500 group-hover:text-primary-blue transition-colors">
                                {showAll ? "Ver Menos" : "Ver Más"}
                            </span>
                            <div className={`p-4 rounded-full bg-background dark:bg-[#1e2d3d] border border-gray-500 shadow-sm group-hover:bg-primary-blue group-hover:text-white transition-all duration-300 ${showAll ? "rotate-180" : "animate-bounce"}`}>
                                <ChevronDown size={24} />
                            </div>
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}
