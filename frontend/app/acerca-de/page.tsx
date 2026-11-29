"use client";

import Image from "next/image";
import { Mail, MessageCircle, Linkedin, Github, UserCircle } from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";

interface ProfileCardProps {
    name: string;
    tag: string;
    jobTitle: string;
    imageUrl?: string;
    buttons?: ("mail" | "whatsapp" | "linkedin" | "github")[];
    delay?: number;
    email?: string;
    whatsapp?: string;
    linkedin?: string;
    github?: string;
}

const socialConfig = {
    mail: { icon: Mail, hoverBg: "hover:bg-primary-blue", label: "mail" },
    linkedin: { icon: Linkedin, hoverBg: "hover:bg-blue-600", label: "linkedin" },
    github: { icon: Github, hoverBg: "hover:bg-gray-900", label: "github" },
    whatsapp: { icon: MessageCircle, hoverBg: "hover:bg-green-500", label: "whatsapp" },
} as const;

const ProfileCard = ({ name, tag, jobTitle, imageUrl, buttons = ["mail"], delay = 0, email, whatsapp, linkedin, github }: ProfileCardProps) => {

    return (
        <m.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: delay }}
            className="group relative w-full max-w-[260px]"
        >
            {/* Gradient accent bar */}
            <div className="absolute top-0 left-8 right-8 h-1 bg-gradient-to-r from-primary-blue/40 via-primary-blue to-primary-blue/40 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-500 scale-x-0 group-hover:scale-x-100 borde"/>
            {/* Card de equipo */}
            <div className="relative bg-panel-bg rounded-2xl px-5 pb-5 pt-13 h-[230px] border border-gray-800/60 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-primary-blue/20 transition-all duration-500 flex flex-col items-center text-center">
                {/* Avatar */}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 size-20 rounded overflow-hidden shadow-lg bg-gray-50">
                        {imageUrl ? (
                            <Image
                                src={imageUrl}
                                alt={name}
                                fill
                                sizes="80px"
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                <UserCircle className="size-10 text-gray-300" />
                            </div>
                        )}
                    </div>

                {/* Tag */}
                <span className="inline-block px-2.5 py-0.5 text-[9px] font-black text-primary-blue bg-primary-blue/5 rounded-full uppercase tracking-widest border border-primary-blue/10 mb-2.5">
                    {tag}
                </span>

                {/* Name */}
                <h3 className="text-base font-bold text-gray-900 leading-tight mb-0.5">{name}</h3>

                {/* Role */}
                <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">{jobTitle}</p>

                {/* Social buttons */}
                <div className="flex items-center gap-1.5 mt-4 pt-3.5 border-t border-gray-50 w-full justify-center">
                    {buttons.map((btn) => {
                        const cfg = socialConfig[btn];
                        const href = btn === "mail" && email
                            ? `https://mail.google.com/mail/?view=cm&fs=1&to=${email}`
                            : btn === "whatsapp" && whatsapp
                            ? whatsapp
                            : btn === "linkedin" && linkedin
                            ? linkedin
                            : btn === "github" && github
                            ? github
                            : null;
                        if (!href) return null;
                        const Icon = cfg.icon;
                        return (
                            <button
                                type="button"
                                key={btn}
                                onClick={() => window.open(href, "_blank")}
                                title={"Correo"}
                                className={`p-2 text-gray-400 ${cfg.hoverBg} hover:text-white rounded-xl transition-all duration-300`}
                            >
                                <Icon size={16} />
                            </button>
                        );
                    })}
                </div>
            </div>
        </m.div>
    );
};

