"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle, ArrowRight } from "lucide-react";
import { EmpresaFormData } from "./types";

interface SuccessScreenProps {
    selectedRole: 'egresado' | 'empresa' | null;
    empresaData: EmpresaFormData;
    isSolicitud?: boolean;
}

export default function SuccessScreen({ selectedRole, empresaData, isSolicitud }: SuccessScreenProps) {

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center py-12 px-4">
            <div className={`bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-gray-500 animate-in zoom-in duration-500`}>
                <div className={`size-20 ${selectedRole === 'empresa' ? 'bg-blue-100' : 'bg-green-100'} rounded-full flex items-center justify-center mx-auto mb-6`}>
                    <CheckCircle className={`size-10 ${selectedRole === 'empresa' ? 'text-blue-600' : 'text-green-600'}`} />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">{"¡Registro Exitoso!"}</h2>

                {selectedRole === 'empresa' ? (
                    <div>
                        <p className="text-gray-600 text-lg">
                            {`La solicitud de registro para ${empresaData.razon_social} ha sido recibida correctamente.`}
                        </p>
                        <div className="bg-blue-50 p-4 rounded-lg mt-4 text-left border-l-4 border-blue-400">
                            <h4 className="text-blue-900 font-bold text-sm mb-1">{"Validación de Seguridad"}</h4>
                            <p className="text-blue-800 text-sm">
                                {"Tu cuenta se encuentra en estado Pendiente. Un administrador de UniPutumayo revisará los datos y activará tu perfil en un plazo de 24-48 horas."}
                            </p>
                        </div>
                    </div>
                ) : isSolicitud ? (
                    <div>
                        <p className="text-gray-600 text-lg">
                            {"Tu solicitud de registro ha sido recibida. Un administrador revisará tus datos y activará tu cuenta en un plazo de 24-48 horas."}
                        </p>
                        <div className="bg-blue-50 p-4 rounded-lg mt-4 text-left border-l-4 border-blue-400">
                            <h4 className="text-blue-900 font-bold text-sm mb-1">{"Validación de Seguridad"}</h4>
                            <p className="text-blue-800 text-sm">
                                {"Tu cuenta se encuentra en estado Pendiente. Un administrador de UniPutumayo revisará los datos y activará tu perfil en un plazo de 24-48 horas."}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div>
                        <p className="text-gray-600">
                            {"Tu cuenta ha sido creada exitosamente. Hemos enviado un correo de verificación a tu dirección institucional."}
                        </p>
                        <div className="bg-green-50 p-4 rounded-lg mt-4 text-left border-l-4 border-green-400">
                            <h4 className="text-green-900 font-bold text-sm mb-1">{"Verificar tu información"}</h4>
                            <p className="text-green-800 text-sm">
                                {"Revisa tu bandeja de entrada y carpeta de spam para confirmar tu correo electrónico."}
                            </p>
                        </div>
                    </div>
                )}

                <div className="mt-8 pt-6 border-t border-gray-100">
                    <Link
                        href="/login"
                        className="inline-flex items-center px-6 py-3 bg-primary-green text-white font-medium rounded-md hover:bg-green-600 transition-colors"
                    >
                        {"Ir a Iniciar Sesión"}
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </div>
            </div>
        </div>
    );
}
