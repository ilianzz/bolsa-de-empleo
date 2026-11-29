"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import EgresadoLayout from "@/components/egresado/EgresadoLayout";
import { egresadoApi } from "@/lib/egresadoApi";
import { Convocatoria } from "@/lib/types";
import { useAuthReady } from "@/lib/useAuthFetch";
import { useEffect } from "react";
import {
    Bookmark,
    MapPinIcon,
    Briefcase,
    Clock,
    Search,
    ChevronRight,
    Trash2,
    Building2,
    DollarSign,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

// Helper para Cloudinary
function getCloudinaryThumb(url?: string, size = 80): string | undefined {
    if (!url) return undefined;
    if (!/res\.cloudinary\.com/i.test(url)) return url;
    return url.replace("/upload/", `/upload/w_${size},h_${size},c_fill,f_auto,q_auto/`);
}

const EMPRESA_LOGO_COLORES = [
    "bg-blue-600", "bg-violet-600", "bg-emerald-600", "bg-rose-600",
    "bg-amber-600", "bg-cyan-600", "bg-fuchsia-600", "bg-teal-600",
];

// Componente logo de empresa (igual que en la bolsa)
function EmpresaLogo({ nombre, logo, size = 44 }: { nombre?: string; logo?: string; size?: number }) {
    const [imgError, setImgError] = useState(false);
    const thumbUrl = getCloudinaryThumb(logo, size * 2);
    const iniciales = nombre?.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "E";
    const color = EMPRESA_LOGO_COLORES[(iniciales.charCodeAt(0) || 0) % EMPRESA_LOGO_COLORES.length];

    useEffect(() => { setImgError(false); }, [logo]);

    if (thumbUrl && !imgError) {
        return (
            <div className="rounded-lg border border-gray-500 overflow-hidden bg-white shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
                <Image src={thumbUrl} alt={nombre ? `Logo ${nombre}` : "Logo empresa"} width={size} height={size} className="object-contain w-full h-full" unoptimized onError={() => setImgError(true)} />
            </div>
        );
    }
    return (
        <div className={`rounded-lg ${color} shrink-0 flex items-center justify-center text-white font-bold`} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-label={nombre ? `Logo ${nombre}` : "Logo empresa"}>
            {iniciales}
        </div>
    );
}

// Tiempo relativo
function tiempoRelativo(fecha?: string): string {
    if (!fecha) return "";
    const diff = Date.now() - new Date(fecha).getTime();
    const dias = Math.floor(diff / 86400000);
    const semanas = Math.floor(dias / 7);
    const meses = Math.floor(dias / 30);
    if (dias < 1) return "hoy";
    if (dias < 7) return `hace ${dias} día${dias !== 1 ? "s" : ""}`;
    if (semanas < 5) return `hace ${semanas} semana${semanas !== 1 ? "s" : ""}`;
    return `hace ${meses} mes${meses !== 1 ? "es" : ""}`;
}

// Card de convocatoria guardada
function GuardadoCard({
    conv,
    onQuitar,
    quitando,
}: {
    conv: Convocatoria & { empresa_logo?: string };
    onQuitar: (id: string) => void;
    quitando: boolean;
}) {
    const relativo = tiempoRelativo(conv.created_at);
    const modalidad = conv.modalidad ? conv.modalidad.charAt(0).toUpperCase() + conv.modalidad.slice(1).toLowerCase() : "";

    return (
        <article className="bg-panel-bg rounded-xl border border-gray-500 p-5 flex gap-4 hover:shadow-md transition-shadow group">
            {/* Logo */}
            <EmpresaLogo nombre={conv.empresa_nombre} logo={conv.empresa_logo} size={52} />

            {/* Info principal */}
            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                        <h2 className="font-semibold text-gray-900 text-base leading-snug line-clamp-1 group-hover:text-primary-blue transition-colors">
                            {conv.titulo}
                        </h2>
                        <p className="text-sm text-gray-600 mt-0.5 flex items-center gap-1.5">
                            <Building2 size={13} className="text-gray-400 shrink-0" />
                            {conv.empresa_nombre || "Empresa Confidencial"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onQuitar(conv.id)}
                        disabled={quitando}
                        className="shrink-0 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Quitar de guardados"
                        aria-label="Quitar de guardados"
                    >
                        {quitando ? (
                            <div className="size-4 border-2 border-red-300 border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <Trash2 size={16} />
                        )}
                    </button>
                </div>

                {/* Badges / meta */}
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                        <MapPinIcon size={12} className="text-gray-400" />
                        {conv.ubicacion}
                    </span>
                    {modalidad && (
                        <span className="flex items-center gap-1">
                            <Briefcase size={12} className="text-gray-400" />
                            {modalidad}
                        </span>
                    )}
                    {conv.tipo_contrato && (
                        <span className="flex items-center gap-1">
                            <Clock size={12} className="text-gray-400" />
                            {conv.tipo_contrato.replace(/_/g, " ")}
                        </span>
                    )}
                    {conv.salario_visible && (conv.salario_min || conv.salario_max) && (
                        <span className="flex items-center gap-1 text-emerald-600 font-medium">
                            <DollarSign size={12} />
                            {conv.salario_min && conv.salario_max
                                ? `${conv.salario_min.toLocaleString('es-CO')} – ${conv.salario_max.toLocaleString('es-CO')}`
                                : conv.salario_min
                                ? conv.salario_min.toLocaleString('es-CO')
                                : conv.salario_max?.toLocaleString('es-CO') ?? ''}
                        </span>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                    <span className="text-xs text-gray-400">{relativo}</span>
                    <Link
                        href={`/dashboard/egresado/convocatorias?id=${conv.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-blue hover:underline"
                    >
                        Ver oferta
                        <ChevronRight size={13} />
                    </Link>
                </div>
            </div>
        </article>
    );
}

// Skeleton card
function SkeletonGuardado() {
    return (
        <div className="bg-white rounded-xl border border-gray-500 p-5 flex gap-4 animate-pulse">
            <div className="size-14 rounded-lg bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="flex gap-3 mt-2">
                    <div className="h-3 bg-gray-200 rounded w-20" />
                    <div className="h-3 bg-gray-200 rounded w-16" />
                    <div className="h-3 bg-gray-200 rounded w-24" />
                </div>
            </div>
        </div>
    );
}

// PÁGINA PRINCIPAL
export default function GuardadosPage() {
    const isReady = useAuthReady();
    const router = useRouter();

    const [convs, setConvs] = useState<(Convocatoria & { empresa_logo?: string })[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [hasMore, setHasMore] = useState(false);
    const [quitandoId, setQuitandoId] = useState<string | null>(null);
    const [busqueda, setBusqueda] = useState("");

    const PAGE_SIZE = 12;

    const cargar = useCallback(async (pg: number, reset = false) => {
        setLoading(true);
        try {
            const res = await egresadoApi.listarGuardados(pg, PAGE_SIZE);
            setConvs(prev => reset ? res.items : [...prev, ...res.items]);
            setTotal(res.total);
            setHasMore(res.items.length === PAGE_SIZE);
        } catch {
            // silencioso
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isReady) return;
        cargar(1, true);
    }, [isReady, cargar]);

    const handleQuitar = async (id: string) => {
        setQuitandoId(id);
        try {
            await egresadoApi.quitarGuardado(id);
            setConvs(prev => prev.filter(c => c.id !== id));
            setTotal(prev => Math.max(0, prev - 1));
        } finally {
            setQuitandoId(null);
        }
    };

    const handleLoadMore = () => {
        const next = page + 1;
        setPage(next);
        cargar(next, false);
    };

    // Filtro local por búsqueda con debounce
    const [busquedaDebounced, setBusquedaDebounced] = useState("");
    useEffect(() => {
        const t = setTimeout(() => setBusquedaDebounced(busqueda), 300);
        return () => clearTimeout(t);
    }, [busqueda]);

    const filtradas = busquedaDebounced.trim()
        ? convs.filter(c =>
            c.titulo.toLowerCase().includes(busquedaDebounced.toLowerCase()) ||
            (c.empresa_nombre?.toLowerCase().includes(busquedaDebounced.toLowerCase())) ||
            (c.ubicacion || "").toLowerCase().includes(busquedaDebounced.toLowerCase())
        )
        : convs;

    return (
        <EgresadoLayout title="Guardados" subtitle="Convocatorias que guardaste para revisar después">

            {/* Header con buscador */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <Bookmark size={22} className="text-primary-blue" />
                    <div>
                        <h1 className="text-xl font-bold text-gray-900">Mis Guardados</h1>
                        <p className="text-sm text-gray-500">
                            {loading ? "Cargando..." : `${total} convocatoria${total !== 1 ? "s" : ""} guardada${total !== 1 ? "s" : ""}`}
                        </p>
                    </div>
                </div>
            </div>

            {/* U3: Filtros lineales */}
            <div className="mb-6">
                <div className="relative w-full sm:w-96">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Buscar por título, empresa o ubicación..."
                        value={busqueda}
                        onChange={e => setBusqueda(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-500 bg-panel-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-blue"
                    />
                </div>
            </div>

            {/* Lista */}
            {loading && convs.length === 0 ? (
                <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, i) => <SkeletonGuardado key={i} />)}
                </div>
            ) : filtradas.length === 0 ? (
                <div className="bg-panel-bg rounded-xl border border-gray-500 flex flex-col items-center justify-center py-20 text-center px-6">
                    <div className="p-5 rounded-2xl bg-gray-50 mb-4">
                        <Bookmark size={36} className="text-gray-300" />
                    </div>
                    <h2 className="text-base font-semibold text-gray-800 mb-1">
                        {busqueda ? "Sin resultados" : "Aún no tienes guardados"}
                    </h2>
                    <p className="text-sm text-gray-500 max-w-xs">
                        {busqueda
                            ? `No se encontraron convocatorias que coincidan con "${busqueda}".`
                            : "Guarda convocatorias desde la Bolsa de Empleo para revisarlas luego."}
                    </p>
                    {!busqueda && (
                        <Link
                            href="/dashboard/egresado/convocatorias"
                            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-primary-blue text-white text-sm font-semibold rounded-lg hover:bg-primary-blue/90 transition-colors"
                        >
                            <Briefcase size={16} />
                            Ir a la Bolsa de Empleo
                        </Link>
                    )}
                </div>
            ) : (
                <>
                    <div className="space-y-4">
                        {filtradas.map(conv => (
                            <GuardadoCard
                                key={conv.id}
                                conv={conv}
                                onQuitar={handleQuitar}
                                quitando={quitandoId === conv.id}
                            />
                        ))}
                    </div>

                    {!busqueda && hasMore && !loading && (
                        <div className="flex justify-center mt-6">
                            <button
                                type="button"
                                onClick={handleLoadMore}
                                className="px-6 py-2.5 border-2 border-primary-blue text-primary-blue font-semibold text-sm rounded-lg hover:bg-blue-50 transition-colors"
                            >
                                Cargar más
                            </button>
                        </div>
                    )}

                    {loading && convs.length > 0 && (
                        <div className="flex justify-center mt-6">
                            <div className="size-6 border-2 border-primary-blue border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}
                </>
            )}
        </EgresadoLayout>
    );
}