export default function AcercaDePage() {

    return (
        <main className="min-h-screen bg-background py-16 sm:py-20 px-4 sm:px-6 lg:px-8 overflow-hidden" suppressHydrationWarning>
            <LazyMotion features={domAnimation}>
                <div className="max-w-[1000px] mx-auto">
                    <m.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
                        className="mb-24"
                    >
                        <div className="text-center mb-10">
                            <div className="mb-4">
                                <span className="text-primary-blue font-bold text-[11px] uppercase tracking-widest">{"LA PLATAFORMA"}</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight leading-tight mb-6">
                                {"Sistema de Bolsa de Empleo y Seguimiento de"}<br />
                                <span className="text-primary-blue">{"Egresados UNIPUTUMAYO"}</span>
                            </h2>
                        </div>

                        <div className="bg-panel-bg p-8 sm:p-10 rounded-2xl border border-gray-800/60 shadow-xl text-center sm:text-left">
                            <p className="text-black sm:text-[17px] leading-relaxed mb-5">
                                Este sistema es una herramienta tecnológica integral diseñada para fortalecer el vínculo entre EL <span className="font-extrabold text-foreground">INSTITUCIÓN UNIVERSITARIO DEL PUTUMAYO</span> y sus profesionales. Nuestro propósito es facilitar la conexión directa y efectiva entre el talento humano formado en nuestra institución y el sector productivo regional y nacional.
                            </p>
                            <p className="text-black sm:text-[17px] leading-relaxed mb-5">
                                {"A través de un entorno seguro y moderno, las empresas aliadas pueden publicar convocatorias laborales exclusivas e identificar perfiles de alta calidad para sus organizaciones. Simultáneamente, brindamos a nuestros egresados una plataforma donde pueden destacar su hoja de vida académica y profesional, postulándose activamente a diversas oportunidades."}
                            </p>
                            <p className="text-black sm:text-[17px] leading-relaxed">
                                {"Más allá de la empleabilidad, esta solución permite a la institución realizar un análisis constante del impacto de sus programas académicos en el mercado laboral garantizando un proceso de mejora continua en la educación de la región."}
                            </p>
                        </div>
                    </m.div>

                    <m.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="py-10 border-t border-gray-200 mb-6"
                    />

                    <m.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-100px" }}
                        transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
                        className="text-center mb-16"
                    >
                        <div className="mb-4">
                            <span className="text-primary-blue font-bold text-[11px] uppercase tracking-widest">{"EQUIPO"}</span>
                        </div>
                        <h1 className="text-4xl sm:text-[44px] font-extrabold text-foreground tracking-tight leading-tight mb-4">
                            {"Las personas detrás de este"}<br />
                            <span className="text-primary-blue">{"Gran Proyecto"}</span>
                        </h1>
                    </m.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
                        <div className="lg:mt-20">
                            <ProfileCard
                                name="MSc. Jhon Henry Cuellar Portilla"
                                tag={"DIRECTOR DE PROYECTO"}
                                jobTitle={"Investigador Principal"}
                                imageUrl="/img_devs_core/Jhon_Cuellar.webp"
                                buttons={["mail"]}
                                email="jcuellar@itp.edu.co"
                                delay={0.1}
                            />
                        </div>
                        <div className="lg:mt-0">
                            <ProfileCard
                                name="David Nicolas Mueses Muchavisoy"
                                tag={"DESARROLLADOR"}
                                jobTitle={"Tecnólogo en desarrollo de software"}
                                imageUrl="/img_devs_core/Nicolas_Mueses.webp"
                                buttons={["mail"]}
                                email="dnmueses23@itp.edu.co"
                                delay={0.3}
                            />
                        </div>
                        <div className="lg:mt-0">
                            <ProfileCard
                                name="Joan Samuel Anacona Narvaez"
                                tag={"DESARROLLADOR"}
                                jobTitle={"Tecnólogo en desarrollo de software"}
                                imageUrl="/img_devs_core/Joan_Anacona.webp"
                                buttons={["mail"]}
                                email="sjoansamuel312@gmail.com"
                                delay={0.4}
                            />
                        </div>
                        <div className="lg:mt-20">
                            <ProfileCard
                                name="Blanca Mirtha Andrade Martinez"
                                tag={"OFICINA DE EGRESADOS"}
                                jobTitle={"Oficina de Egresados"}
                                imageUrl="/img_devs_core/Mirtha_Andrade.webp"
                                buttons={["mail"]}
                                email="bmandrade@itp.edu.co"
                                delay={0.2}
                            />
                        </div>
                    </div>
                </div>
            </LazyMotion>
        </main>
    );
}
