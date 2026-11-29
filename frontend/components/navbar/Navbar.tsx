"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import React, { useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLogo } from "./NavbarLogo";
import { NavLink } from "./NavLinks";
import { HelpMenu, UserMenu, LoginMenu } from "./NavbarMenus";
import { MobileMenu } from "./MobileMenu";

// INTERFACES Y TIPOS
type OpenDropdown = "help" | "login" | "user" | null;

interface NavbarState {
    isOpen: boolean;        // Estado del menú móvil
    isVisible: boolean;     // Control de visibilidad al hacer scroll
    isAtTop: boolean;       // Control de transparencia/sombra en el top
    openDropdown: OpenDropdown; // Control de menús desplegables abiertos
}

type NavbarAction =
    | { type: "SET_OPEN"; payload: boolean }
    | { type: "SET_VISIBLE"; payload: boolean }
    | { type: "SET_AT_TOP"; payload: boolean }
    | { type: "SET_DROPDOWN"; payload: OpenDropdown }
    | { type: "CLOSE_ALL" }
    | { type: "UPDATE_SCROLL"; isVisible: boolean; isAtTop: boolean; closeMenus: boolean };

// REDUCER DE ESTADO DEL NAVBAR
// Gestiona el estado complejo del Navbar (scroll, dropdowns, menú móvil).
function navbarReducer(state: NavbarState, action: NavbarAction): NavbarState {
    switch (action.type) {
        case "SET_OPEN":
            return { ...state, isOpen: action.payload };
        case "SET_VISIBLE":
            return { ...state, isVisible: action.payload };
        case "SET_AT_TOP":
            return { ...state, isAtTop: action.payload };
        case "SET_DROPDOWN":
            return { ...state, openDropdown: action.payload };
        case "CLOSE_ALL":
            return { ...state, isOpen: false, openDropdown: null };
        case "UPDATE_SCROLL":
            return { 
                ...state, 
                isVisible: action.isVisible,
                isAtTop: action.isAtTop,
                ...(action.closeMenus ? { isOpen: false, openDropdown: null } : {})
            };
        default:
            return state;
    }
}

