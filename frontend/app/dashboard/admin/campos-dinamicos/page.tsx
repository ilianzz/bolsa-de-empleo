import React, { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { CamposDinamicosClient } from "./CamposDinamicosClient";

/**
 * Página principal de Campos Dinámicos (Server Component).
 * Envuelve el componente de cliente en Suspense para manejar useSearchParams() correctamente.
 */
export default function CamposDinamicosPage() {
    return (
        <Suspense fallback={
            <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="animate-spin text-brand-dark mb-4" size={40} />
                <p className="text-gray-500 font-medium">Iniciando panel de configuración...</p>
            </div>
        }>
            <CamposDinamicosClient />
        </Suspense>
    );
}
