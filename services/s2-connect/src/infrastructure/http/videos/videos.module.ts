import { Module } from '@nestjs/common';
import { VideosController } from './videos.controller';
import { VideoRepository } from '../../../application/ports/out/video.repository';
import { MongoVideoRepository } from '../../adapters/persistence/mongo-video.repository';
import { ListPublicVideosUseCase, ListAllVideosUseCase, CreateVideoUseCase, UpdateVideoUseCase, DeleteVideoUseCase, ReorderVideosUseCase } from '../../../application/use_cases/video.use-cases';

@Module({
  controllers: [VideosController],
  providers: [
    ListPublicVideosUseCase,
    ListAllVideosUseCase,
    CreateVideoUseCase,
    UpdateVideoUseCase,
    DeleteVideoUseCase,
    ReorderVideosUseCase,
    { provide: VideoRepository, useClass: MongoVideoRepository },
  ],
})
export class VideosModule {}