// COMPONENTE PRINCIPAL
// Navbar interactivo que responde al scroll y gestiona la autenticación del usuario.
export default function Navbar() {
    // ESTADOS Y REFERENCIAS
    const [state, dispatch] = React.useReducer(navbarReducer, {
        isOpen: false,
        isVisible: true,
        isAtTop: true,
        openDropdown: null,
    });
    const { isOpen, isVisible, isAtTop, openDropdown } = state;
    
    const dropdownRef = useRef<HTMLDivElement>(null);
    const loginDropdownRef = useRef<HTMLDivElement>(null);
    const userDropdownRef = useRef<HTMLDivElement>(null);
    const lastScrollY = useRef(0);
    const pathname = usePathname();
    const { user, isAuthenticated, logout } = useAuth();

    // EFECTOS (Side Effects)
    // Cierra todos los menús cuando cambia la ruta de navegación.
    useEffect(() => {
        dispatch({ type: "CLOSE_ALL" });
    }, [pathname]);

    // Maneja el cierre de menús al hacer clic fuera y la visibilidad del navbar al hacer scroll.
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;
            const outsideHelp = dropdownRef.current && !dropdownRef.current.contains(target);
            const outsideLogin = loginDropdownRef.current && !loginDropdownRef.current.contains(target);
            const outsideUser = userDropdownRef.current && !userDropdownRef.current.contains(target);

            if (outsideHelp && outsideLogin && outsideUser) {
                dispatch({ type: "SET_DROPDOWN", payload: null });
            }

            if (isOpen && !event.composedPath().some(el => (el as HTMLElement).tagName === 'NAV')) {
                dispatch({ type: "SET_OPEN", payload: false });
            }
        }
        // Maneja la visibilidad del navbar al hacer scroll.
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            const scrollDiff = Math.abs(currentScrollY - lastScrollY.current);
            
            let nextVisible = isVisible;
            if (isOpen || openDropdown) {
                nextVisible = true;
            } else if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
                nextVisible = false;
            } else if (currentScrollY < lastScrollY.current || currentScrollY <= 10) {
                nextVisible = true;
            }
            // Controla la posición del navbar al hacer scroll.
            const nextAtTop = currentScrollY < 20;
            const closeMenus = scrollDiff > 50 && currentScrollY > lastScrollY.current;

            dispatch({ 
                type: "UPDATE_SCROLL", 
                isVisible: nextVisible, 
                isAtTop: nextAtTop,
                closeMenus 
            });
            
            lastScrollY.current = currentScrollY;
        };
        // Cierra los menús al hacer clic fuera de ellos.
        document.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("scroll", handleScroll);
        };
    }, [isOpen, openDropdown, isVisible]);

    // LOGICA DE RENDERIZADO
    const isHelpActive = pathname?.startsWith("/ayuda")
        ? "cursor-pointer text-primary-blue font-semibold border-b-2 border-primary-orange pb-1"
        : "cursor-pointer text-gray-700 hover:text-primary-orange font-medium transition-colors";

    const dashboardUrl =
        user?.rol === "dev"
            ? "/dev"
            : user?.rol === "admin" || user?.rol === "consultor"
                ? "/dashboard/admin"
                : user?.rol === "empresa"
                    ? "/dashboard/empresa"
                    : "/dashboard/egresado";

    return (
        <nav className={`sticky top-0 z-40 w-full transition-all duration-500 ease-in-out transform ${
            isVisible ? "translate-y-0" : "-translate-y-full"
            } ${!isAtTop
                ? "bg-[#e5e0d7] dark:bg-[#1e2d3d] border-b border-gray-500 shadow-md"
                : "bg-[#e5e0d7] dark:bg-[#1e2d3d] border-b border-gray-500"
            }`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-20">
                    {/* Logo de la Institución */}
                    <NavbarLogo />

                    <div className="hidden lg:flex items-center gap-8">
                        <NavLink href="/" isActive={pathname === "/"}>{"Inicio"}</NavLink>
                        <NavLink href="/bolsa-de-empleo" isActive={pathname === "/bolsa-de-empleo"}>{"Bolsa de Empleo"}</NavLink>
                        <NavLink href="/acerca-de" isActive={pathname === "/acerca-de"}>{"Acerca de"}</NavLink>
                        <HelpMenu openDropdown={openDropdown} isHelpActive={isHelpActive} dispatch={dispatch} dropdownRef={dropdownRef} />
                    </div>

                    {/* Menú de Usuario / Botones de Acceso */}
                    <div className="hidden lg:flex items-center gap-4">
                        {isAuthenticated && user ? (
                            <UserMenu user={user} openDropdown={openDropdown} dashboardUrl={dashboardUrl} logout={logout} dispatch={dispatch} userDropdownRef={userDropdownRef} />
                        ) : (
                            <>
                                <LoginMenu openDropdown={openDropdown} dispatch={dispatch} loginDropdownRef={loginDropdownRef} />
                                <Link href="/register" className="bg-primary-blue text-white px-5 py-2 rounded-md font-bold hover:text-white hover:bg-primary-orange transition-all shadow-sm hover:shadow-lg hover:shadow-primary-orange/20">
                                    {"Registrarse"}
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Botón Menú Móvil */}
                    <div className="flex items-center lg:hidden">
                        <button
                            type="button"
                            onClick={() => dispatch({ type: "SET_OPEN", payload: !isOpen })}
                            className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-primary-orange focus:outline-none"
                            aria-expanded={isOpen}
                            aria-label={"Abrir menú principal"}
                        >
                            {isOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Menú Desplegable Móvil */}
            <MobileMenu 
                isOpen={isOpen}
                pathname={pathname}
                isAuthenticated={isAuthenticated}
                dashboardUrl={dashboardUrl}
                logout={logout}
                openDropdown={openDropdown}
                dispatch={dispatch}
            />
        </nav>
    );
}
