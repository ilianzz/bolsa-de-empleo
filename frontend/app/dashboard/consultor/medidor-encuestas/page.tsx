"use client";

import { useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import { GraduationCap, Building2 } from "lucide-react";

export default function ConsultorMedidorEncuestasIndexPage() {
  const router = useRouter();

  return (
    <AdminLayout title="Medidor de Encuestas" subtitle="Estadísticas y gráficos de encuestas">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
        <button
            type="button"
          onClick={() => router.push("/dashboard/consultor/medidor-encuestas/egresados")}
          className="rounded-2xl border border-gray-200 bg-panel-bg p-8 shadow-sm text-left transition hover:-translate-y-1 hover:shadow-lg"
        >
          <GraduationCap size={40} className="text-blue-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-900">Encuestas de Egresados</h3>
          <p className="mt-2 text-sm text-gray-500">Ver resultados de encuestas dirigidas a egresados.</p>
        </button>
        <button
            type="button"
          onClick={() => router.push("/dashboard/consultor/medidor-encuestas/empresas")}
          className="rounded-2xl border border-gray-200 bg-panel-bg p-8 shadow-sm text-left transition hover:-translate-y-1 hover:shadow-lg"
        >
          <Building2 size={40} className="text-emerald-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-900">Encuestas de Empresas</h3>
          <p className="mt-2 text-sm text-gray-500">Ver resultados de encuestas dirigidas a empresas.</p>
        </button>
      </div>
    </AdminLayout>
  );
}
