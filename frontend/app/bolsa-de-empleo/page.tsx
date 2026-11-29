import React, { Suspense } from "react";
import { BolsaEmpleoClient } from "./BolsaEmpleoClient";

/**
 * Página principal de la Bolsa de Empleo (Server Component).
 * Envuelve el componente cliente en Suspense para manejar useSearchParams() correctamente.
 */
export default function BolsaEmpleoPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-gray-500">Cargando bolsa de empleo...</div>}>
            <BolsaEmpleoClient />
        </Suspense>
    );
}
