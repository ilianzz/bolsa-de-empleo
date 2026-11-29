"use client";

import { UserPlus } from "lucide-react";
import HelpTemplate from "@/components/help-template/HelpTemplate";

export default function RegistroAyudaPage() {

    const steps = [
        {
            title: "Entra a Registrarse y elige tu rol",
            description: "Ve a Inicio → Registrarse o /register. Elige \"Soy Egresado\" si eres graduado ITP o \"Soy Empresa\" si buscas talento. Cada rol tiene requisitos y tiempos de aprobación distintos.",
        },
        {
            title: "Si eres Egresado: verifica tu documento",
            description: "Selecciona tipo (CC, CE, etc.) y escribe tu número. El sistema busca en la base ITP. • Si apareces (Encontado): se pre-llenan nombre, apellido, celular y correo. • Si NO apareces: verás \"No encontrado\" y un formulario corto para solicitar registro manual (nombres, apellidos, correo, celular).",
        },
        {
            title: "Valida tu correo con OTP (6 dígitos)",
            description: "Haz clic en \"Enviar código\", revisa tu bandeja y Spam/Promociones. El código expira en minutos y puedes reenviarlo. Ingresa los 6 dígitos y confirma: verás el check verde \"Verificado\". Sin esto no puedes continuar.",
        },
        {
            title: "Completa y envía la solicitud",
            description: "Revisa que nombres/apellidos/correo/celular estén correctos. Haz clic en \"Solicitar Acceso\". Si ya tienes cuenta activa, el sistema te avisará con el modal \"Cuenta activa\" para ir a Iniciar sesión.",
        },
        {
            title: "Si eres Empresa: formulario por pasos",
            description: "Paso 1-3: datos legales (razón social, NIT, sector), contacto y datos adicionales dinámicos según configuración. Verás el aviso \"Validación de Seguridad\". No puedes omitir campos obligatorios marcados con *.",
        },
        {
            title: "Espera la aprobación (24-48 h hábiles)",
            description: "Quedas en estado Pendiente. Un administrador valida identidad, correo y NIT. Recibirás un email de activación. Si es rechazado verás el motivo (ej. datos inconsistentes) y podrás corregir y reenviar. Mientras tanto no podrás iniciar sesión.",
        },
        {
            title: "Activa e ingresa",
            description: "Con la cuenta activa, ve a Ingresar → elige tu rol (Egresado/Empresa) → usa el correo y contraseña registrados. Si olvidas la contraseña usa \"¿Olvidaste tu contraseña?\" en el login.",
        },
    ];

    return (
        <HelpTemplate
            title={"¿Cómo registrarme?"}
            description={"Guía clara para egresados y empresas: verificación de documento, OTP, solicitud manual y tiempos reales de aprobación."}
            icon={UserPlus}
            steps={steps}
            importantNote={"Usa datos reales y un correo que revises a diario. Para egresados, el documento debe coincidir con el registrado en ITP. Si no apareces, la solicitud manual es revisada por la Oficina de Egresados en 24-48 h. Dudas: atencionalusuario@itp.edu.co (revisa Spam antes)."}
            nextHelp={{ title: "Preguntas frecuentes", href: "/ayuda/preguntas-frecuentes" }}
        />
    );
}
