/**
 * Layout específico para todas las rutas /dashboard/admin/*
 * Sobreescribe el layout global y NO incluye Navbar ni Footer públicos.
 * El AdminLayout.tsx se encarga de renderizar la UI completa del panel.
 */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import ChangePasswordModal from "@/components/auth/ChangePasswordModal";
import NotFound from "@/app/not-found";

export default function AdminDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const { user, isLoading, isAuthenticated, refreshUser } = useAuth();

    useEffect(() => {
        if (isLoading) return;
        if (!isAuthenticated) {
            router.replace("/login");
        }
    }, [isLoading, isAuthenticated, router]);

    const showPasswordModal =
        !isLoading &&
        user?.must_change_password === true &&
        user?.rol === "consultor";

    const handlePasswordChanged = () => {
        refreshUser().catch(() => {});
    };

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50">Cargando...</div>;
    }

    if (!isAuthenticated) {
        return null;
    }

    if (user && !["admin", "consultor"].includes(user.rol)) {
        return <NotFound />;
    }

    return (
        <>
            {showPasswordModal && user?.email && (
                <ChangePasswordModal
                    email={user.email}
                    onSuccess={handlePasswordChanged}
                />
            )}
            {children}
        </>
    );
}
