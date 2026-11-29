"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
    Search, ChevronDown, LogOut, Menu, X, User, Settings, FileUser,
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { getNavItems, getRoleLabel, getUserInitial, navItemClasses } from "@/components/navbar/dashboard-nav";
import { useThemePreferences, SettingsSwitch } from "@/context/ThemeContext";
interface TopBarProps {
    userRole: string;
    title?: string;
    subtitle?: string;
    counts?: Record<string, number>;
    unacknowledgedBadges?: Set<string>;
    acknowledgeBadge?: (badgeKey: string) => void;
}

export default function TopBar({ userRole: role, title, subtitle, counts = {}, unacknowledgedBadges, acknowledgeBadge }: TopBarProps) {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const { theme, toggleTheme, mounted } = useThemePreferences();
    const t = (key: string) => {
        const map: Record<string, string> = {
            "loading": "Cargando...",
            "error": "Error",
            "retry": "Intentar de nuevo",
            "noData": "No hay datos disponibles",
            "save": "Guardar",
            "saved": "Guardado",
            "close": "Cerrar",
            "search": "Buscar",
            "searchPlaceholder": "Buscar...",
            "back": "Volver",
            "next": "Siguiente",
            "showMore": "Ver Más",
            "showLess": "Ver Menos",
            "darkMode": "Modo Oscuro",
            "darkModeOn": "Activar modo oscuro",
            "darkModeOff": "Desactivar modo oscuro",
            "logout": "Cerrar Sesión",
            "myPanel": "Mi Panel",
            "myProfile": "Mi Perfil",
            "myInfo": "Mi información",
            "home": "Inicio",
            "copyLink": "Link copiado",
            "openMenu": "Abrir menú",
            "closeMenu": "Cerrar menú",
            "previous": "Anterior",
            "next_aria": "Siguiente"
        };
        return map[key] || key;
    };
    const dt = (key: string) => {
        const map: Record<string, string> = {
            "brand": "UniPutumayo",
            "openMenu": "Abrir menú",
            "closeMenu": "Cerrar menú",
            "goHome": "Ir a Inicio",
            "dashboard": "Dashboard",
            "graduates": "Egresados",
            "jobs": "Convocatorias",
            "companies": "Empresas",
            "contracts": "Contratos",
            "careers": "Carreras",
            "categories": "Categorías",
            "fields": "Campos",
            "fieldGraduates": "Egresados",
            "fieldCompanies": "Empresas",
            "fieldJobs": "Convocatorias",
            "surveys": "Encuestas",
            "surveyGraduates": "Encuesta egresados",
            "surveyCompanies": "Encuesta empresas",
            "requests": "Solicitudes",
            "cnaReports": "Reportes CNA",
            "performance": "Rendimiento",
            "surveyMeter": "Medidor de Encuestas",
            "content": "Contenido",
            "carousel": "Carrusel",
            "videos": "Videos",
            "activityLogs": "Logs de Actividad",
            "documentation": "Documentaciones",
            "myInfo": "Mi Info",
            "myPublicProfile": "Mi Perfil Público",
            "profile": "Perfil",
            "applications": "Postulaciones",
            "saved": "Guardados",
            "admin": "Administrador",
            "graduate": "Egresado",
            "company": "Empresa",
            "consultant": "Consultor"
        };
        return map[key] || key;
    };
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const userMenuRef = useRef<HTMLDivElement>(null);

    useScrollLock(mobileOpen);
    const drawerRef = useFocusTrap(mobileOpen);
    const touchRef = useRef({ startY: 0 });

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        touchRef.current.startY = e.touches[0].clientY;
    }, []);

    const handleTouchEnd = useCallback((e: React.TouchEvent) => {
        const diff = e.changedTouches[0].clientY - touchRef.current.startY;
        if (diff > 80) setMobileOpen(false);
    }, []);

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            setMobileOpen(false);
            setUserMenuOpen(false);
        });
        return () => cancelAnimationFrame(frame);
    }, [pathname]);

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
                setUserMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const navItems = getNavItems(role, dt);
    const roleLabel = getRoleLabel(role, dt);

    const isActive = (href: string, exact?: boolean) => {
        if (exact) return pathname === href;
        return pathname.startsWith(href);
    };

    return (
        <>
            <header className="sticky top-0 z-40 bg-background border-b border-gray-500 shadow-sm">
                <div className="grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-5">
                    <div className="min-w-0 flex items-center justify-center gap-4 px-2">
                        {(title || subtitle) && (
                            <div className="hidden xl:flex min-w-0 max-w-2xl flex-col text-center">
                                {title && <p className="truncate text-sm font-semibold text-foreground">{title}</p>}
                                {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-self-end gap-2">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(!searchOpen)}
                            className="md:hidden p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-(--nav-hover-bg)"
                            aria-label={"Buscar"}
                        >
                            <Search size={18} />
                        </button>

                        <div className="relative" ref={userMenuRef}>
                            <button
                                type="button"
                                onClick={() => setUserMenuOpen(!userMenuOpen)}
                                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-(--nav-hover-bg) transition-colors"
                            >
                                <div className="size-8 rounded-full bg-[#F5A623] flex items-center justify-center text-white text-sm font-bold shrink-0">
                                    {getUserInitial(user)}
                                </div>
                                <div className="hidden sm:block text-left">
                                    <p className="text-xs font-semibold text-foreground leading-tight truncate max-w-28">
                                        {user?.nombre || user?.email}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground leading-tight">{roleLabel}</p>
                                </div>
                                <ChevronDown size={14} className={`text-muted-foreground transition-transform ${userMenuOpen ? "rotate-180" : ""}`} />
                            </button>

                            {userMenuOpen && (
                                <div className="absolute right-0 mt-2 w-56 bg-panel-bg border border-gray-500 rounded-xl shadow-lg py-2 z-50">
                                    <div className="px-4 py-3 border-b border-gray-500">
                                        <p className="text-xs font-semibold text-foreground">{user?.nombre || user?.email}</p>
                                        <p className="text-[10px] text-muted-foreground">{user?.email}</p>
                                        <span className="mt-1 inline-block text-[10px] px-2 py-0.5 rounded-full bg-accent/15 text-accent font-bold uppercase">
                                            {roleLabel}
                                        </span>
                                    </div>
                                    <Link
                                        href={`/dashboard/${role}/${role === "egresado" ? "mi-informacion" : "perfil"}`}
                                        onClick={() => setUserMenuOpen(false)}
                                        className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-(--nav-hover-bg) transition-colors"
                                    >
                                        <User size={15} /> {"Mi información"}
                                    </Link>
                                    {mounted && (
                                        <div className="flex items-center justify-between px-4 py-2 hover:bg-(--nav-hover-bg) transition-colors border-t border-gray-500">
                                            <div className="flex items-center gap-2">
                                                <Settings size={15} className="text-muted-foreground" />
                                                <span className="text-sm text-foreground">{"Modo Oscuro"}</span>
                                            </div>
                                            <SettingsSwitch
                                                checked={theme === "dark"}
                                                onChange={toggleTheme}
                                                label={theme === "dark" ? "Desactivar modo oscuro" : "Activar modo oscuro"}
                                            />
                                        </div>
                                    )}
                                    <div className="border-t border-gray-500 my-1" />
                                    <button
                                        type="button"
                                        onClick={() => { logout(); setUserMenuOpen(false); }}
                                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                                    >
                                        <LogOut size={15} /> {"Cerrar Sesión"}
                                    </button>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="lg:hidden p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-(--nav-hover-bg)"
                            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
                        >
                            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                    </div>
                </div>

                {searchOpen && (
                    <div className="md:hidden px-3 pb-3">
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder={"Buscar..."}
                                className="w-full pl-9 pr-3 py-2 text-sm bg-surface-muted border border-gray-500 rounded-lg text-foreground placeholder:text-(--placeholder) focus:outline-none focus:ring-2 focus:ring-(--ring-color) transition-all"
                                autoFocus
                            />
                        </div>
                    </div>
                )}

            </header>

            {mobileOpen && (
                <>
                    <div
                        className="fixed inset-0 bg-black/40 z-30 lg:hidden"
                        role="button"
                        tabIndex={0}
                        aria-label="Cerrar menú"
                        onClick={() => setMobileOpen(false)}
                        onKeyDown={(e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") setMobileOpen(false); }}
                    />
                    <div ref={drawerRef} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="fixed bottom-0 left-0 right-0 z-40 bg-surface rounded-t-2xl shadow-2xl lg:hidden max-h-[70vh] overflow-y-auto border-t border-gray-500" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
                        <div className="flex items-center justify-center pt-3 pb-1">
                            <div className="w-10 h-1 rounded-full bg-surface-strong" />
                        </div>
                        <nav className="px-4 pb-6 pt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {navItems.map(({ href, label, icon: Icon, exact, badgeKey, children }) => {
                                const active = isActive(href, exact);
                                const badge = badgeKey ? counts[badgeKey] : 0;
                                return (
                                    <div key={href}>
                                        <Link
                                            href={href}
                                            onClick={() => {
                                                setMobileOpen(false);
                                                if (badgeKey && acknowledgeBadge) acknowledgeBadge(badgeKey);
                                            }}
                                            className={navItemClasses(active, "mobile")}
                                            aria-current={active ? "page" : undefined}
                                        >
                                            <div className="relative">
                                                <Icon size={22} />
                                                {badge > 0 && (
                                                    <span className="absolute -top-1.5 -right-2 text-white text-[8px] font-bold px-1 rounded-full min-w-3.5 text-center bg-red-500">
                                                        {badge > 99 ? "99+" : badge}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-[10px] font-medium text-center leading-tight">{label}</span>
                                        </Link>
                                        {children && children.length > 0 && (
                                            <div className="mt-1 space-y-1">
                                                {children.map((child) => {
                                                    const childActive = isActive(child.href, child.exact);
                                                    const ChildIcon = child.icon;
                                                    return (
                                                        <Link
                                                            key={child.href}
                                                            href={child.href}
                                                            onClick={() => setMobileOpen(false)}
                                                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[9px] font-medium transition-colors ${childActive
                                                                ? "text-(--nav-active-fg) bg-(--nav-active-bg)"
                                                                : "text-muted-foreground hover:text-foreground hover:bg-(--nav-hover-bg)"
                                                                }`}
                                                            aria-current={childActive ? "page" : undefined}
                                                        >
                                                            {ChildIcon && <ChildIcon size={12} />}
                                                            {child.label}
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </nav>
                        <div className="border-t border-gray-500 px-4 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="size-8 rounded-full bg-[#F5A623] flex items-center justify-center text-white text-sm font-bold">
                                    {getUserInitial(user)}
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-foreground">{user?.nombre || user?.email}</p>
                                    <p className="text-[10px] text-muted-foreground">{user?.email}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {mounted && (
                                    <SettingsSwitch
                                        checked={theme === "dark"}
                                        onChange={toggleTheme}
                                        label={theme === "dark" ? "Activar modo oscuro" : "Activar modo oscuro"}
                                    />
                                )}
                                <button
                                    type="button"
                                    onClick={() => { logout(); setMobileOpen(false); }}
                                    className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg"
                                >
                                    <LogOut size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}

        </>
    );
}
