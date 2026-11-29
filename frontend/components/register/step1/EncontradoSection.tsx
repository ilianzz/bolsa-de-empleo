"use client";

import { CheckCircle2, Mail, Smartphone, Loader2, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RegisterFormData } from "../types";
import type { SolicitudEstado, Step1Action } from "./state";

interface Props {
    formData: RegisterFormData;
    onFormDataChange?: (updates: Partial<RegisterFormData>) => void;
    camposVerificados: Record<string, boolean>;
    otpEnviado: boolean;
    otpCargando: boolean;
    otpCodigo: string;
    otpError: string;
    solicitudEstado: SolicitudEstado;
    solicitudMensaje: string;
    dispatch: React.Dispatch<Step1Action>;
    onEnviarOTP: () => void;
    onConfirmarOTP: () => void;
    onSolicitarAcceso: () => void;
}

export default function EncontradoSection({
    formData, onFormDataChange, camposVerificados,
    otpEnviado, otpCargando, otpCodigo, otpError,
    solicitudEstado, solicitudMensaje, dispatch,
    onEnviarOTP, onConfirmarOTP, onSolicitarAcceso,
}: Props) {

    return (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
                <CheckCircle2 size={24} className="text-green-600" />
                <div>
                    <h3 className="text-sm font-bold text-green-800 uppercase tracking-wider">{"Registrado en el sistema"}</h3>
                    <p className="text-xs text-green-600">{"Tus datos han sido encontrados. Completa los pasos para activar tu cuenta."}</p>
                </div>
            </div>

            <div className="bg-white rounded-xl p-4 space-y-3 border border-green-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Nombres"}</label>
                        <input type="text" value={formData.nombres || ""} readOnly
                            className="w-full mt-1 px-3 py-2 bg-gray-100 border border-gray-500 rounded-lg text-sm text-gray-500 cursor-not-allowed outline-none uppercase" />
                    </div>
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Apellidos"}</label>
                        <input type="text" value={formData.apellidos || ""} readOnly
                            className="w-full mt-1 px-3 py-2 bg-gray-100 border border-gray-500 rounded-lg text-sm text-gray-500 cursor-not-allowed outline-none uppercase" />
                    </div>
                </div>

                {formData.carreraPrincipal && (
                    <div>
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Carrera"}</label>
                        <input type="text" value={formData.carreraPrincipal} readOnly
                            className="w-full mt-1 px-3 py-2 bg-gray-100 border border-gray-500 rounded-lg text-sm text-gray-500 cursor-not-allowed outline-none" />
                    </div>
                )}

                <div className="space-y-1">
                    <div className="flex items-center justify-between">
                        <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Correo Electrónico"}</label>
                        {camposVerificados["email"] && (
                            <span className="flex items-center gap-1 text-[10px] text-green-600 font-semibold">
                                <ShieldCheck size={12} /> {"Verificado"}
                            </span>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <input type="email" value={formData.email || ""}
                            onChange={(e) => onFormDataChange?.({ email: e.target.value })}
                            className="flex-1 px-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm outline-none" />
                        {!camposVerificados["email"] && (
                            <button onClick={onEnviarOTP} disabled={otpCargando || !formData.email}
                                type="button"
                                className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1">
                                {otpCargando ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                                {"Validar"}
                            </button>
                        )}
                    </div>
                </div>

                {otpEnviado && !camposVerificados["email"] && (
                    <div className="bg-blue-50 rounded-lg p-3 space-y-2 border border-blue-100">
                        <p className="text-xs text-blue-700 font-medium">{"Ingresa el código enviado a tu correo"}</p>
                        <div className="flex gap-2">
                            <input type="text" value={otpCodigo} maxLength={6}
                                onChange={(e) => dispatch({ type: "SET_OTP_CODIGO", payload: e.target.value })}
                                placeholder={"000000"}
                                className="w-32 px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm text-center font-mono tracking-widest outline-none" />
                            <button onClick={onConfirmarOTP} disabled={otpCargando || otpCodigo.length < 6}
                                type="button"
                                className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50">
                                {otpCargando ? <Loader2 size={14} className="animate-spin" /> : "Confirmar"}
                            </button>
                        </div>
                        {otpError && <p className="text-xs text-red-600">{otpError}</p>}
                    </div>
                )}

                <div>
                    <label className="text-[10px] font-semibold text-gray-500 uppercase">{"Celular"}</label>
                    <input type="tel" value={formData.celular || ""}
                        onChange={(e) => onFormDataChange?.({ celular: e.target.value })}
                        className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-500 rounded-lg text-sm outline-none" />
                </div>
            </div>

            {camposVerificados["email"] && solicitudEstado === "idle" && (
                <Button onClick={onSolicitarAcceso}
                    type="button"
                    className="w-full">
                    <Send size={16} /> {"Solicitar Acceso"}
                </Button>
            )}
        </div>
    );
}
