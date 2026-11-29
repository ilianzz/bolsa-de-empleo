import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function setupMetrics() {
  try {
    const client = await import('prom-client');
    client.collectDefaultMetrics({ prefix: 's2_' });
    console.log('📊 Prometheus S2 /metrics (prom-client) habilitado');
  } catch (e: any) {
    console.warn('Prometheus S2 no habilitado:', e.message);
  }
}

async function bootstrap() {
  await setupMetrics();
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1/connect', { exclude: ['metrics'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ? JSON.parse(process.env.CORS_ORIGINS) : ['http://localhost:3000', 'http://localhost:8080']),
    credentials: true,
  });
  const port = parseInt(process.env.PORT || '8001', 10);
  await app.listen(port, '0.0.0.0');
  console.log(`✅ S2 CONNECT listening on :${port} → /api/v1/connect`);
  console.log(`   Health: http://localhost:${port}/api/v1/connect/health`);
}
bootstrap();
