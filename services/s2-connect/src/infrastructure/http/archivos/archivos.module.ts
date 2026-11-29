import { Module } from '@nestjs/common';
import { ArchivosController } from './archivos.controller';
import { ProxyPdfUseCase } from '../../../application/use_cases/archivos.use-case';

@Module({
  controllers: [ArchivosController],
  providers: [ProxyPdfUseCase],
})
export class ArchivosModule {}
