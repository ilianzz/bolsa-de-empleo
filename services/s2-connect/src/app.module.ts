import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CacheModule } from './infrastructure/adapters/cache/cache.module';
import { HealthModule } from './infrastructure/http/health.module';
import { CarouselModule } from './infrastructure/http/carousel.module';
import { VideosModule } from './infrastructure/http/videos/videos.module';
import { ArchivosModule } from './infrastructure/http/archivos/archivos.module';
import { EmailModule } from './infrastructure/http/email.module';
import { MetricsController } from './infrastructure/observability/metrics.controller';
import { ConvocatoriasAdminModule } from './infrastructure/http/convocatorias-admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),
    CacheModule,
    HealthModule,
    CarouselModule,
    VideosModule,
    ArchivosModule,
    EmailModule,
    ConvocatoriasAdminModule,
  ],
  controllers: [MetricsController],
})
export class AppModule {}
