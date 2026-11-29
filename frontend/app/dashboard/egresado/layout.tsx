"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import ChangePasswordModal from "@/components/auth/ChangePasswordModal";
import NotFound from "@/app/not-found";

export default function Layout({ children }: { children: React.ReactNode }) {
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
        user?.rol === "egresado";

    const handlePasswordChanged = () => {
        refreshUser().catch(() => {});
    };

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50">Cargando...</div>;
    }

    if (!isAuthenticated) {
        return null;
    }

    if (user && user.rol !== "egresado") {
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
