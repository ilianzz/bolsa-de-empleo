"use client";

import { CheckCircle2, XCircle, Shield, User, Mail, Clock } from "lucide-react";
import { EgresadoDetalleResponse } from "@/lib/adminApi";
import { Badge } from "@/components/ui/badge";
import { Divider, Campo } from "./shared";

export function TabSistema({ d }: { d: EgresadoDetalleResponse }) {
    const u = d.usuario;

    return (
        <div className="space-y-4">
            <Divider title="Estado del Egresado" />
            <div className="grid grid-cols-1 gap-3">
                <div className="bg-gray-50 rounded-xl p-3 border border-gray-500">
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Perfil</p>
                    {d.is_active
                        ? <><CheckCircle2 size={14} className="text-emerald-500 inline mr-1" /><span className="text-xs font-bold text-emerald-600">Activo</span></>
                        : <><XCircle size={14} className="text-red-400 inline mr-1" /><span className="text-xs font-bold text-red-500">Inactivo</span></>
                    }
                </div>
            </div>

            <Divider title="Cuenta de Usuario" />
            {u ? (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                        <Shield size={14} className="text-blue-600" />
                        <span className="text-xs font-bold text-blue-700">Cuenta Registrada</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <Campo label="Email" value={u.email} icon={Mail} />
                        <div className="flex gap-2 flex-wrap">
                            <Badge variant={u.is_active ? "success" : "destructive"}>{u.is_active ? "Activo" : "Inactivo"}</Badge>
                            <Badge variant={u.is_verified ? "info" : "warning"}>{u.is_verified ? "Verificado" : "Sin verificar"}</Badge>
                            {u.must_change_password && (
                                <Badge variant="warning">Debe cambiar contraseña</Badge>
                            )}
                        </div>
                        <Campo label="Último Login" value={u.last_login ? new Date(u.last_login).toLocaleString("es-CO") : "Nunca"} icon={Clock} />
                        <Campo label="Cuenta creada" value={new Date(u.created_at).toLocaleDateString("es-CO")} icon={Clock} />
                    </div>
                </div>
            ) : (
                <div className="bg-gray-50 rounded-xl p-4 border border-dashed border-gray-200 text-center">
                    <User size={22} className="mx-auto text-gray-200 mb-2" />
                    <p className="text-xs font-medium text-gray-400">Sin cuenta registrada en la plataforma</p>
                    <p className="text-[10px] text-gray-300 mt-1">Este egresado existe en la base académica pero no ha creado sesión.</p>
                </div>
            )}

            <Divider title="Fechas de Registro" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Campo label="Creado" value={d.created_at ? new Date(d.created_at).toLocaleDateString("es-CO") : undefined} icon={Clock} />
                <Campo label="Actualizado" value={d.updated_at ? new Date(d.updated_at).toLocaleDateString("es-CO") : undefined} />
            </div>
        </div>
    );
}
