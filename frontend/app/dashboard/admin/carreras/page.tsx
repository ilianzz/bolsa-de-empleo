"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import CarrerasManager from "@/components/admin/CarrerasManager";

export default function CarrerasAdminPage() {
  return (
    <AdminLayout 
        title="Programas Académicos" 
        subtitle="Gestión institucional de carreras UniPutumayo"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Programas Académicos</h1>
        <p className="text-gray-600">
          Gestiona las carreras técnicas, tecnológicas, profesionales y especializaciones de la UniPutumayo.
        </p>
      </div>
      
      <CarrerasManager />
    </AdminLayout>
  );
}
