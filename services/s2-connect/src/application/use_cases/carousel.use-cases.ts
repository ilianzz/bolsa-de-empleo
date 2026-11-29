import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { CarouselRepository } from '../ports/out/carousel.repository';
import { CachePort } from '../ports/out/cache.port';
import { StoragePort } from '../ports/out/carousel.repository';
import { CarouselItem } from '../../domain/entities/carousel-item';

const CACHE_KEY = 'carousel:public';
const MAX_ITEMS = 4;

@Injectable()
export class ListPublicCarouselUseCase {
  constructor(private readonly repo: CarouselRepository, private readonly cache: CachePort) {}
  async execute(): Promise<CarouselItem[]> {
    const cached = await this.cache.get<CarouselItem[]>(CACHE_KEY);
    if (cached) return cached;
    const items = await this.repo.findAllActive();
    const sliced = items.slice(0, 4);
    await this.cache.set(CACHE_KEY, sliced, 300);
    return sliced;
  }
}

@Injectable()
export class ListAllCarouselUseCase {
  constructor(private readonly repo: CarouselRepository) {}
  execute(): Promise<CarouselItem[]> {
    return this.repo.findAll();
  }
}

@Injectable()
export class CreateCarouselUseCase {
  constructor(private readonly repo: CarouselRepository, private readonly storage: StoragePort, private readonly cache: CachePort) {}
  async execute(data: { titulo: string; descripcion?: string; enlace?: string; textoBoton?: string; orden?: number; isActive?: boolean; file: Express.Multer.File }): Promise<CarouselItem> {
    if (await this.repo.count() >= MAX_ITEMS) {
      throw new BadRequestException('Se ha alcanzado el límite máximo de 4 items en el carrusel.');
    }

    const uploaded = await this.storage.upload(data.file.buffer, 'carousel', data.file.originalname.replace(/\.[^.]+$/, ''));
    const item = new CarouselItem(crypto.randomUUID(), data.titulo, data.descripcion || '', uploaded.url, data.enlace, data.textoBoton || 'Más información', data.orden ?? 0, data.isActive ?? true, uploaded.publicId);
    const saved = await this.repo.save(item);
    await this.cache.del(CACHE_KEY);
    return saved;
  }
}

@Injectable()
export class UpdateCarouselUseCase {
  constructor(private readonly repo: CarouselRepository, private readonly storage: StoragePort, private readonly cache: CachePort) {}
  async execute(id: string, data: Partial<{ titulo: string; descripcion: string; enlace: string; textoBoton: string; orden: number; isActive: boolean }> & { file?: Express.Multer.File }): Promise<CarouselItem> {
    const item = await this.repo.findById(id);
    if (!item) throw new NotFoundException('Item no encontrado');
    if (data.titulo !== undefined) item.titulo = data.titulo;
    if (data.descripcion !== undefined) item.descripcion = data.descripcion;
    if (data.enlace !== undefined) item.enlace = data.enlace;
    if (data.textoBoton !== undefined) item.textoBoton = data.textoBoton;
    if (data.orden !== undefined) item.orden = data.orden;
    if (data.isActive !== undefined) item.isActive = data.isActive;
    if (data.file) {
      const uploaded = await this.storage.upload(data.file.buffer, 'carousel', data.file.originalname.replace(/\.[^.]+$/, ''));
      if (item.cloudinaryPublicId) await this.storage.destroy(item.cloudinaryPublicId).catch(() => null);
      item.imagenUrl = uploaded.url;
      item.cloudinaryPublicId = uploaded.publicId;
    }
    const saved = await this.repo.save(item);
    await this.cache.del(CACHE_KEY);
    return saved;
  }
}

@Injectable()
export class DeleteCarouselUseCase {
  constructor(private readonly repo: CarouselRepository, private readonly storage: StoragePort, private readonly cache: CachePort) {}
  async execute(id: string): Promise<void> {
    const item = await this.repo.findById(id);
    if (!item) throw new NotFoundException('Item no encontrado');
    if (item.cloudinaryPublicId) await this.storage.destroy(item.cloudinaryPublicId).catch(() => null);
    await this.repo.delete(id);
    await this.cache.del(CACHE_KEY);
  }
}

@Injectable()
export class ReorderCarouselUseCase {
  constructor(private readonly repo: CarouselRepository, private readonly cache: CachePort) {}
  async execute(items: Array<{ id: string; orden: number }>): Promise<void> {
    await this.repo.reorder(items.map((i) => i.id));
    // reorder ya usa ids ordenados; alternativa: guardar orden explicit
    for (const { id, orden } of items) {
      const item = await this.repo.findById(id);
      if (item) {
        item.orden = orden;
        await this.repo.save(item);
      }
    }
    await this.cache.del(CACHE_KEY);
  }
}
