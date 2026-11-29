import { Injectable, NotFoundException } from '@nestjs/common';
import { VideoRepository } from '../ports/out/video.repository';
import { CachePort } from '../ports/out/cache.port';
import { Video } from '../../domain/entities/video';

const CACHE_KEY = 'videos:public';

@Injectable()
export class ListPublicVideosUseCase {
  constructor(private readonly repo: VideoRepository, private readonly cache: CachePort) {}
  async execute(): Promise<Video[]> {
    const cached = await this.cache.get<Video[]>(CACHE_KEY);
    if (cached) return cached;
    const items = await this.repo.findAllActive();
    await this.cache.set(CACHE_KEY, items, 300).catch(() => null);
    return items;
  }
}

@Injectable()
export class ListAllVideosUseCase {
  constructor(private readonly repo: VideoRepository) {}
  execute(): Promise<Video[]> {
    return this.repo.findAll();
  }
}

@Injectable()
export class CreateVideoUseCase {
  constructor(private readonly repo: VideoRepository, private readonly cache: CachePort) {}
  async execute(data: { titulo: string; youtube_url: string; descripcion?: string; orden?: number; is_active?: boolean }): Promise<Video> {
    const video = new Video(crypto.randomUUID(), data.titulo, data.youtube_url, data.descripcion, data.orden ?? 0, data.is_active ?? true);
    const saved = await this.repo.save(video);
    await this.cache.del(CACHE_KEY);
    return saved;
  }
}

@Injectable()
export class UpdateVideoUseCase {
  constructor(private readonly repo: VideoRepository, private readonly cache: CachePort) {}
  async execute(id: string, data: Partial<{ titulo: string; youtube_url: string; descripcion: string; orden: number; is_active: boolean }>): Promise<Video> {
    const video = await this.repo.findById(id);
    if (!video) throw new NotFoundException('Video no encontrado');
    video.update({ titulo: data.titulo, youtubeUrl: data.youtube_url, descripcion: data.descripcion, orden: data.orden, isActive: data.is_active });
    const saved = await this.repo.save(video);
    await this.cache.del(CACHE_KEY);
    return saved;
  }
}

@Injectable()
export class DeleteVideoUseCase {
  constructor(private readonly repo: VideoRepository, private readonly cache: CachePort) {}
  async execute(id: string): Promise<void> {
    const video = await this.repo.findById(id);
    if (!video) throw new NotFoundException('Video no encontrado');
    await this.repo.delete(id);
    await this.cache.del(CACHE_KEY);
  }
}

@Injectable()
export class ReorderVideosUseCase {
  constructor(private readonly repo: VideoRepository, private readonly cache: CachePort) {}
  async execute(items: Array<{ id: string; orden: number }>): Promise<void> {
    await this.repo.reorder(items);
    await this.cache.del(CACHE_KEY);
  }
}
