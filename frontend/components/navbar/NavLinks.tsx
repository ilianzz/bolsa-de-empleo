"use client";

// IMPORTACIONES
import Link from "next/link";

// INTERFACES
interface NavLinkProps {
    href: string;
    isActive: boolean;
    children: React.ReactNode;
    onClick?: () => void;
}

// COMPONENTE NAVLINK
export function NavLink({ href, isActive, children, onClick }: NavLinkProps) {
    const activeClass = "text-primary-blue font-semibold border-b-2 border-primary-blue pb-1";
    const inactiveClass = "text-gray-700 hover:text-primary-orange font-medium transition-colors";
    
    return (
        <Link 
            href={href} 
            className={isActive ? activeClass : inactiveClass}
            onClick={onClick}
            aria-current={isActive ? "page" : undefined}
        >
            {children}
        </Link>
    );
}

// COMPONENTE NAVLINK MOBILE
export function MobileNavLink({ href, isActive, children, onClick }: NavLinkProps) {
    const activeClass = "text-primary-orange bg-primary-orange/10";
    const inactiveClass = "text-gray-700 hover:text-primary-orange hover:bg-primary-orange/10";
    
    return (
        <Link 
            href={href} 
            className={`block px-3 py-2 rounded-md text-base font-medium ${isActive ? activeClass : inactiveClass}`}
            onClick={onClick}
            aria-current={isActive ? "page" : undefined}
        >
            {children}
        </Link>
    );
}
