"use client";

import React from "react";
import { GraduationCap, Building2, ArrowRight } from "lucide-react";

interface RoleSelectorProps {
    onSelectRole: (role: 'egresado' | 'empresa') => void;
}

export default function RoleSelector({ onSelectRole }: RoleSelectorProps) {

    return (
        <div className="space-y-8 animate-in fade-in zoom-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                <button
                    type="button"
                    onClick={() => onSelectRole('egresado')}
                    className="group relative bg-white border-2 border-gray-500 p-8 rounded-2xl hover:border-primary-green hover:shadow-xl transition-all duration-300 text-left overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <GraduationCap size={120} />
                    </div>
                    <div className="bg-green-100 size-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                        <GraduationCap className="text-primary-green size-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{"Soy Egresado"}</h3>
                    <p className="text-gray-600 mb-6 leading-relaxed">
                        {"Accede a la bolsa de empleo, gestiona tu CV y mantente conectado con tu alma mater."}
                    </p>
                    <div className="flex items-center text-primary-green font-bold">
                        {"Empezar registro"} <ArrowRight className="ml-2 size-4" />
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() => onSelectRole('empresa')}
                    className="group relative bg-white border-2 border-gray-500 p-8 rounded-2xl hover:border-blue-500 hover:shadow-xl transition-all duration-300 text-left overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <Building2 size={120} />
                    </div>
                    <div className="bg-blue-100 size-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                        <Building2 className="text-blue-600 size-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{"Soy Empresa"}</h3>
                    <p className="text-gray-600 mb-6 leading-relaxed">
                        {"Publica ofertas laborales y encuentra el talento ideal entre nuestros graduados."}
                    </p>
                    <div className="flex items-center text-blue-600 font-bold">
                        {"Vincular empresa"} <ArrowRight className="ml-2 size-4" />
                    </div>
                </button>
            </div>

            <div className="bg-gray-50 p-6 rounded-xl border border-gray-500 flex items-start gap-4">
                <div className="p-2 bg-yellow-100 rounded-lg shrink-0">
                    <span className="text-yellow-700 text-xl">🎓</span>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 text-sm">{"¿Por qué registrarte?"}</h4>
                    <p className="text-gray-600 text-xs mt-1 leading-relaxed">
                        {"Únete a la red oficial de egresados y accede a oportunidades exclusivas de empleo, eventos y networking."}
                    </p>
                </div>
            </div>
        </div>
    );
}
