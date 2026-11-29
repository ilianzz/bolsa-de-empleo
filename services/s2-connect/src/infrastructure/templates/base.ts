/**
 * Base template email – mirror backend/app/services/emails/base.py
 * Colores Manual Identidad Visual UNIPUTUMAYO v01-2025
 */
export const COLORS = {
  primary_blue: '#18668F',
  primary_orange: '#F5A51D',
  primary_green: '#80BF1F',
  background: '#F4F2EE',
  white: '#FFFFFF',
  text_dark: '#1A1A1A',
  text_gray: '#595957',
  border: '#D6D2CA',
};

export function getBaseTemplate(contentHtml: string): string {
  const logoUrl = process.env.EMAIL_LOGO_URL;
  const logoHtml = logoUrl
    ? `<img src="${logoUrl.replace('upload/', 'upload/w_180,q_auto,f_auto/')}" alt="UniPutumayo — Oficina de Egresados" width="180" style="display:block;max-width:180px;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;" draggable="false" />`
    : `<p style="font-weight:bold;color:${COLORS.primary_blue};font-size:16px;text-align:center;">UniPutumayo — Oficina de Egresados</p>`;

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background-color:${COLORS.background};color:${COLORS.text_dark};">
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="table-layout:fixed;">
<tr><td align="center" style="padding:40px 0;">
<table border="0" cellpadding="0" cellspacing="0" width="600" style="background-color:${COLORS.white};border-radius:12px;overflow:hidden;box-shadow:0 4px 15px rgba(0,0,0,0.05);">
<tr><td align="center" style="padding:40px 20px;border-bottom:1px solid ${COLORS.border};">${logoHtml}</td></tr>
<tr><td style="padding:40px 40px 30px 40px;">${contentHtml}</td></tr>
<tr><td style="padding:30px 40px;background-color:${COLORS.background};border-top:1px solid ${COLORS.border};text-align:center;">
<p style="margin:0;font-size:13px;color:${COLORS.text_gray};line-height:1.6;"><strong>Institución Universitaria del Putumayo</strong><br>Oficina de Egresados<br>Mocoa, Putumayo</p>
<div style="margin-top:20px;border-top:1px solid ${COLORS.border};padding-top:20px;"><p style="margin:0;font-size:11px;color:${COLORS.text_gray};">Este es un correo automático, por favor no respondas a este mensaje.</p></div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function getCredentialsContent(email: string, nombre: string, password: string, rol = 'egresado'): { subject: string; html: string } {
  const subject = `Bienvenido a Bolsa Empleo UniPutumayo – Credenciales de acceso (${rol})`;
  const html = getBaseTemplate(`<h2 style="color:${COLORS.primary_blue};">Hola ${nombre},</h2><p>Tu cuenta (${rol}) ha sido creada.</p><p><strong>Usuario:</strong> ${email}<br><strong>Contraseña temporal:</strong> <code style="background:${COLORS.background};padding:4px 8px;border-radius:4px;">${password}</code></p><p>Ingresa en <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" style="color:${COLORS.primary_blue};">Bolsa Empleo</a> y cambia tu contraseña.</p>`);
  return { subject, html };
}

export function getVerificationContent(nombre: string, email: string, password: string, verificationUrl: string): { subject: string; html: string } {
  const subject = `Verifica tu cuenta – Bolsa Empleo UniPutumayo`;
  const html = getBaseTemplate(`<h2>Hola ${nombre},</h2><p>Verifica tu cuenta haciendo clic:</p><p><a href="${verificationUrl}" style="display:inline-block;background:${COLORS.primary_blue};color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">Verificar cuenta</a></p><p><strong>Usuario:</strong> ${email}<br><strong>Contraseña:</strong> ${password}</p>`);
  return { subject, html };
}

export function getResetPasswordContent(nombre: string, code: string): { subject: string; html: string } {
  const subject = `Código para restablecer contraseña – UniPutumayo`;
  const html = getBaseTemplate(`<p>Hola ${nombre},</p><p>Tu código de restablecimiento:</p><h2 style="font-size:28px;letter-spacing:4px;text-align:center;margin:20px 0;">${code}</h2><p>Expira en 15 minutos. Si no solicitaste, ignora este correo.</p>`);
  return { subject, html };
}

export function getConvocatoriaAprobadaContent(empresa: string, titulo: string, observaciones = ''): { subject: string; html: string } {
  const subject = `Convocatoria aprobada: ${titulo}`;
  const html = getBaseTemplate(`<h2>¡Felicidades, ${empresa}!</h2><p>Tu convocatoria <strong>"${titulo}"</strong> ha sido <span style="color:${COLORS.primary_green};">aprobada</span> y ya es visible en Bolsa Empleo.</p>${observaciones ? `<p><em>Observaciones:</em> ${observaciones}</p>` : ''}`);
  return { subject, html };
}

export function getConvocatoriaRechazadaContent(empresa: string, titulo: string, motivo = ''): { subject: string; html: string } {
  const subject = `Convocatoria rechazada: ${titulo}`;
  const html = getBaseTemplate(`<h2>Hola ${empresa},</h2><p>Tu convocatoria <strong>"${titulo}"</strong> fue <span style="color:#dc2626;">rechazada</span>.</p>${motivo ? `<p><strong>Motivo:</strong> ${motivo}</p>` : ''}<p>Corrige observaciones y vuelve a postular.</p>`);
  return { subject, html };
}

export function getPostulacionConfirmacionContent(egresado: string, titulo: string, empresa: string): { subject: string; html: string } {
  const subject = `Postulación registrada: ${titulo}`;
  const html = getBaseTemplate(`<h2>Hola ${egresado},</h2><p>Te postulaste exitosamente a <strong>"${titulo}"</strong> en <strong>${empresa}</strong>.</p><p>Recibirás notificación cuando la empresa revise tu HV.</p>`);
  return { subject, html };
}

export function getPostulacionConsideradaContent(egresado: string, titulo: string, empresa: string, mensaje?: string): { subject: string; html: string } {
  const subject = `Tu HV fue considerada: ${titulo}`;
  const html = getBaseTemplate(`<h2>Hola ${egresado},</h2><p>Tu hoja de vida para <strong>"${titulo}"</strong> fue marcada como <strong>considerada</strong> por <strong>${empresa}</strong>.</p>${mensaje ? `<p><em>Mensaje empresa:</em> ${mensaje}</p>` : ''}`);
  return { subject, html };
}

export function getPostulacionRechazadaContent(egresado: string, titulo: string, empresa: string, motivo?: string): { subject: string; html: string } {
  const subject = `Postulación no seleccionada: ${titulo}`;
  const html = getBaseTemplate(`<h2>Hola ${egresado},</h2><p>Tu postulación a <strong>"${titulo}"</strong> en <strong>${empresa}</strong> no fue seleccionada.</p>${motivo ? `<p><strong>Motivo:</strong> ${motivo}</p>` : ''}<p>Te animamos a seguir postulando.</p>`);
  return { subject, html };
}

export function getPostulacionContratadaContent(egresado: string, titulo: string, empresa: string, mensaje?: string): { subject: string; html: string } {
  const subject = `¡Felicidades! Contratado para ${titulo}`;
  const html = getBaseTemplate(`<h2>¡Felicidades, ${egresado}!</h2><p>Fuiste <strong>contratado</strong> por <strong>${empresa}</strong> para <strong>"${titulo}"</strong>.</p>${mensaje ? `<p>${mensaje}</p>` : ''}`);
  return { subject, html };
}

export function getContratoOfertaContent(egresado: string, codigo: string, cargo: string, empresa: string, titulo: string, fechaLimite: string): { subject: string; html: string } {
  const subject = `Oferta de contrato ${codigo} – ${empresa}`;
  const html = getBaseTemplate(`<h2>Hola ${egresado},</h2><p>Recibiste una oferta de contrato <strong>${codigo}</strong> para <strong>${cargo}</strong> en <strong>${empresa}</strong> (convocatoria "${titulo}").</p>${fechaLimite ? `<p>Responde antes del <strong>${fechaLimite}</strong>.</p>` : ''}<p>Revisa tu panel de contratos.</p>`);
  return { subject, html };
}

export function getContratoAceptadoContent(egresado: string, titulo: string, empresa: string, codigo: string, cargo: string): { subject: string; html: string } {
  const subject = `Contrato aceptado ${codigo} – ${egresado}`;
  const html = getBaseTemplate(`<h2>Hola ${empresa},</h2><p>El egresado <strong>${egresado}</strong> <span style="color:${COLORS.primary_green};">aceptó</span> la oferta <strong>${codigo}</strong> para "${titulo}" ${cargo ? `(${cargo})` : ''}.</p>`);
  return { subject, html };
}

export function getContratoRechazadoContent(egresado: string, titulo: string, empresa: string, motivo: string): { subject: string; html: string } {
  const subject = `Contrato rechazado ${egresado} – ${titulo}`;
  const html = getBaseTemplate(`<h2>Hola ${empresa},</h2><p>El egresado <strong>${egresado}</strong> rechazó la oferta para "${titulo}".</p><p><strong>Motivo:</strong> ${motivo}</p>`);
  return { subject, html };
}
