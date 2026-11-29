import Image from "next/image";
import Link from "next/link";

export default function Convenios() {
    return (
        <section className="py-16 bg-background border-t border-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-10">
                    <h2 className="text-gray-900 text-3xl md:text-4xl font-extrabold tracking-tight leading-none">
                        Nuestros <span className="text-primary-blue">Convenios</span>
                    </h2>
                    <p className="text-gray-500 max-w-2xl mx-auto">
                        {"Alianzas estratégicas para fortalecer la empleabilidad y ofrecer mejores beneficios a nuestros egresados."}
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-10 md:gap-20">
                    <Link
                        href="https://personas.serviciodeempleo.gov.co/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block transition-transform hover:scale-105 hover:opacity-75 duration-300"
                        title={"Servicio de Empleo"}
                    >
                        <div className="relative h-28 w-64 md:h-36 md:w-80">
                            <Image
                                src="/img_convenios/logo-servicio-empleo.svg"
                                alt={"Servicio de Empleo"}
                                fill
                                sizes="(max-width: 768px) 80vw, (max-width: 1200px) 30vw, 320px"
                                className="object-contain"
                                quality={75}
                                loading="lazy"
                            />
                        </div>
                    </Link>
                    <Link
                        href="https://ape.sena.edu.co/spe-web/spe/cartelera"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block transition-transform hover:scale-105 hover:opacity-75 duration-300"
                        title={"Agencia Pública de Empleo SENA"}
                    >
                        <div className="relative h-28 w-64 md:h-36 md:w-80">
                            <Image
                                src="/img_convenios/Logo_APE_color.svg"
                                alt={"Agencia Pública de Empleo SENA"}
                                fill
                                sizes="(max-width: 768px) 80vw, (max-width: 1200px) 30vw, 320px"
                                className="object-contain"
                                quality={75}
                                loading="lazy"
                            />
                        </div>
                    </Link>
                </div>
            </div>
        </section>
    );
}
