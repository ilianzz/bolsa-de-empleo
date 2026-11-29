import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ListPublicVideosUseCase, ListAllVideosUseCase, CreateVideoUseCase, UpdateVideoUseCase, DeleteVideoUseCase, ReorderVideosUseCase } from '../../../application/use_cases/video.use-cases';
import { AdminGuard } from '../guards/admin.guard';

@Controller('videos')
export class VideosController {
  constructor(
    private readonly listPublic: ListPublicVideosUseCase,
    private readonly listAll: ListAllVideosUseCase,
    private readonly create: CreateVideoUseCase,
    private readonly update: UpdateVideoUseCase,
    private readonly del: DeleteVideoUseCase,
    private readonly reorder: ReorderVideosUseCase,
  ) {}

  @Get('public')
  async publicList() {
    return this.listPublic.execute();
  }

  @Get()
  async all() {
    return this.listAll.execute();
  }

  @Post()
  @UseGuards(AdminGuard)
  async createVideo(@Body() body: any) {
    return this.create.execute({ titulo: body.titulo, youtube_url: body.youtube_url, descripcion: body.descripcion, orden: body.orden, is_active: body.is_active });
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  async updateVideo(@Param('id') id: string, @Body() body: any) {
    return this.update.execute(id, body);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteVideo(@Param('id') id: string) {
    await this.del.execute(id);
    return { success: true };
  }

  @Post('reorder')
  @UseGuards(AdminGuard)
  async reorderVideos(@Body() body: { items: Array<{ id: string; orden: number }> }) {
    await this.reorder.execute(body.items);
    return { success: true };
  }
}
