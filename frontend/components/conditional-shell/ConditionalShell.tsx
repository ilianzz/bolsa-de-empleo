"use client";

// IMPORTACIONES
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";

// COMPONENTE PRINCIPAL
export default function ConditionalShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);

    // Evitar desajustes de hidratación (Hydration Mismatch)
    useEffect(() => {
        setMounted(true);
    }, []);
    
    // Determina si la ruta actual pertenece a un panel de control
    const isDashboard = pathname?.startsWith("/dashboard");

    // Rutas que usan layout tipo "app-shell" (sin footer, scroll interno)
    const isAppShell = pathname?.startsWith("/bolsa-de-empleo");

    const showShell = !isDashboard;
    const showFooter = showShell && !isAppShell;

    // Si no está montado, renderizamos un contenedor neutro para evitar el error de hidratación
    if (!mounted) {
        return <div className="min-h-screen flex flex-col bg-background text-foreground" suppressHydrationWarning>{children}</div>;
    }

    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground" suppressHydrationWarning>
            {/* Mostrar Navbar solo si NO estamos en un dashboard */}
            {showShell && <Navbar />}
            
            {/* Contenido principal de la página */}
            <div className={isAppShell ? "flex-1 flex flex-col overflow-hidden" : "flex-1"}>
                {children}
            </div>
            
            {/* Mostrar Footer solo si NO estamos en un dashboard ni en app-shell */}
            {showFooter && <Footer />}
        </div>
    );
}
