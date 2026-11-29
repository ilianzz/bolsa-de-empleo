import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  health() {
    return {
      status: 'healthy',
      service: 's2-connect',
      version: process.env.APP_VERSION || '2.0.0-fase2',
      env: process.env.APP_ENV || 'development',
      dependencies: { mongo: 'pending', redis: 'pending', rabbit: 'pending', cloudinary: process.env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'not_configured' },
      migrated_from: 'backend/app/routers/carousel.py + videos.py + archivos.py + storage/service.py + comunicaciones/email_service.py',
      endpoints: {
        convocatoriasAdmin: ['GET /api/v1/connect/admin/convocatorias', 'GET /api/v1/connect/admin/convocatorias/stats'],
        carousel: ['GET /api/v1/connect/carousel/public', 'GET /api/v1/connect/carousel', 'POST /api/v1/connect/carousel', 'PUT /api/v1/connect/carousel/:id', 'DELETE /api/v1/connect/carousel/:id', 'POST /api/v1/connect/carousel/reorder'],
        videos: ['GET /api/v1/connect/videos/public', 'GET /api/v1/connect/videos', 'POST /api/v1/connect/videos', 'PUT /api/v1/connect/videos/:id', 'DELETE /api/v1/connect/videos/:id', 'POST /api/v1/connect/videos/reorder'],
        archivos: ['GET /api/v1/connect/archivos/proxy-pdf?url=&filename=', 'GET /api/v1/connect/archivos/proxy-pdf/:filename?url='],
        emails: ['POST /api/v1/connect/emails/test', 'POST /api/v1/connect/emails/credentials', 'POST /api/v1/connect/emails/convocatoria/aprobada', 'POST /api/v1/connect/emails/contrato/oferta'],
      },
    };
  }

  @Get('/ready')
  ready() {
    return { status: 'ready', service: 's2-connect' };
  }
}
