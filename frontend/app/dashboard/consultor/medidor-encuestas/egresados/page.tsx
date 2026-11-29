"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import MedidorEncuestas from "@/components/admin/MedidorEncuestas";

export default function ConsultorMedidorEgresadosPage() {
  return (
    <AdminLayout title="Encuestas de Egresados" subtitle="Resultados y estadísticas">
      <MedidorEncuestas userRole="consultor" tipoEncuesta="egresado" />
    </AdminLayout>
  );
}
