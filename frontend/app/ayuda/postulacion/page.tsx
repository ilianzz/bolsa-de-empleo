"use client";

import { Send } from "lucide-react";
import HelpTemplate from "@/components/help-template/HelpTemplate";

export default function PostulacionAyudaPage() {

    const steps = [
        {
            title: "Ten tu perfil egresado activo y completo",
            description: "Ingresa con tu rol Egresado. Completa Mi información (datos personales, académicos ITP, experiencia) y sube foto/CV (PDF hasta 10MB en /cv_egresados). Un perfil completo aumenta el ranking IA (1-5 estrellas) y tu visibilidad en el perfil público.",
        },
        {
            title: "Explora la Bolsa de Empleo con filtros inteligentes",
            description: "Ve a Bolsa de Empleo → busca por palabra clave, categoría, ciudad, modalidad, tipo de contrato y rango salarial. Usa \"Recomendadas por carrera\" (cruza tus programas ITP con la vacante) y guarda ofertas con el ícono Bookmark para revisar luego.",
        },
        {
            title: "Revisa el detalle y verifica requisitos",
            description: "Abre la vacante: lee funciones, requisitos, vacantes, cierre y campos extra que pide la empresa (ej. portafolio). Revisa si tu perfil cumple: si faltan datos, el sistema te pedirá completarlos antes de postular.",
        },
        {
            title: "Postúlate en un clic y confirma",
            description: "Haz clic en \"Postularme\" → confirma. El sistema evita duplicados (índice único egresado+convocatoria) y crea tu postulación en estado Postulado. Recibirás un email de confirmación. Si la vacante ya cerró o no está aprobada, no podrás postular.",
        },
        {
            title: "Haz seguimiento en tu panel",
            description: "Ve a Dashboard Egresado → Postulaciones: verás estado (Postulado/En revisión/Considerado/Contratado/Rechazado), ranking de estrellas, análisis IA y mensajes de la empresa. Puedes cancelar solo si aún está Postulado y subir/actualizar tu CV en las primeras 24h (ventana editable).",
        },
        {
            title: "Si eres seleccionado: contrato y feedback",
            description: "La empresa puede moverte a Contratado y generar el flujo de contratos. Recibirás notificaciones por correo en cada cambio (CV visto, seleccionado, rechazado). Mantén tu correo verificado y revisa Spam.",
        },
    ];

    return (
        <HelpTemplate
            title={"¿Cómo postularme? (Guía Egresado)"}
            description={"De perfilar tu hoja de vida a hacer seguimiento y recibir notificaciones, paso a paso sin perderte."}
            icon={Send}
            steps={steps}
            importantNote={"No puedes postular dos veces a la misma convocatoria. Mantén tu CV actualizado (máx 10MB PDF) y tu perfil público visible para que las empresas te encuentren. Si ves \"Ya postulado\", ya estás participando."}
            nextHelp={{ title: "Preguntas frecuentes", href: "/ayuda/preguntas-frecuentes" }}
        />
    );
}
