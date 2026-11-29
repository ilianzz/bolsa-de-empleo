import React, { Suspense } from "react";
import { EgresadoConvocatoriasClient } from "./EgresadoConvocatoriasClient";

/**
 * Página de Convocatorias para el Egresado (Server Component).
 * Envuelve el componente cliente en Suspense para manejar la carga inicial.
 */
export default function ConvocatoriasPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-gray-500">Cargando convocatorias...</div>}>
            <EgresadoConvocatoriasClient />
        </Suspense>
    );
}
