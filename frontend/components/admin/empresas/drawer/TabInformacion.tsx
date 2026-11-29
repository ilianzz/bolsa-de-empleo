"use client";
import { Building2, BadgeInfo, Hash, MapPin, Phone, Mail, User, Globe, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Divider, Campo } from "./shared";

export function TabInformacion({ d }: { d: Record<string, unknown> }) {
    const estado = d.estado as string;
    return (
        <div className="space-y-4">
            <Divider title="Información General" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Campo label="Razón Social" value={d.razon_social as string} icon={Building2} />
                <Campo label="NIT" value={d.nit as string} icon={Hash} />
                <Campo label="Estado" icon={BadgeInfo}
                    value={<Badge variant={estado === "aprobada" ? "success" : estado === "suspendida" ? "warning" : estado === "rechazada" ? "destructive" : "outline"} className="capitalize">{estado}</Badge>}
                />
                <Campo label="Sector" value={d.sector as string} icon={Globe} />
                <Campo label="Ciudad" value={d.ciudad as string} icon={MapPin} />
                <Campo label="Departamento" value={d.departamento as string} icon={MapPin} />
            </div>

            <Divider title="Contacto" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Campo label="Nombre Contacto" value={d.nombre_contacto as string} icon={User} />
                <Campo label="Cargo Contacto" value={d.cargo_contacto as string} icon={User} />
                <Campo label="Email Contacto" value={d.email_contacto as string} icon={Mail} />
                <Campo label="Teléfono" value={d.telefono as string} icon={Phone} />
            </div>

            {!!d.descripcion && (
                <>
                    <Divider title="Descripción" />
                    <div className="flex items-start gap-2 bg-gray-50 rounded-xl p-3 border border-gray-500">
                        <FileText size={14} className="text-gray-400 mt-0.5 shrink-0" />
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{d.descripcion as string}</p>
                    </div>
                </>
            )}
        </div>
    );
}
