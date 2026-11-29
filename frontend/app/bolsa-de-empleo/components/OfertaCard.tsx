import React from "react";
import Image from "next/image";
import { Convocatoria } from "@/lib/types";
import { Bookmark, BookmarkCheck, DollarSign, Clock, Briefcase, Users } from "lucide-react";

interface OfertaCardProps {
    conv: Convocatoria;
    isSelected: boolean;
    onClick: () => void;
    viewMode?: 'list' | 'grid';
    isGuardado?: boolean;
    onToggleGuardar?: (id: string, guardar: boolean) => void;
}

function tiempoRelativo(fecha?: string, t?: (key: string, opts?: Record<string, string | number | Date>) => string): string {
    if (!fecha || !t) return "";
    const diff = Date.now() - new Date(fecha).getTime();
    const minutos = Math.floor(diff / 60000);
    const horas = Math.floor(diff / 3600000);
    const dias = Math.floor(diff / 86400000);
    if (minutos < 60) return t("agoMinutes", { count: minutos });
    if (horas < 24) return t("agoHours", { count: horas });
    return t("agoDays", { count: dias });
}

const t = (key: string, opts?: Record<string, string | number | Date>) => {
    const map: Record<string, string> = {
        "agoMinutes": "hace {count} min",
        "agoHours": "hace {count} h",
        "agoDays": "hace {count} días",
        "closes": "Cierra el {date}",
        "vacancyCount": "{count} vacante(s)",
        "company": "Empresa",
        "save": "Guardar",
        "bookmark": "Guardar convocatoria",
        "bookmarkRemove": "Quitar de guardados",
        "remote": "Remoto",
        "onsite": "Presencial",
        "hybrid": "Híbrido"
    };
    let str = map[key] || key;
    if (opts) {
        for (const [k,v] of Object.entries(opts)) {
            str = str.replace(`{${k}}`, String(v));
        }
    }
    return str;
};

function getCloudinaryThumb(url?: string, size = 80): string | undefined {
    if (!url) return undefined;
    if (!/res\.cloudinary\.com/i.test(url)) return url;
    return url.replace("/upload/", `/upload/w_${size},h_${size},c_fill,f_auto,q_auto/`);
}

const EMPRESA_LOGO_COLORES = [
    "bg-blue-600", "bg-violet-600", "bg-emerald-600", "bg-rose-600",
    "bg-amber-600", "bg-cyan-600", "bg-fuchsia-600", "bg-teal-600",
];

function EmpresaLogo({ nombre, logo, size = 48 }: { nombre?: string; logo?: string; size?: number }) {
    const [imgError, setImgError] = React.useState(false);
    const thumbUrl = getCloudinaryThumb(logo, size * 2);
    const iniciales = nombre
        ? nombre.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase()
        : "E";

    const colorIdx = (iniciales.charCodeAt(0) || 0) % EMPRESA_LOGO_COLORES.length;
    const color = EMPRESA_LOGO_COLORES[colorIdx];

    React.useEffect(() => {
        setImgError(false);
    }, [logo]);

    if (thumbUrl && !imgError) {
        return (
            <div
                className="rounded-lg border border-gray-200 overflow-hidden bg-white shrink-0 flex items-center justify-center"
                style={{ width: size, height: size }}
            >
                <Image
                    src={thumbUrl}
                    alt={nombre ? `Logo ${nombre}` : "Logo empresa"}
                    width={size}
                    height={size}
                    className="object-contain w-full h-full"
                    unoptimized
                    onError={() => setImgError(true)}
                />
            </div>
        );
    }

    return (
        <div
            className={`rounded-lg ${color} shrink-0 flex items-center justify-center text-white font-bold`}
            style={{ width: size, height: size, fontSize: size * 0.38 }}
            aria-label={nombre ? `Logo ${nombre}` : "Logo empresa"}
        >
            {iniciales}
        </div>
    );
}

function QuickViewTooltip({ conv, t: translate }: { conv: Convocatoria; t: (key: string, opts?: Record<string, string | number | Date>) => string }) {
    const hasInfo = (conv.salario_visible && (conv.salario_min || conv.salario_max)) || conv.fecha_cierre || conv.tipo_contrato || conv.vacantes > 0;
    if (!hasInfo) return null;

    return (
        <div className="absolute left-2 right-2 top-full mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
            <div className="bg-blue-uniputumayo text-white text-xs rounded-lg p-2.5 shadow-xl space-y-1.5">
                {conv.salario_visible && (conv.salario_min || conv.salario_max) && (
                    <div className="flex items-center gap-1.5">
                        <DollarSign size={11} className="text-emerald-400 shrink-0" />
                        <span>{conv.salario_min ? `$ ${conv.salario_min.toLocaleString('es-CO')}` : ''} {conv.salario_max ? `- $ ${conv.salario_max.toLocaleString('es-CO')}` : ''}</span>
                    </div>
                )}
                {conv.fecha_cierre && (
                    <div className="flex items-center gap-1.5">
                        <Clock size={11} className="text-orange-400 shrink-0" />
                        <span>{translate("closes", { date: new Date(conv.fecha_cierre).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) })}</span>
                    </div>
                )}
                {conv.tipo_contrato && (
                    <div className="flex items-center gap-1.5">
                        <Briefcase size={11} className="text-blue-400 shrink-0" />
                        <span className="capitalize">{conv.tipo_contrato.replace(/_/g, ' ')}</span>
                    </div>
                )}
                {conv.vacantes > 0 && (
                    <div className="flex items-center gap-1.5">
                        <Users size={11} className="text-green-400 shrink-0" />
                        <span>{translate("vacancyCount", { count: conv.vacantes })}</span>
                    </div>
                )}
            </div>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 size-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900" />
        </div>
    );
}

