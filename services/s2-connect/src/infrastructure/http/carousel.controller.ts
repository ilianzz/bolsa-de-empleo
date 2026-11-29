import { Controller, Get, Post, Put, Delete, Body, Param, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ListPublicCarouselUseCase, ListAllCarouselUseCase, CreateCarouselUseCase, UpdateCarouselUseCase, DeleteCarouselUseCase, ReorderCarouselUseCase } from '../../application/use_cases/carousel.use-cases';
import { AdminGuard } from './guards/admin.guard';

@Controller('carousel')
export class CarouselController {
  constructor(
    private readonly listPublic: ListPublicCarouselUseCase,
    private readonly listAllCarousel: ListAllCarouselUseCase,
    private readonly create: CreateCarouselUseCase,
    private readonly update: UpdateCarouselUseCase,
    private readonly del: DeleteCarouselUseCase,
    private readonly reorder: ReorderCarouselUseCase,
  ) {}

  @Get('public')
  async publicList() {
    const items = await this.listPublic.execute();
    return items; // mirror monolito: array directo, no wrap {success}
  }

  @Get()
  @UseGuards(AdminGuard)
  async listAllItems() {
    return this.listAllCarousel.execute();
  }

  @Post()
  @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('file'))
  async createItem(@Body() body: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new Error('file es requerido');
    const item = await this.create.execute({ titulo: body.titulo, descripcion: body.descripcion, enlace: body.enlace, textoBoton: body.texto_boton, orden: body.orden ? parseInt(body.orden, 10) : 0, isActive: body.is_active ? body.is_active === 'true' || body.is_active === true : true, file });
    return item;
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('file'))
  async updateItem(@Param('id') id: string, @Body() body: any, @UploadedFile() file: Express.Multer.File) {
    const item = await this.update.execute(id, { titulo: body.titulo, descripcion: body.descripcion, enlace: body.enlace, textoBoton: body.texto_boton, orden: body.orden ? parseInt(body.orden, 10) : undefined, isActive: body.is_active !== undefined ? body.is_active === 'true' || body.is_active === true : undefined, file });
    return item;
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteItem(@Param('id') id: string) {
    await this.del.execute(id);
    return { success: true };
  }

  @Post('reorder')
  @UseGuards(AdminGuard)
  async reorderItems(@Body() body: { items: Array<{ id: string; orden: number }> }) {
    await this.reorder.execute(body.items);
    return { success: true };
  }
}
