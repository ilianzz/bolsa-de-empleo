"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import MedidorEncuestas from "@/components/admin/MedidorEncuestas";

export default function ConsultorMedidorEmpresasPage() {
  return (
    <AdminLayout title="Encuestas de Empresas" subtitle="Resultados y estadísticas">
      <MedidorEncuestas userRole="consultor" tipoEncuesta="empresa" />
    </AdminLayout>
  );
}
