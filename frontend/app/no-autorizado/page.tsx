// IMPORTACIONES
import Link from "next/link";
import { ShieldX } from "lucide-react";

// COMPONENTE PRINCIPAL
export default function NoAutorizado() {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
                <ShieldX className="mx-auto size-16 text-red-400 mb-4" />
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Acceso no autorizado</h1>
                <p className="text-gray-500 mb-6">No tienes permisos para acceder a esta página.</p>
                <Link href="/" className="inline-flex items-center px-4 py-2 bg-primary-green text-white rounded-md font-medium hover:bg-green-600 transition-colors">
                    Volver al inicio
                </Link>
            </div>
        </div>
    );
}
