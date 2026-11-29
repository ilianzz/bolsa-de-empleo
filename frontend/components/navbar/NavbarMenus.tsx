"use client";

import Link from "next/link";
import { ChevronDown, LayoutDashboard, User, LogOut, Moon } from "lucide-react";
import { NavbarUserDisplay } from "./NavbarUserDisplay";
import { useThemePreferences, SettingsSwitch } from "@/context/ThemeContext";

interface HelpMenuProps {
    openDropdown: string | null;
    isHelpActive: string;
    dispatch: (action: any) => void;
    dropdownRef: React.RefObject<HTMLDivElement | null>;
}

export function HelpMenu({ openDropdown, isHelpActive, dispatch, dropdownRef }: HelpMenuProps) {
    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => dispatch({ type: "SET_DROPDOWN", payload: openDropdown === "help" ? null : "help" })}
                className={`${isHelpActive} flex items-center gap-1 focus:outline-none`}
                aria-expanded={openDropdown === "help"}
                aria-haspopup="true"
                aria-label={"Ayuda"}
            >
                {"Ayuda"} <ChevronDown size={16} className={`transition-transform duration-200 ${openDropdown === "help" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "help" && (
                <div className="absolute left-0 mt-2 w-64 bg-panel-bg border border-gray-500 rounded-md shadow-lg py-2 z-50 animate-in fade-in zoom-in duration-200" role="menu">
                    <Link href="/ayuda/registro" className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange" role="menuitem">
                        {"¿Cómo registrarme?"}
                    </Link>
                    <Link href="/ayuda/convocatoria" className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange" role="menuitem">
                        {"¿Cómo registrar una convocatoria?"}
                    </Link>
                    <Link href="/ayuda/postulacion" className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange" role="menuitem">
                        {"Cómo ser parte de una convocatoria"}
                    </Link>
                    <div className="border-t border-gray-100 my-1" />
                    <Link href="/ayuda/preguntas-frecuentes" className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange" role="menuitem">
                        {"Preguntas frecuentes"}
                    </Link>
                </div>
            )}
        </div>
    );
}

interface UserMenuProps {
    user: any;
    openDropdown: string | null;
    dashboardUrl: string;
    logout: () => void;
    dispatch: (action: any) => void;
    userDropdownRef: React.RefObject<HTMLDivElement | null>;
}

export function UserMenu({ user, openDropdown, dashboardUrl, logout, dispatch, userDropdownRef }: UserMenuProps) {
    const { theme, toggleTheme, mounted } = useThemePreferences();

    return (
        <div className="relative" ref={userDropdownRef}>
            <button
                type="button"
                onClick={() => dispatch({ type: "SET_DROPDOWN", payload: openDropdown === "user" ? null : "user" })}
                className="flex items-center gap-2 text-gray-700 hover:text-primary-orange font-medium focus:outline-none transition-colors"
                aria-expanded={openDropdown === "user"}
                aria-haspopup="true"
                aria-label="Menú de usuario"
            >
                <div className="h-8 w-8 rounded-full bg-primary-orange text-white flex items-center justify-center text-sm font-bold shadow-sm">
                    {(user.nombre?.[0] ?? user.email[0]).toUpperCase()}
                </div>
                <div className="hidden sm:block">
                    <NavbarUserDisplay user={user} />
                </div>
                <ChevronDown size={16} className={`transition-transform duration-200 ${openDropdown === "user" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "user" && (
                <div className="absolute right-0 mt-2 w-56 bg-panel-bg border border-gray-500 rounded-md shadow-lg py-2 z-50 animate-in fade-in zoom-in duration-200" role="menu">
                    <div className="px-4 py-3 border-b border-gray-100 bg-panel-bg rounded-t-md">
                        <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-2">{"Conectado como"}</p>
                        <NavbarUserDisplay user={user} />
                        <span className="mt-2 inline-block text-[10px] px-2 py-0.5 rounded-full bg-primary-orange/10 text-primary-orange font-bold uppercase">
                            {user.rol === "egresado" ? "Egresado" : user.rol === "empresa" ? "Empresa" : user.rol === "dev" ? "Desarrollador" : user.rol}
                        </span>
                    </div>
                    {user?.rol !== "dev" && (
                        <Link
                            href={dashboardUrl}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange transition-colors"
                            role="menuitem"
                        >
                            <LayoutDashboard size={16} /> {"Mi Panel"}
                        </Link>
                    )}
                    {user?.rol !== "dev" && (
                        <Link
                            href={`${dashboardUrl}/perfil`}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange transition-colors"
                            role="menuitem"
                        >
                            <User size={16} /> {"Mi Perfil"}
                        </Link>
                    )}
                    {mounted && (
                        <div className="flex items-center justify-between px-4 py-2 hover:bg-primary-orange/10 transition-colors border-t border-gray-100">
                            <div className="flex items-center gap-2">
                                <Moon size={16} className="text-gray-500" />
                                <span className="text-sm text-gray-700">{"Modo Oscuro"}</span>
                            </div>
                            <SettingsSwitch
                                checked={theme === "dark"}
                                onChange={toggleTheme}
                                label={theme === "dark" ? "Desactivar modo oscuro" : "Activar modo oscuro"}
                            />
                        </div>
                    )}
                    <div className="border-t border-gray-100 my-1" />
                    <button
                        type="button"
                        onClick={() => { logout(); dispatch({ type: "SET_DROPDOWN", payload: null }); }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        role="menuitem"
                    >
                        <LogOut size={16} /> {"Cerrar Sesión"}
                    </button>
                </div>
            )}
        </div>
    );
}

interface LoginMenuProps {
    openDropdown: string | null;
    dispatch: (action: any) => void;
    loginDropdownRef: React.RefObject<HTMLDivElement | null>;
}

export function LoginMenu({ openDropdown, dispatch, loginDropdownRef }: LoginMenuProps) {
    return (
        <div className="relative" ref={loginDropdownRef}>
            <button
                type="button"
                onClick={() => dispatch({ type: "SET_DROPDOWN", payload: openDropdown === "login" ? null : "login" })}
                className="text-gray-900 font-medium hover:text-primary-orange flex items-center gap-1 focus:outline-none"
                aria-expanded={openDropdown === "login"}
                aria-haspopup="true"
                aria-label={"Ingresar"}
            >
                {"Ingresar"} <ChevronDown size={16} className={`transition-transform duration-200 ${openDropdown === "login" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "login" && (
                <div className="absolute right-0 mt-2 w-48 bg-panel-bg border border-gray-500 rounded-md shadow-lg py-2 z-50 animate-in fade-in zoom-in duration-200" role="menu">
                    <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {"Seleccione su rol"}
                    </div>
                    <div className="border-t border-gray-100 my-1" />
                    <Link
                        href="/login?rol=egresado"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange"
                        onClick={() => dispatch({ type: "SET_DROPDOWN", payload: null })}
                        role="menuitem"
                    >
                        {"Egresado"}
                    </Link>
                    <Link
                        href="/login?rol=empresa"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange"
                        onClick={() => dispatch({ type: "SET_DROPDOWN", payload: null })}
                        role="menuitem"
                    >
                        {"Empresa"}
                    </Link>
                    <div className="border-t border-gray-100 my-1" />
                    <Link
                        href="/login?rol=consultor"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-primary-orange/10 hover:text-primary-orange"
                        onClick={() => dispatch({ type: "SET_DROPDOWN", payload: null })}
                        role="menuitem"
                    >
                        {"Consultor"}
                    </Link>
                </div>
            )}
        </div>
    );
}
