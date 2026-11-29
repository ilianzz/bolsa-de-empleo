"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import IndicadoresCNADashboard from "@/components/admin/IndicadoresCNADashboard";

export default function AdminIndicadoresCNA() {
    return (
        <AdminLayout title="Inteligencia Institucional CNA" subtitle="Métricas de impacto y tendencias del mercado laboral">
            <IndicadoresCNADashboard title="Inteligencia Institucional CNA" subtitle="Métricas de impacto y tendencias del mercado laboral" />
        </AdminLayout>
    );
}
