"use client";

import React, { useEffect, useState, useMemo } from "react";
import { UserProfile } from "@/lib/types";
import { empresaApi } from "@/lib/empresaApi";

interface NavbarUserDisplayProps {
    user: UserProfile;
}

/**
 * Componente que muestra el nombre completo y email del usuario en el navbar.
 * Para egresado: Muestra "NOMBRE APELLIDO" con email debajo
 * Para empresa: Obtiene y muestra el nombre de la empresa con email debajo
 */
export function NavbarUserDisplay({ user }: NavbarUserDisplayProps) {
    const [empresaName, setEmpresaName] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(user.rol === "empresa");

    // Calcular nombre a mostrar basado en rol
    const displayName = useMemo(() => {
        if (user.rol === "egresado") {
            return user.nombre && user.apellido
                ? `${user.nombre} ${user.apellido}`
                : user.nombre || user.email;
        }
        // Para empresa, se cargará desde API
        return empresaName || user.email;
    }, [user, empresaName]);

    useEffect(() => {
        if (user.rol === "empresa") {
            empresaApi
                .getPerfil()
                .then((perfil) => {
                    setEmpresaName(perfil.razon_social);
                    setIsLoading(false);
                })
                .catch(() => {
                    setIsLoading(false);
                });
        } else {
            setIsLoading(false);
        }
    }, [user.rol]);

    if (isLoading) {
        return (
            <div className="flex flex-col gap-1">
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                <div className="h-3 w-32 bg-gray-100 rounded animate-pulse" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-gray-800 truncate max-w-37.5">
                {displayName}
            </p>
            <p className="text-xs text-gray-500 truncate max-w-37.5">
                {user.email}
            </p>
        </div>
    );
}
