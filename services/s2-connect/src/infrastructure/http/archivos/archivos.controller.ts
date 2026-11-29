import { Controller, Get, Query, Param, Res, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ProxyPdfUseCase } from '../../../application/use_cases/archivos.use-case';

@Controller('archivos')
export class ArchivosController {
  constructor(private readonly proxyPdfUseCase: ProxyPdfUseCase) {}

  @Get('proxy-pdf')
  async proxyPdf(@Query('url') url: string, @Query('filename') filename: string, @Res() res: Response) {
    if (!url) throw new HttpException('url requerido', HttpStatus.BAD_REQUEST);
    const fname = (filename || 'Hoja_de_Vida.pdf').trim();
    const finalName = fname.toLowerCase().endsWith('.pdf') ? fname : `${fname}.pdf`;
    const result = await this.proxyPdfUseCase.execute(url, finalName);
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${result.filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(result.content);
  }

  @Get('proxy-pdf/:filename')
  async proxyPdfWithName(@Param('filename') filename: string, @Query('url') url: string, @Res() res: Response) {
    if (!url) throw new HttpException('url requerido', HttpStatus.BAD_REQUEST);
    const finalName = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
    const result = await this.proxyPdfUseCase.execute(url, finalName);
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${result.filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(result.content);
  }

  // Nota: GET /archivos/:folder/:filename (local) se mantiene en S1 Fase 2 o se depreca.
  // Cloudinary es la fuente primaria; archivos locales legacy solo en monolito.
  // S2 retorna 410 para indicar migración.
  @Get(':folder/:filename')
  async getArchivo(@Param('folder') folder: string, @Param('filename') filename: string) {
    throw new HttpException('Archivos locales migrados a Cloudinary. Use /proxy-pdf?url=...', HttpStatus.GONE);
  }
}
