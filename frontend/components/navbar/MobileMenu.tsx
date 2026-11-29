"use client";

import { ChevronDown, LogOut, X } from "lucide-react";
import Link from "next/link";
import { MobileNavLink } from "./NavLinks";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useFocusTrap } from "@/hooks/useFocusTrap";

interface MobileMenuProps {
    isOpen: boolean;
    pathname: string;
    isAuthenticated: boolean;
    dashboardUrl: string;
    logout: () => void;
    openDropdown: string | null;
    dispatch: (action: any) => void;
}

export function MobileMenu({ 
    isOpen, 
    pathname, 
    isAuthenticated, 
    dashboardUrl, 
    logout, 
    openDropdown, 
    dispatch 
}: MobileMenuProps) {
    useScrollLock(isOpen);
    const trapRef = useFocusTrap(isOpen);

    const close = () => dispatch({ type: "CLOSE_ALL" });

    if (!isOpen) return null;

    return (
        <>
            <div
                className="fixed inset-0 bg-black/40 z-30 lg:hidden"
                role="button"
                tabIndex={0}
                aria-label={"Cerrar menú"}
                onClick={close}
                onKeyDown={(e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") close(); }}
            />
            <div ref={trapRef} className="fixed left-0 right-0 z-40 lg:hidden bg-panel-bg border-t border-gray-500 max-h-[calc(100dvh-5rem)] overflow-y-auto animate-in slide-in-from-top duration-300" style={{ top: '5rem' }}>
                <div className="flex items-center justify-end px-3 pt-2">
                    <button type="button" onClick={close} className="p-1 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100" aria-label={"Cerrar menú"}>
                        <X size={20} />
                    </button>
                </div>
                <div className="px-2 pt-1 pb-3 space-y-1 sm:px-3">
                    <MobileNavLink href="/" isActive={pathname === "/"} onClick={close}>
                        {"Inicio"}
                    </MobileNavLink>
                    <MobileNavLink href="/bolsa-de-empleo" isActive={pathname === "/bolsa-de-empleo"} onClick={close}>
                        {"Bolsa de Empleo"}
                    </MobileNavLink>
                    <div className="space-y-1">
                        <button
                            type="button"
                            onClick={() => dispatch({ type: "SET_DROPDOWN", payload: openDropdown === "help" ? null : "help" })}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-base font-medium transition-colors ${pathname.startsWith("/ayuda") ? "text-primary-orange bg-primary-orange/10" : "text-gray-700 hover:text-primary-orange hover:bg-primary-orange/10"}`}
                            aria-expanded={openDropdown === "help"}
                            aria-label={"Ayuda"}
                        >
                            <span>{"Ayuda"}</span>
                            <ChevronDown size={18} className={`transition-transform duration-200 ${openDropdown === "help" ? "rotate-180" : ""}`} />
                        </button>
                        {openDropdown === "help" && (
                            <div className="mt-1 ml-4 pl-3 border-l-2 border-primary-orange/20 space-y-1">
                                <Link href="/ayuda/registro" className="block px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-primary-orange hover:bg-primary-orange/5" onClick={close}>
                                    {"¿Cómo registrarme?"}
                                </Link>
                                <Link href="/ayuda/convocatoria" className="block px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-primary-orange hover:bg-primary-orange/5" onClick={close}>
                                    {"¿Cómo registrar una convocatoria?"}
                                </Link>
                                <Link href="/ayuda/postulacion" className="block px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-primary-orange hover:bg-primary-orange/5" onClick={close}>
                                    {"Cómo ser parte de una convocatoria"}
                                </Link>
                                <Link href="/ayuda/preguntas-frecuentes" className="block px-3 py-2 rounded-md text-sm font-semibold text-gray-700 hover:text-primary-orange hover:bg-primary-orange/5" onClick={close}>
                                    {"Preguntas frecuentes"}
                                </Link>
                            </div>
                        )}
                    </div>
                    <MobileNavLink href="/acerca-de" isActive={pathname === "/acerca-de"} onClick={close}>
                        {"Acerca de"}
                    </MobileNavLink>
                    <div className="pt-4 border-t border-gray-100 mt-2 flex flex-col gap-2">
                        {isAuthenticated ? (
                            <>
                                <Link href={dashboardUrl} className="block px-3 py-2 text-center rounded-md font-bold bg-gray-100 text-gray-700" onClick={close}>
                                    {"Mi Panel"}
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => { logout(); close(); }}
                                    className="block w-full px-3 py-2 text-center rounded-md font-bold text-red-600 hover:bg-red-50"
                                >
                                    <div className="flex items-center justify-center gap-2">
                                        <LogOut size={18} />
                                        {"Cerrar Sesión"}
                                    </div>
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="space-y-1">
                                    <button
                                        type="button"
                                        onClick={() => dispatch({ type: "SET_DROPDOWN", payload: openDropdown === "login" ? null : "login" })}
                                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-base font-bold transition-colors ${openDropdown === "login" ? "text-primary-blue bg-gray-50 border border-gray-100" : "text-primary-blue bg-gray-50 border border-transparent"}`}
                                        aria-expanded={openDropdown === "login"}
                                        aria-label={"Ingresar"}
                                    >
                                        <span>{"Ingresar"}</span>
                                        <ChevronDown size={18} className={`transition-transform duration-200 ${openDropdown === "login" ? "rotate-180" : ""}`} />
                                    </button>
                                    
                                    {openDropdown === "login" && (
                                        <div className="mt-1 ml-4 pl-3 border-l-2 border-primary-blue/20 space-y-1">
                                            <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                                {"Seleccione su rol"}
                                            </div>
                                            <div className="border-t border-gray-100 my-1 mr-4" />
                                            <Link 
                                                href="/login?rol=egresado" 
                                                className="block px-3 py-2 text-sm text-gray-700 hover:text-primary-orange hover:bg-primary-orange/5 rounded-md transition-colors" 
                                                onClick={close}
                                            >
                                                {"Egresado"}
                                            </Link>
                                            <Link 
                                                href="/login?rol=empresa" 
                                                className="block px-3 py-2 text-sm text-gray-700 hover:text-primary-orange hover:bg-primary-orange/5 rounded-md transition-colors" 
                                                onClick={close}
                                            >
                                                {"Empresa"}
                                            </Link>
                                            <div className="border-t border-gray-100 my-1 mr-4" />
                                            <Link 
                                                href="/login?rol=consultor" 
                                                className="block px-3 py-2 text-sm text-gray-700 hover:text-primary-orange hover:bg-primary-orange/5 rounded-md transition-colors" 
                                                onClick={close}
                                            >
                                                {"Consultor"}
                                            </Link>
                                        </div>
                                    )}
                                </div>
                                <Link href="/register" className="block px-3 py-2 text-center rounded-md font-bold bg-primary-blue text-white shadow-sm" onClick={close}>
                                    {"Registrarse"}
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
