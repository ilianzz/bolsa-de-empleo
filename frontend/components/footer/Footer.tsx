"use client";

import { MapPin, Phone, Mail } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function Footer() {

    return (
        <footer className="text-white pt-16 pb-8" style={{ backgroundColor: '#231F20' }} suppressHydrationWarning={true}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
                    <div>
                        <div className="mb-6">
                            <Image
                                src="/img_uniputumayo/Logo_footer.png"
                                alt="UniPutumayo"
                                width={200}
                                height={60}
                                sizes="200px"
                                className="object-contain w-[160px] sm:w-[200px] h-auto"
                                priority
                            />
                        </div>
                        <p className="text-gray-300 text-sm leading-relaxed mb-6">
                            {"Institución de educación superior comprometida con el desarrollo social y profesional del departamento del Putumayo."}
                        </p>
                    </div>
                    <nav aria-label={"Plataforma"}>
                        <h2 className="font-bold text-lg mb-6">{"Plataforma"}</h2>
                        <ul className="space-y-3 text-sm text-gray-300" role="list">
                            <li><Link href="/bolsa-de-empleo" className="hover:text-primary-green transition-colors">{"Ofertas Laborales"}</Link></li>
                            <li><Link href="/register" className="hover:text-primary-green transition-colors">{"Registrar Empresa"}</Link></li>
                            <li><Link href="/acerca-de" className="hover:text-primary-green transition-colors">{"Acerca de"}</Link></li>
                            <li><Link href="/ayuda/registro" className="hover:text-primary-green transition-colors">{"Cómo registrarse"}</Link></li>
                            <li><Link href="/ayuda/convocatoria" className="hover:text-primary-green transition-colors">{"Cómo publicar convocatorias"}</Link></li>
                            <li><Link href="/ayuda/postulacion" className="hover:text-primary-green transition-colors">{"Cómo postularse"}</Link></li>
                            <li><Link href="/ayuda/preguntas-frecuentes" className="hover:text-primary-green transition-colors">{"Preguntas frecuentes"}</Link></li>
                        </ul>
                    </nav>
                    <nav aria-label={"Página Principal"}>
                        <h2 className="font-bold text-lg mb-6">{"Página Principal"}</h2>
                        <ul className="space-y-3 text-sm text-gray-300" role="list">
                            <li><Link href="https://itp.edu.co/ITP2022/" className="hover:text-primary-green transition-colors">https://www.itp.edu.co</Link></li>
                        </ul>
                    </nav>
                    <div>
                        <h2 className="font-bold text-lg mb-6">{"Contacto Institucional"}</h2>
                        <ul className="space-y-4 text-sm text-gray-300" role="list">
                            <li className="flex items-start gap-3">
                                <MapPin size={18} className="text-primary-green shrink-0 mt-0.5" />
                                <span>Mocoa Putumayo
                                    <br />
                                    Sede Principal: &quot;Aire Libre&quot; Barrio Luis Carlos Galán.</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Phone size={18} className="text-primary-green shrink-0" />
                                <span>{"Teléfono fijo: 4296105"}</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Mail size={18} className="text-primary-green shrink-0" />
                                <span>{"Email: atencionalusuario@itp.edu.co"}</span>
                            </li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-gray-700 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-gray-400">
                    <p>{"© 2026 Bolsa de Empleo - UniPutumayo."}</p>
                    <div className="flex gap-6 mt-4 md:mt-0">
                        <p className="text-gray-400">{"Diseñado y Desarrollado por:"}</p>
                        <Link href="/acerca-de" className="text-gray-300 hover:text-primary-green transition-colors">{"Nicolas Mueses"}</Link>
                        <Link href="/acerca-de" className="text-gray-300 hover:text-primary-green transition-colors">{"Samuel Anacona"}</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