const OfertaCardComponent = ({ conv, isSelected, onClick, viewMode = 'list', isGuardado = false, onToggleGuardar }: OfertaCardProps) => {
    const relativo = tiempoRelativo(conv.created_at, t);
    const modalidadLabel = conv.modalidad
        ? conv.modalidad.charAt(0).toUpperCase() + conv.modalidad.slice(1).toLowerCase()
        : "";

    const handleGuardarClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onToggleGuardar) {
            onToggleGuardar(conv.id, !isGuardado);
        }
    };

    if (viewMode === 'grid') {
        return (
            <button type="button"
                onClick={onClick}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
                aria-pressed={isSelected}
                aria-label={conv.titulo}
                className="p-5 cursor-pointer rounded-2xl border transition-all duration-300 outline-none relative group"
            >
                <QuickViewTooltip conv={conv} t={t} />

                {onToggleGuardar && (
                    <div
                        role="button"
                        tabIndex={0}
                        onClick={handleGuardarClick}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleGuardarClick(e as unknown as React.MouseEvent); } }}
                        className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer z-10"
                        aria-label={isGuardado ? "Quitar de guardados" : "Guardar"}
                    >
                        {isGuardado ? (
                            <BookmarkCheck size={18} className="text-[#F5A623] fill-[#F5A623]" />
                        ) : (
                            <Bookmark size={18} className="text-gray-400 hover:text-[#F5A623]" />
                        )}
                    </div>
                )}
                <div className="flex items-start gap-3 mb-3">
                    <EmpresaLogo nombre={conv.empresa_nombre} logo={conv.empresa_logo} size={44} />
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm line-clamp-2 leading-snug mb-0.5">
                            {conv.titulo}
                        </h3>
                        <p className="text-xs text-gray-600 truncate">{conv.empresa_nombre || "Empresa"}</p>
                    </div>
                </div>
                <div className="text-xs text-gray-500 space-y-0.5">
                    <p>{conv.ubicacion} {modalidadLabel}</p>
                    {relativo && <p className="text-gray-400">{relativo}</p>}
                </div>
            </button>
        );
    }

    return (
        <button type="button"
            onClick={onClick}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
            aria-pressed={isSelected}
            aria-label={conv.titulo}
            className="w-full flex gap-3 px-5 py-4 cursor-pointer transition-all duration-200 outline-none border-l-[3px] border-b border-b-gray-50 relative group text-left"
        >
            <QuickViewTooltip conv={conv} t={t} />

            <EmpresaLogo nombre={conv.empresa_nombre} logo={conv.empresa_logo} size={48} />

            <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold leading-snug line-clamp-1 mb-0.5 transition-colors">
                    {conv.titulo}
                </h3>
                <p className="text-xs text-gray-700 truncate mb-1">
                    {conv.empresa_nombre || "Empresa"}
                </p>
                <p className="text-xs text-gray-500 truncate">
                    {conv.ubicacion}
                    {modalidadLabel && ` ${modalidadLabel}`}
                    {conv.total_postulaciones !== undefined && ` ${conv.total_postulaciones} postulantes`}
                </p>
                {relativo && (
                    <p className="text-[11px] text-gray-400 mt-1">{relativo}</p>
                )}
            </div>

            {onToggleGuardar && (
                <div
                    role="button"
                    tabIndex={0}
                    onClick={handleGuardarClick}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleGuardarClick(e as unknown as React.MouseEvent); } }}
                    className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer z-10"
                    aria-label={isGuardado ? "Quitar de guardados" : "Guardar"}
                >
                    {isGuardado ? (
                        <BookmarkCheck size={18} className="text-[#F5A623] fill-[#F5A623]" />
                    ) : (
                        <Bookmark size={18} className="text-gray-400 hover:text-[#F5A623]" />
                    )}
                </div>
            )}
        </button>
    );
}

export const OfertaCard = React.memo(OfertaCardComponent);

export { EmpresaLogo };
