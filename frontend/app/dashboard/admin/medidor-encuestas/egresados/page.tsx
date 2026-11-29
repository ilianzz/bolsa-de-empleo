"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import MedidorEncuestas from "@/components/admin/MedidorEncuestas";

export default function AdminMedidorEgresadosPage() {
  return (
    <AdminLayout title="Encuestas de Egresados" subtitle="Resultados y estadísticas">
      <MedidorEncuestas userRole="admin" tipoEncuesta="egresado" />
    </AdminLayout>
  );
}
