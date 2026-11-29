"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import IndicadoresCNADashboard from "@/components/admin/IndicadoresCNADashboard";

export default function ConsultorIndicadoresCNA() {
    return (
        <AdminLayout title="Indicadores CNA" subtitle="Panel de consultoría">
            <IndicadoresCNADashboard title="Indicadores CNA" subtitle="Panel de consultoría" />
        </AdminLayout>
    );
}
