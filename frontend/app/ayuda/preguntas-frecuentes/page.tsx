"use client";

import { HelpCircle, ChevronRight, MessageSquare } from "lucide-react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PreguntasFrecuentesPage() {

    const faqs = [
        { q: "¿Tiene algún costo registrarse?", a: "No. El registro y todo el uso de la plataforma es 100% gratuito para egresados y empresas. No hay pagos ocultos ni suscripciones. El proyecto es institucional de UniPutumayo." },
        { q: "Soy egresado y al verificar mi documento dice “No encontrado” ¿qué hago?", a: "Es normal si te graduaste recientemente o tus datos aún no están cargados. Completa el formulario corto de \"Solicitar Registro\" (nombres, apellidos, correo, celular) que aparece. Tu caso queda como Solicitud de Registro y la Oficina de Egresados lo revisa en 24-48 h hábiles. Recibirás un correo si es aprobado." },
        { q: "¿Cómo puedo recuperar mi contraseña?", a: "En /login elige tu rol y haz clic en \"¿Olvidaste tu contraseña?\". Ingresa tu correo → recibirás un código OTP de 6 dígitos (revisa Spam) → verifica → crea tu nueva contraseña. Si tienes bloqueo por intentos, espera unos minutos." },
        { q: "¿Cuál es mi usuario para ingresar?", a: "Tu correo electrónico registrado. Debes elegir el rol correcto en el login (Egresado / Empresa / Consultor). Si usas un correo distinto o un rol equivocado, verás \"Credenciales incorrectas\"." },
        { q: "¿Cuánto tiempo tarda en aprobarse mi cuenta?", a: "Egresado: 24-48 h tras Solicitar Acceso (si estabas Encontrado) o tras Solicitud Manual (si No Encontrado). Empresa: 24-48 h tras completar el formulario por pasos; se valida NIT, razón social y correo. Recibirás email de activación. Mientras tanto verás estado Pendiente y no podrás ingresar." },
        { q: "¿Qué pasa si mi cuenta o convocatoria es Rechazada / Con observaciones?", a: "No se borra. Verás el motivo exacto en tu panel y por correo (ej. datos inconsistentes, flyer no legible, salario poco claro). Edita los campos señalados y vuelve a Enviar a revisión. El tiempo de re-revisión es también 24-48 h." },
        { q: "¿Puedo postularme a varias ofertas al mismo tiempo?", a: "Sí, sin límite, siempre que cumplas requisitos y la convocatoria esté Aprobada y vigente. No hay duplicados: el sistema bloquea una segunda postulación a la misma oferta y te muestra \"Ya postulado\"." },
        { q: "¿Cómo actualizo mi información y mi perfil público?", a: "\"Mi información\" (Dashboard Egresado → Mi información) edita tus datos personales/académicos y EAV. \"Mi Perfil Público\" controla qué ven las empresas: visibilidad por campo y orden por arrastrar y soltar. Foto (≤5MB) y CV (PDF ≤10MB) se suben allí." },
        { q: "¿Cómo hago seguimiento a mis postulaciones?", a: "Ve a Dashboard Egresado → Postulaciones: verás estado (Postulado / En revisión / Considerado / Contratado / Rechazado), ranking IA 1-5 estrellas, si la empresa vio tu CV y mensajes. Puedes cancelar solo en Postulado y actualizar CV dentro de las primeras 24 h." },
        { q: "¿Qué son los contratos y cuánto tiempo tengo para responder?", a: "Cuando una empresa te selecciona, se genera un contrato en estado Pendiente. Tienes 8 días hábiles (CONTRATO_DIAS_LIMITE_RESPUESTA) para Aceptar/Rechazar desde tu panel. Si no respondes, el sistema lo vence automáticamente y notifica a la empresa." },
        { q: "¿Por qué me piden encuestas? ¿Son obligatorias?", a: "Son encuestas de Pertinencia y de Empleador para el seguimiento CNA y mejora de programas. Aparecen en tu panel y puedes responder cuando estén Activas. No bloquean postulaciones, pero ayudan a la institución y a tu historial." },
        { q: "No me llega el código OTP / correo de verificación ¿qué hago?", a: "1. Revisa Spam/Promociones y verifica que tu correo esté bien escrito. 2. Espera 2 min y usa \"Reenviar código\". 3. El código expira pronto, úsalo rápido. 4. Si usas correo institucional ITP, verifica tu bandeja institucional. Si persiste, escribe a atencionalusuario@itp.edu.co con tu documento y captura." },
        { q: "¿Cómo funciona la Bolsa de Empleo y los filtros Recomendadas?", a: "En /bolsa-de-empleo filtra por categoría, modalidad, ciudad, tipo de contrato y salario. El switch \"Recomendadas por carrera\" cruza tus carreras ITP con las categorías de la oferta y las pone primero. Puedes ordenar por Recientes o Próx. a cerrar y Guardar ofertas con Bookmark para verlas en /guardados." },
        { q: "¿Cómo guarda y usa la plataforma mis datos? ¿Privacidad?", a: "Al registrarte aceptas Tratamiento de Datos y Términos. Solo el equipo admin y la Oficina de Egresados ven tus datos completos; las empresas solo ven tu perfil público y tu CV si te postulas. Los datos extra se guardan en campos dinámicos y puedes pedir actualización o eliminación a atencionalusuario@itp.edu.co." },
        { q: "¿La empresa ve mi CV sin que me postule?", a: "No. Tu CV y datos sensibles solo se comparten con la empresa a la que te postulaste. Tu perfil público muestra solo lo que marcaste Visible en \"Mi Perfil Público\". Puedes ocultar salario, teléfono, etc., y reordenar campos." },
    ];

    return (
        <div className="bg-panel-bg min-h-screen pb-20">
            <div className="bg-gradient-to-r from-primary-blue to-primary-dark pt-20 pb-32 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-10 -mr-10 opacity-10 pointer-events-none">
                    <HelpCircle size={320} />
                </div>

                <div className="max-w-4xl mx-auto relative z-10">
                    <Link
                        href="/"
                        className="inline-flex items-center text-panel-bg hover:text-white mb-8 transition-colors text-sm font-medium group"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                        {"Volver al Inicio"}
                    </Link>

                    <div className="flex flex-col md:flex-row md:items-center gap-6">
                        <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 w-fit shrink-0">
                            <MessageSquare size={40} className="text-primary-orange" />
                        </div>
                        <div>
                            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3">
                                {"Preguntas Frecuentes"}
                            </h1>
                            <p className="text-lg md:text-xl text-white/80 max-w-2xl leading-relaxed">
                                {"Resolvemos tus dudas más comunes de manera rápida y sencilla."}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-20">
                <div className="bg-panel-bg rounded-[2.5rem] shadow-2xl shadow-blue-900/10 p-8 md:p-12 border border-gray-500">
                    <div className="space-y-4">
                        {faqs.map((faq) => (
                            <details key={faq.q} className="group bg-panel-bg border border-gray-500 rounded-2xl transition-all overflow-hidden">
                                <summary className="flex justify-between items-center p-6 cursor-pointer list-none font-bold text-gray-800 hover:text-primary-blue transition-colors">
                                    <span className="pr-4">{faq.q}</span>
                                    <span className="shrink-0 p-2 rounded-xl bg-surface-strong group-open:bg-primary-orange group-open:text-white transition-all shadow-sm">
                                        <ChevronRight className="h-5 w-5 transition-transform group-open:rotate-90" />
                                    </span>
                                </summary>
                                <div className="px-6 pb-6 text-gray-600 leading-relaxed animate-in fade-in slide-in-from-top-2 duration-300">
                                    <div className="pt-4 border-t border-gray-200/50 text-lg">
                                        {faq.a}
                                    </div>
                                </div>
                            </details>
                        ))}
                    </div>

                    <div className="mt-16 p-8 bg-primary-blue/5 rounded-3xl border border-primary-blue/10 text-center">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">{"¿No encontraste lo que buscabas?"}</h3>
                        <p className="text-gray-600 mb-6 text-lg">{"Estamos aquí para ayudarte. Contáctanos y resolveremos tus dudas."}</p>
                        <a
                            href="https://mail.google.com/mail/?view=cm&fs=1&to=atencionalusuario@itp.edu.co&su=Consulta%20Frecuente%20Bolsa%20de%20Empleo"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 bg-primary-blue text-white px-8 py-3 rounded-xl font-bold hover:bg-primary-orange transition-all shadow-lg"
                        >
                            {"Contactar a Soporte"}
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
