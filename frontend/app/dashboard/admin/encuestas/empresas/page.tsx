"use client";

import EncuestasAdminManager from "@/components/admin/encuestas/EncuestasAdminManager";

export default function EncuestasEmpresasPage() {
    return (
        <EncuestasAdminManager
            userRole="empresa"
            title="Encuestas de Empresas"
            subtitle="Crea, edita, activa y elimina encuestas dirigidas a empresas"
        />
    );
}
