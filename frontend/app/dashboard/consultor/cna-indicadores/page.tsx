"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import MedidorCNA from "@/components/admin/MedidorCNA";

export default function ConsultorCNAIndicadoresPage() {
  return (
    <AdminLayout title="Indicadores CNA" subtitle="Módulos de análisis institucional">
      <MedidorCNA userRole="consultor" />
    </AdminLayout>
  );
}
