import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as amqp from 'amqplib';
import { EmailPort } from '../../../application/ports/out/email.port';

/**
 * Consumidor RabbitMQ S2 – Fase 2: procesa eventos de dominio y dispara emails
 * Escucha: convocatoria.*, postulacion.*, contrato.*, notificacion.*
 */
@Injectable()
export class RabbitConsumer implements OnModuleInit {
  private readonly logger = new Logger(RabbitConsumer.name);
  constructor(private readonly emailPort: EmailPort) {}

  async onModuleInit() {
    const url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672/';
    try {
      const conn = await amqp.connect(url);
      const ch = await conn.createConfirmChannel();
      await ch.assertExchange('domain_events', 'topic', { durable: true });
      const q = await ch.assertQueue('s2_connect_queue', { durable: true });
      await ch.assertQueue('s2_connect_dlq', { durable: true });
      const bindings = ['convocatoria.*', 'postulacion.*', 'contrato.*', 'notificacion.*', 'user.*'];
      for (const rk of bindings) await ch.bindQueue(q.queue, 'domain_events', rk);
      await ch.consume(q.queue, async (msg) => {
        if (!msg) return;
        try {
          const event = JSON.parse(msg.content.toString());
          await this.handleEvent(event);
          ch.ack(msg);
        } catch (error) {
          const failure = error instanceof Error ? error : new Error(String(error));
          this.logger.error(`S2 event processing failed: ${failure.message}`, failure.stack);
          try {
            ch.sendToQueue('s2_connect_dlq', msg.content, {
              persistent: true,
              contentType: msg.properties.contentType,
              correlationId: msg.properties.correlationId,
              messageId: msg.properties.messageId,
              headers: {
                ...msg.properties.headers,
                'x-original-routing-key': msg.fields.routingKey,
                'x-processing-error': failure.message,
                'x-failed-at': new Date().toISOString(),
              },
            });
            await ch.waitForConfirms();
            ch.ack(msg);
            this.logger.warn(`S2 event moved to s2_connect_dlq routingKey=${msg.fields.routingKey}`);
          } catch (deadLetterError) {
            const deadLetterFailure = deadLetterError instanceof Error
              ? deadLetterError
              : new Error(String(deadLetterError));
            this.logger.error(`S2 failed to persist event in DLQ: ${deadLetterFailure.message}`, deadLetterFailure.stack);
            ch.nack(msg, false, true);
          }
        }
      });
      this.logger.log('🐰 S2 Rabbit consumer conectado (s2_connect_queue)');
    } catch (e: any) {
      this.logger.warn(`⚠️ S2 Rabbit no disponible Fase 2 (ok dev): ${e.message}`);
    }
  }

  private async handleEvent(event: any) {
    const { event_type, payload } = event;
    this.logger.log(`📩 S2 evento ${event_type} id=${event.aggregate_id}`);
    switch (event_type) {
      case 'convocatoria.aprobada':
        await this.emailPort.sendConvocatoriaAprobada(payload.email, payload.empresa, payload.titulo, payload.observaciones);
        break;
      case 'convocatoria.rechazada':
        await this.emailPort.sendConvocatoriaRechazada(payload.email, payload.empresa, payload.titulo, payload.motivo);
        break;
      case 'postulacion.creada':
        // payload: { egresado_email, egresado_nombre, titulo, empresa }
        if (payload.egresado_email) await this.emailPort.sendPostulacionConfirmacion(payload.egresado_email, payload.egresado_nombre, payload.titulo, payload.empresa);
        break;
      case 'postulacion.considerada':
        await this.emailPort.sendPostulacionConsiderada(payload.email, payload.egresado, payload.titulo, payload.empresa, payload.mensaje);
        break;
      case 'postulacion.rechazada':
        await this.emailPort.sendPostulacionRechazada(payload.email, payload.egresado, payload.titulo, payload.empresa, payload.motivo);
        break;
      case 'postulacion.contratada':
        await this.emailPort.sendPostulacionContratada(payload.email, payload.egresado, payload.titulo, payload.empresa, payload.mensaje);
        break;
      case 'contrato.ofertado':
        await this.emailPort.sendContratoOferta(payload.email, payload.egresado, payload.codigo, payload.cargo, payload.empresa, payload.titulo, payload.fechaLimite);
        break;
      case 'contrato.aceptado':
        await this.emailPort.sendContratoAceptado(payload.email_empresa, payload.egresado, payload.titulo, payload.empresa, payload.codigo);
        break;
      case 'contrato.rechazado':
        await this.emailPort.sendContratoRechazado(payload.email_empresa, payload.egresado, payload.titulo, payload.empresa, payload.motivo);
        break;
      case 'notificacion.solicitada':
        await this.emailPort.send({ to: payload.to, subject: payload.subject, html: payload.html, context: 'notificacion' });
        break;
      default:
        this.logger.log(`S2 evento no manejado: ${event_type}`);
    }
  }
}
