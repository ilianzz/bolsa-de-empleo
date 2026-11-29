"use client";

import { AlertCircle, CheckCircle2, Loader2, UserCheck } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";
import type { SolicitudEstado, Step1Action } from "./state";

interface Props {
    solicitudEstado: SolicitudEstado;
    dispatch: React.Dispatch<Step1Action>;
}

function close(dispatch: React.Dispatch<Step1Action>) {
    dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "idle" });
}

export default function StatusModals({ solicitudEstado, dispatch }: Props) {
    if (solicitudEstado === "enviando") {
        return (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
                <Loader2 size={20} className="text-blue-600 animate-spin" />
                <p className="text-sm text-blue-800 font-medium">Enviando solicitud...</p>
            </div>
        );
    }

    return (
        <>
            <ModalShell
                open={solicitudEstado === "enviado"}
                onClose={() => close(dispatch)}
                maxWidth="md"
            >
                <div className="text-center py-4">
                    <div className="size-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 size={40} className="text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">Solicitud enviada exitosamente</h3>
                    <p className="text-gray-600 text-base">
                        Hemos recibido tu solicitud de registro. Un administrador de UniPutumayo revisará los datos y activará tu perfil en un plazo de 24-48 horas.
                    </p>
                    <div className="bg-green-50 p-4 rounded-lg mt-4 text-left border-l-4 border-green-400">
                        <h4 className="text-green-900 font-bold text-sm mb-1">Proceso de Activación:</h4>
                        <p className="text-green-800 text-sm">
                            Tu cuenta se encuentra en estado <strong>Pendiente</strong>. Recibirás un correo electrónico cuando tu perfil haya sido activado.
                        </p>
                    </div>
                </div>
            </ModalShell>

            <ModalShell
                open={solicitudEstado === "cuenta_activa"}
                onClose={() => close(dispatch)}
                maxWidth="md"
            >
                <div className="text-center py-4">
                    <div className="size-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <UserCheck size={40} className="text-amber-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">Ya tienes una cuenta activa</h3>
                    <p className="text-gray-600 text-base">
                        Ya existe un perfil activo con tus datos. Puedes iniciar sesión con tu correo electrónico.
                    </p>
                    <div className="bg-amber-50 p-4 rounded-lg mt-4 text-left border-l-4 border-amber-400">
                        <h4 className="text-amber-900 font-bold text-sm mb-1">Siguiente Paso:</h4>
                        <p className="text-amber-800 text-sm">
                            Dirígete a la página de inicio de sesión para acceder a tu perfil y explorar las oportunidades disponibles.
                        </p>
                    </div>
                </div>
            </ModalShell>

            <ModalShell
                open={solicitudEstado === "error"}
                onClose={() => close(dispatch)}
                maxWidth="md"
                title="Error al procesar la solicitud"
            >
                <div className="flex flex-col items-center gap-4 py-2">
                    <div className="size-16 bg-red-100 rounded-full flex items-center justify-center">
                        <AlertCircle size={32} className="text-red-600" />
                    </div>
                    <p className="text-gray-600 text-center">
                        Ocurrió un error al enviar la solicitud. Intenta nuevamente más tarde.
                    </p>
                </div>
            </ModalShell>
        </>
    );
}
