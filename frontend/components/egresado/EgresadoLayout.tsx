"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import TopBar from "@/components/navbar/TopBar";
import DashboardSidebar from "@/components/navbar/DashboardSidebar";
import { useThemePreferences } from "@/context/ThemeContext";
import { NotificationBadgeProvider, useNotificationBadgeContext } from "@/context/NotificationBadgeContext";
import { egresadoApi } from "@/lib/egresadoApi";
import { useAuthReady } from "@/lib/useAuthFetch";
import { DashboardBreadcrumbs } from "@/components/shared/DashboardBreadcrumbs";

const BADGE_ROUTE_MAP: Record<string, string[]> = {
    postulaciones_activas: ["/egresado/postulaciones"],
    convocatorias_nuevas: ["/egresado/convocatorias"],
    encuestas_pendientes: ["/egresado"],
};

interface EgresadoLayoutProps {
    children: React.ReactNode;
    title?: string;
    subtitle?: string;
}

function EgresadoLayoutInner({ children, title, subtitle }: EgresadoLayoutProps) {
    const pathname = usePathname();
    const { navigationMode } = useThemePreferences();
    const { visibleCounts, unacknowledgedBadges, acknowledgeBadge, markSectionSeen } = useNotificationBadgeContext();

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
                    userRole="egresado"
                    counts={visibleCounts}
                    unacknowledgedBadges={unacknowledgedBadges}
                    acknowledgeBadge={acknowledgeBadge}
                />
            )}
            <div className="min-w-0 flex-1">
                <TopBar
                    userRole="egresado"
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

export default function EgresadoLayout({ children, title, subtitle }: EgresadoLayoutProps) {
    const queryClient = useQueryClient();
    const isReady = useAuthReady();

    const { data: counts } = useQuery({
        queryKey: ["egresado-conteos"],
        queryFn: () => egresadoApi.obtenerConteos().catch(() => ({})),
        staleTime: 60000,
        refetchOnWindowFocus: false,
        enabled: isReady,
    });

    useEffect(() => {
        const handler = () => {
            queryClient.invalidateQueries({ queryKey: ["egresado-conteos"] });
        };
        window.addEventListener('campos-reordered', handler);
        window.addEventListener('badges-update', handler);
        return () => {
            window.removeEventListener('campos-reordered', handler);
            window.removeEventListener('badges-update', handler);
        };
    }, [queryClient]);

    return (
        <NotificationBadgeProvider counts={counts ?? {}} role="egresado">
            <EgresadoLayoutInner title={title} subtitle={subtitle}>
                {children}
            </EgresadoLayoutInner>
        </NotificationBadgeProvider>
    );
}
