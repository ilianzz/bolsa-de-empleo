import { Module } from '@nestjs/common';
import { CarouselController } from './carousel.controller';
import { MongoCarouselRepository } from '../adapters/persistence/mongo-carousel.repository';
import { CarouselRepository, StoragePort } from '../../application/ports/out/carousel.repository';
import { CloudinaryAdapter } from '../adapters/external/cloudinary.adapter';
import { ListPublicCarouselUseCase, ListAllCarouselUseCase, CreateCarouselUseCase, UpdateCarouselUseCase, DeleteCarouselUseCase, ReorderCarouselUseCase } from '../../application/use_cases/carousel.use-cases';

@Module({
  controllers: [CarouselController],
  providers: [
    ListPublicCarouselUseCase,
    ListAllCarouselUseCase,
    CreateCarouselUseCase,
    UpdateCarouselUseCase,
    DeleteCarouselUseCase,
    ReorderCarouselUseCase,
    { provide: CarouselRepository, useClass: MongoCarouselRepository },
    { provide: StoragePort, useClass: CloudinaryAdapter },
  ],
})
export class CarouselModule {}
