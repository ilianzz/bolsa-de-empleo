"use client";

import { UserPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SolicitudEstado, Step1Action } from "./state";

interface Props {
    mostrarFormRegistro: boolean;
    registroFormData: Record<string, unknown>;
    registroFormErrors: Record<string, string>;
    solicitudEstado: SolicitudEstado;
    solicitudMensaje: string;
    dispatch: React.Dispatch<Step1Action>;
    onRegistroChange: (name: string, value: unknown) => void;
    onSolicitarRegistroBasico: () => void;
}

export default function NoEncontradoSection({
    mostrarFormRegistro, registroFormData, registroFormErrors,
    solicitudEstado, solicitudMensaje, dispatch,
    onRegistroChange, onSolicitarRegistroBasico,
}: Props) {

    return (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
                <UserPlus size={24} className="text-amber-600" />
                <div>
                    <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wider">{"No encontrado en el sistema"}</h3>
                    <p className="text-xs text-amber-600">{"No hemos encontrado tus datos. Registra tu información para continuar."}</p>
                </div>
            </div>

            {!mostrarFormRegistro ? (
                <Button onClick={() => dispatch({ type: "SET_MOSTRAR_FORM_REGISTRO", payload: true })}
                    type="button"
                    className="w-full">
                    {"Registrar Nueva Solicitud"}
                </Button>
            ) : (
                <div className="bg-white rounded-xl p-4 space-y-3 border border-amber-100">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Nombres"} *</label>
                            <input type="text" value={((registroFormData["nombres"] as string) || "").toUpperCase()}
                                onChange={(e) => onRegistroChange("nombres", e.target.value.toUpperCase())}
                                className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm outline-none uppercase" />
                            {registroFormErrors["nombres"] && <p className="text-[10px] text-red-500 mt-1">{registroFormErrors["nombres"]}</p>}
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Apellidos"} *</label>
                            <input type="text" value={((registroFormData["apellidos"] as string) || "").toUpperCase()}
                                onChange={(e) => onRegistroChange("apellidos", e.target.value.toUpperCase())}
                                className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm outline-none uppercase" />
                            {registroFormErrors["apellidos"] && <p className="text-[10px] text-red-500 mt-1">{registroFormErrors["apellidos"]}</p>}
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Correo Electrónico"} *</label>
                        <input type="email" value={(registroFormData["email"] as string) || ""}
                            onChange={(e) => onRegistroChange("email", e.target.value)}
                            className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm outline-none" />
                        {registroFormErrors["email"] && <p className="text-[10px] text-red-500 mt-1">{registroFormErrors["email"]}</p>}
                    </div>

                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Celular"}</label>
                        <input type="tel" value={(registroFormData["celular"] as string) || ""}
                            onChange={(e) => onRegistroChange("celular", e.target.value)}
                            className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm outline-none" />
                    </div>

                    <Button onClick={onSolicitarRegistroBasico} disabled={solicitudEstado === "enviando"}
                        type="button"
                        className="w-full mt-2">
                        {solicitudEstado === "enviando" ? <Loader2 size={16} className="animate-spin" /> : null}
                        {"Solicitar Registro"}
                    </Button>
                </div>
            )}
        </div>
    );
}
