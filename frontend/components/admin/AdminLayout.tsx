"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import TopBar from "@/components/navbar/TopBar";
import DashboardSidebar from "@/components/navbar/DashboardSidebar";
import { useAuth } from "@/context/AuthContext";
import { estadisticasApi, solicitudRegistroApi } from "@/lib/adminApi";
import { useThemePreferences } from "@/context/ThemeContext";
import { NotificationBadgeProvider, useNotificationBadgeContext } from "@/context/NotificationBadgeContext";
import { useAuthReady } from "@/lib/useAuthFetch";
import { DashboardBreadcrumbs } from "@/components/shared/DashboardBreadcrumbs";

const BADGE_ROUTE_MAP: Record<string, string[]> = {
    convocatorias_pendientes: ["/admin/convocatorias"],
    empresas_pendientes: ["/admin/empresas"],
    solicitudes_pendientes: ["/admin/solicitudes-registro"],
};

interface AdminLayoutProps {
    children: React.ReactNode;
    title?: string;
    subtitle?: string;
}

function AdminLayoutInner({ children, title, subtitle }: AdminLayoutProps) {
    const pathname = usePathname();
    const { navigationMode } = useThemePreferences();
    const { user } = useAuth();
    const { visibleCounts, unacknowledgedBadges, acknowledgeBadge, markSectionSeen, hasNewNotifications } = useNotificationBadgeContext();

    useEffect(() => {
        const toClear = Object.entries(BADGE_ROUTE_MAP)
            .filter(([, routes]) => routes.some(r => pathname?.includes(r)))
            .map(([badge]) => badge);
        toClear.forEach(b => markSectionSeen(b));
    }, [pathname, markSectionSeen]);

    return (
        <div className="min-h-screen bg-background text-foreground lg:flex">
            {navigationMode === "sidebar" && (
                <DashboardSidebar
                    userRole={user?.rol || "admin"}
                    counts={visibleCounts}
                    unacknowledgedBadges={unacknowledgedBadges}
                    acknowledgeBadge={acknowledgeBadge}
                    hasNewNotifications={hasNewNotifications}
                />
            )}
            <div className="min-w-0 flex-1">
                <TopBar
                    userRole={user?.rol || "admin"}
                    title={title}
                    subtitle={subtitle}
                    counts={visibleCounts}
                    unacknowledgedBadges={unacknowledgedBadges}
                    acknowledgeBadge={acknowledgeBadge}
                />
                <main className="p-4 sm:p-6">
                    <DashboardBreadcrumbs />
                    {children}
                </main>
            </div>
        </div>
    );
}

export default function AdminLayout({ children, title, subtitle }: AdminLayoutProps) {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const isReady = useAuthReady();

    const { data: resumenData } = useQuery({
        queryKey: ["admin-resumen"],
        queryFn: () => estadisticasApi.obtenerResumen().catch(() => null),
        staleTime: 60000,
        refetchOnWindowFocus: false,
        enabled: !!user && isReady,
    });

    const { data: pendientesData } = useQuery({
        queryKey: ["admin-solicitudes-pendientes"],
        queryFn: () => solicitudRegistroApi.conteoPendientes().catch(() => ({ pendientes: 0 })),
        staleTime: 60000,
        refetchOnWindowFocus: false,
        enabled: !!user && isReady,
    });

    const counts = useMemo(() => ({
        convocatorias_pendientes: resumenData?.convocatorias_pendientes || 0,
        empresas_pendientes: resumenData?.empresas_pendientes || 0,
        solicitudes_pendientes: pendientesData?.pendientes || 0,
    }), [resumenData, pendientesData]);

    useEffect(() => {
        const handler = () => {
            queryClient.invalidateQueries({ queryKey: ["admin-resumen"] });
            queryClient.invalidateQueries({ queryKey: ["admin-solicitudes-pendientes"] });
        };
        window.addEventListener('badges-update', handler);
        return () => window.removeEventListener('badges-update', handler);
    }, [queryClient]);

    return (
        <NotificationBadgeProvider counts={counts} role={user?.rol || "admin"}>
            <AdminLayoutInner title={title} subtitle={subtitle}>
                {children}
            </AdminLayoutInner>
        </NotificationBadgeProvider>
    );
}
