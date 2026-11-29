import { Controller, Post, Body, Get } from '@nestjs/common';
import { EmailPort } from '../../application/ports/out/email.port';

@Controller('emails')
export class EmailController {
  constructor(private readonly emailPort: EmailPort) {}

  @Post('test')
  async test(@Body() body: { to: string; subject: string; html: string }) {
    await this.emailPort.send({ to: body.to, subject: body.subject, html: body.html, context: 'test' });
    return { success: true, message: 'Email procesado (SUPPRESSED si MAIL_SUPPRESS_SEND=true)' };
  }

  @Post('credentials')
  async credentials(@Body() body: { to: string; nombre: string; password: string; rol?: string }) {
    await this.emailPort.sendCredentials(body.to, body.nombre, body.password, body.rol);
    return { success: true };
  }

  @Post('convocatoria/aprobada')
  async convocatoriaAprobada(@Body() body: { to: string; empresa: string; titulo: string; observaciones?: string }) {
    await this.emailPort.sendConvocatoriaAprobada(body.to, body.empresa, body.titulo, body.observaciones);
    return { success: true };
  }

  @Post('convocatoria/rechazada')
  async convocatoriaRechazada(@Body() body: { to: string; empresa: string; titulo: string; motivo?: string }) {
    await this.emailPort.sendConvocatoriaRechazada(body.to, body.empresa, body.titulo, body.motivo);
    return { success: true };
  }

  @Post('postulacion/confirmacion')
  async postulacionConfirmacion(@Body() body: { to: string; egresado: string; titulo: string; empresa: string }) {
    await this.emailPort.sendPostulacionConfirmacion(body.to, body.egresado, body.titulo, body.empresa);
    return { success: true };
  }

  @Post('contrato/oferta')
  async contratoOferta(@Body() body: { to: string; egresado: string; codigo: string; cargo: string; empresa: string; titulo: string; fechaLimite?: string }) {
    await this.emailPort.sendContratoOferta(body.to, body.egresado, body.codigo, body.cargo, body.empresa, body.titulo, body.fechaLimite);
    return { success: true };
  }

  @Get('templates')
  async templates() {
    return {
      success: true,
      data: [
        'credentials',
        'verification',
        'reset_password',
        'convocatoria_aprobada',
        'convocatoria_rechazada',
        'postulacion_confirmacion',
        'postulacion_considerada',
        'postulacion_rechazada',
        'postulacion_contratada',
        'contrato_oferta',
        'contrato_aceptado',
        'contrato_rechazado',
      ],
    };
  }
}
