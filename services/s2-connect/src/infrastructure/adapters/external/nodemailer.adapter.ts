import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { EmailPort, EmailPayload } from '../../../application/ports/out/email.port';
import * as templates from '../../templates/base';

@Injectable()
export class NodemailerAdapter extends EmailPort {
  private readonly logger = new Logger(NodemailerAdapter.name);
  private transporter: nodemailer.Transporter | null = null;

  private getTransporter(): nodemailer.Transporter | null {
    if (this.transporter) return this.transporter;
    if (process.env.MAIL_SUPPRESS_SEND === 'true') return null;
    if (!process.env.MAIL_USERNAME || !process.env.MAIL_PASSWORD) {
      this.logger.warn('MAIL_USERNAME/PASSWORD not set – emails suppressed');
      return null;
    }
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_SERVER || 'smtp.gmail.com',
      port: parseInt(process.env.MAIL_PORT || '587', 10),
      secure: process.env.MAIL_SSL_TLS === 'true',
      auth: { user: process.env.MAIL_USERNAME, pass: process.env.MAIL_PASSWORD },
      requireTLS: process.env.MAIL_STARTTLS === 'true',
    });
    return this.transporter;
  }

  async send(payload: EmailPayload): Promise<void> {
    const t = this.getTransporter();
    if (!t) {
      this.logger.log(`[EMAIL SUPPRESSED] to=${payload.to} subject=${payload.subject} context=${payload.context || 'generic'}`);
      return;
    }
    try {
      await t.sendMail({
        from: `"${process.env.MAIL_FROM_NAME || 'Bolsa Empleo'}" <${process.env.MAIL_FROM || process.env.MAIL_USERNAME}>`,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      });
      this.logger.log(`[EMAIL] sent to=${payload.to} subject=${payload.subject}`);
    } catch (e: any) {
      this.logger.error(`[EMAIL] failed to=${payload.to} ${e.message}`, e.stack);
      throw e;
    }
  }

  async sendBulk(payloads: EmailPayload[]): Promise<void> {
    for (const p of payloads) await this.send(p);
  }

  // —— Helpers templated ——
  async sendCredentials(to: string, nombre: string, password: string, rol = 'egresado'): Promise<void> {
    const { subject, html } = templates.getCredentialsContent(to, nombre, password, rol);
    await this.send({ to, subject, html, context: 'credentials' });
  }
  async sendVerification(to: string, nombre: string, password: string, verificationUrl: string): Promise<void> {
    const { subject, html } = templates.getVerificationContent(nombre, to, password, verificationUrl);
    await this.send({ to, subject, html, context: 'verification' });
  }
  async sendResetPassword(to: string, nombre: string, code: string): Promise<void> {
    const { subject, html } = templates.getResetPasswordContent(nombre, code);
    await this.send({ to, subject, html, context: 'reset_password' });
  }
  async sendConvocatoriaAprobada(to: string, empresa: string, titulo: string, observaciones?: string): Promise<void> {
    const { subject, html } = templates.getConvocatoriaAprobadaContent(empresa, titulo, observaciones || '');
    await this.send({ to, subject, html, context: 'convocatoria_aprobada' });
  }
  async sendConvocatoriaRechazada(to: string, empresa: string, titulo: string, motivo?: string): Promise<void> {
    const { subject, html } = templates.getConvocatoriaRechazadaContent(empresa, titulo, motivo || '');
    await this.send({ to, subject, html, context: 'convocatoria_rechazada' });
  }
  async sendPostulacionConfirmacion(to: string, egresado: string, titulo: string, empresa: string): Promise<void> {
    const { subject, html } = templates.getPostulacionConfirmacionContent(egresado, titulo, empresa);
    await this.send({ to, subject, html, context: 'postulacion_confirmacion' });
  }
  async sendPostulacionConsiderada(to: string, egresado: string, titulo: string, empresa: string, mensaje?: string): Promise<void> {
    const { subject, html } = templates.getPostulacionConsideradaContent(egresado, titulo, empresa, mensaje);
    await this.send({ to, subject, html, context: 'postulacion_considerada' });
  }
  async sendPostulacionRechazada(to: string, egresado: string, titulo: string, empresa: string, motivo?: string): Promise<void> {
    const { subject, html } = templates.getPostulacionRechazadaContent(egresado, titulo, empresa, motivo);
    await this.send({ to, subject, html, context: 'postulacion_rechazada' });
  }
  async sendPostulacionContratada(to: string, egresado: string, titulo: string, empresa: string, mensaje?: string): Promise<void> {
    const { subject, html } = templates.getPostulacionContratadaContent(egresado, titulo, empresa, mensaje);
    await this.send({ to, subject, html, context: 'postulacion_contratada' });
  }
  async sendContratoOferta(to: string, egresado: string, codigo: string, cargo: string, empresa: string, titulo: string, fechaLimite?: string): Promise<void> {
    const { subject, html } = templates.getContratoOfertaContent(egresado, codigo, cargo, empresa, titulo, fechaLimite || '');
    await this.send({ to, subject, html, context: 'contrato_oferta' });
  }
  async sendContratoAceptado(toEmpresa: string, egresado: string, titulo: string, empresa: string, codigo: string): Promise<void> {
    const { subject, html } = templates.getContratoAceptadoContent(egresado, titulo, empresa, codigo, '');
    await this.send({ to: toEmpresa, subject, html, context: 'contrato_aceptado' });
  }
  async sendContratoRechazado(toEmpresa: string, egresado: string, titulo: string, empresa: string, motivo: string): Promise<void> {
    const { subject, html } = templates.getContratoRechazadoContent(egresado, titulo, empresa, motivo);
    await this.send({ to: toEmpresa, subject, html, context: 'contrato_rechazado' });
  }
}
