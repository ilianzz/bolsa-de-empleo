"use client";

import { Briefcase } from "lucide-react";
import HelpTemplate from "@/components/help-template/HelpTemplate";

export default function ConvocatoriaAyudaPage() {

    const steps = [
        {
            title: "Requisitos: cuenta empresa aprobada",
            description: "Solo empresas con estado Aprobada pueden publicar. Si estás Pendiente o Rechazada, primero completa tu perfil y espera el correo de activación (24-48 h). Inicia sesión en Ingresar → Empresa.",
        },
        {
            title: "Entra a Mis Convocatorias",
            description: "En tu Dashboard Empresa → Convocatorias verás listado, filtros y estado de cada oferta (Pendiente/Aprobada/Rechazada/Con observaciones).",
        },
        {
            title: "Crea nueva oferta: información básica",
            description: "Haz clic en \"Crear convocatoria\". Completa: título claro, descripción, requisitos, funciones/cargo, vacantes (1+), fecha de cierre y modalidad (Presencial/Híbrida/Remota) y tipo de contrato.",
        },
        {
            title: "Salario, ubicación y categorías",
            description: "Indica salario mín/máx (puedes ocultar salario), ubicación y selecciona categorías (ej. Sistemas, Salud) que coinciden con las carreras ITP. El sector se lista desde categorías públicas.",
        },
        {
            title: "Flyer opcional y requisitos de postulación",
            description: "Sube flyer/imagen (JPG/PNG/WebP/SVG hasta 5MB, se guarda en Cloudinary). Elige campos extra que exigirás al postular (ej. portafolio). Si no subes flyer, se usa placeholder.",
        },
        {
            title: "Publica y espera revisión administrativa",
            description: "Al guardar queda en Pendiente. Un administrador revisa coherencia, lenguaje y riesgos (NSFW/estafa). Puede: Aprobar (se publica en Bolsa de Empleo), Observar (puedes editar y reenviar) o Rechazar (verás motivo detallado por correo). Tiempo típico: hasta 48 h hábiles.",
        },
        {
            title: "Gestiona candidatos y cierra el proceso",
            description: "Desde el detalle de la convocatoria mira postulantes, revisa CV/perfil, cambia estados (En revisión/Seleccionado/Rechazado) y cierra la selección cuando llenes vacantes. Las notificaciones llegan por correo al egresado.",
        },
    ];

    return (
        <HelpTemplate
            title={"¿Cómo registrar una convocatoria?"}
            description={"Guía completa para empresas aprobadas: desde requisitos previos hasta revisión, edición y cierre de selección."}
            icon={Briefcase}
            steps={steps}
            importantNote={"Una oferta rechazada no se borra: edítala según las observaciones y vuelve a enviar. Mantén salario y vacantes realistas; las ofertas poco claras son observadas. Soporte: atencionalusuario@itp.edu.co"}
            nextHelp={{ title: "Cómo ser parte de una convocatoria", href: "/ayuda/postulacion" }}
        />
    );
}
