"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import TopBar from "@/components/navbar/TopBar";
import DashboardSidebar from "@/components/navbar/DashboardSidebar";
import { useThemePreferences } from "@/context/ThemeContext";
import { NotificationBadgeProvider, useNotificationBadgeContext } from "@/context/NotificationBadgeContext";
import EmpresaSurveyModal from "@/components/empresa/EmpresaSurveyModal";
import { empresaApi } from "@/lib/empresaApi";
import { useAuthReady } from "@/lib/useAuthFetch";
import { DashboardBreadcrumbs } from "@/components/shared/DashboardBreadcrumbs";

const BADGE_ROUTE_MAP: Record<string, string[]> = {
    postulantes_nuevos: ["/empresa/convocatorias"],
    encuestas_pendientes: ["/empresa"],
};

interface EmpresaLayoutProps {
    children: React.ReactNode;
    title?: string;
    subtitle?: string;
}

function EmpresaLayoutInner({ children, title, subtitle }: EmpresaLayoutProps) {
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
                    userRole="empresa"
                    counts={visibleCounts}
                    unacknowledgedBadges={unacknowledgedBadges}
                    acknowledgeBadge={acknowledgeBadge}
                />
            )}
            <div className="min-w-0 flex-1">
                <TopBar
                    userRole="empresa"
                    title={title}
                    subtitle={subtitle}
                    counts={visibleCounts}
                    unacknowledgedBadges={unacknowledgedBadges}
                    acknowledgeBadge={acknowledgeBadge}
                />
                <EmpresaSurveyModal />
                <main className="p-4 sm:p-6">
                    <DashboardBreadcrumbs />
                    {children}
                </main>
            </div>
        </div>
    );
}

export default function EmpresaLayout({ children, title, subtitle }: EmpresaLayoutProps) {
    const queryClient = useQueryClient();
    const isReady = useAuthReady();

    const { data: counts } = useQuery({
        queryKey: ["empresa-conteos"],
        queryFn: () => empresaApi.obtenerConteos().catch(() => ({})),
        staleTime: 60000,
        refetchOnWindowFocus: false,
        enabled: isReady,
    });

    useEffect(() => {
        const handler = () => {
            queryClient.invalidateQueries({ queryKey: ["empresa-conteos"] });
        };
        window.addEventListener('campos-reordered', handler);
        window.addEventListener('badges-update', handler);
        return () => {
            window.removeEventListener('campos-reordered', handler);
            window.removeEventListener('badges-update', handler);
        };
    }, [queryClient]);

    return (
        <NotificationBadgeProvider counts={counts ?? {}} role="empresa">
            <EmpresaLayoutInner title={title} subtitle={subtitle}>
                {children}
            </EmpresaLayoutInner>
        </NotificationBadgeProvider>
    );
}
