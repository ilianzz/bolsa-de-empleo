"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import DocsPortalButton from "@/components/DocsPortalButton";
import { BookOpen, GraduationCap, Building2, BarChart3, Shield } from "lucide-react";

const DOCS_ROLES = [
  { rol: "admin", label: "Administrador", icon: Shield, desc: "Documentación del panel de administración" },
  { rol: "egresado", label: "Egresado", icon: GraduationCap, desc: "Guía del portal del egresado" },
  { rol: "empresa", label: "Empresa", icon: Building2, desc: "Guía del portal de empresas" },
  { rol: "consultor", label: "Consultor", icon: BarChart3, desc: "Indicadores CNA y medidor de encuestas" },
];

export default function DocumentacionesPage() {
  return (
    <AdminLayout title="Documentaciones" subtitle="Accede a la documentación de cada rol del sistema">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {DOCS_ROLES.map(({ rol, label, icon: Icon, desc }) => (
          <div key={rol} className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-green-50 flex items-center justify-center">
                <Icon size={20} className="text-green-700" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 text-sm">{label}</h3>
                <p className="text-xs text-gray-500">{desc}</p>
              </div>
            </div>
            <div className="mt-auto">
              <DocsPortalButton rol={rol} />
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
