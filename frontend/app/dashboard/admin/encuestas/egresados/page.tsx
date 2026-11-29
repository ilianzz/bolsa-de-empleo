"use client";

import EncuestasAdminManager from "@/components/admin/encuestas/EncuestasAdminManager";

export default function EncuestasEgresadosPage() {
    return (
        <EncuestasAdminManager
            userRole="egresado"
            title="Encuestas de Egresados"
            subtitle="Crea, edita, activa y elimina encuestas dirigidas a egresados"
        />
    );
}
