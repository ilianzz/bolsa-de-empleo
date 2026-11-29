import { Injectable, OnModuleInit } from '@nestjs/common';
import { MongoClient, Collection } from 'mongodb';
import { CarouselRepository } from '../../../application/ports/out/carousel.repository';
import { CarouselItem } from '../../../domain/entities/carousel-item';

@Injectable()
export class MongoCarouselRepository extends CarouselRepository implements OnModuleInit {
  private collection!: Collection;
  private client!: MongoClient;

  async onModuleInit() {
    const url = process.env.MONGODB_URL || 'mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO';
    const dbName = process.env.MONGODB_DB_NAME || 'BOLSA_EMPLEO_DB_UNIPMYO';
    try {
      this.client = new MongoClient(url);
      await this.client.connect();
      this.collection = this.client.db(dbName).collection('carousel_items');
      console.log('✅ S2 Mongo conectado carousel_items');
    } catch (e) {
      console.warn('⚠️ S2 Mongo no disponible, usando memoria', e);
      // fallback memory
      this.collection = null as any;
      (this as any).memory = [] as CarouselItem[];
    }
  }

  async findAllActive(): Promise<CarouselItem[]> {
    if (!this.collection) return ((this as any).memory as CarouselItem[])?.filter((c) => c.isActive) ?? [];
    const docs = await this.collection.find({ is_active: true }).sort({ orden: 1 }).toArray();
    return docs.map(
      (d) => new CarouselItem(String(d._id), d.titulo, d.descripcion, d.imagen_url, d.enlace, d.texto_boton, d.orden, d.is_active, d.cloudinary_public_id),
    );
  }

  async findAll(): Promise<CarouselItem[]> {
    if (!this.collection) return ((this as any).memory as CarouselItem[]) ?? [];
    const docs = await this.collection.find({}).sort({ orden: 1 }).toArray();
    return docs.map(
      (d) => new CarouselItem(String(d._id), d.titulo, d.descripcion, d.imagen_url, d.enlace, d.texto_boton, d.orden, d.is_active, d.cloudinary_public_id),
    );
  }

  async count(): Promise<number> {
    if (!this.collection) return (((this as any).memory as CarouselItem[]) ?? []).length;
    return this.collection.countDocuments({});
  }

  async findById(id: string): Promise<CarouselItem | null> {
    if (!this.collection) return null;
    const d = await this.collection.findOne({ _id: id as any });
    return d ? new CarouselItem(String(d._id), d.titulo, d.descripcion, d.imagen_url, d.enlace, d.texto_boton, d.orden, d.is_active) : null;
  }

  async save(item: CarouselItem): Promise<CarouselItem> {
    if (!this.collection) {
      const mem = ((this as any).memory as CarouselItem[]) || [];
      const idx = mem.findIndex((m) => m.id === item.id);
      if (idx >= 0) mem[idx] = item;
      else mem.push(item);
      (this as any).memory = mem;
      return item;
    }
    await this.collection.updateOne(
      { _id: item.id as any },
      { $set: { titulo: item.titulo, descripcion: item.descripcion, imagen_url: item.imagenUrl, enlace: item.enlace, texto_boton: item.textoBoton, orden: item.orden, is_active: item.isActive } },
      { upsert: true },
    );
    return item;
  }

  async delete(id: string): Promise<void> {
    if (!this.collection) return;
    await this.collection.deleteOne({ _id: id as any });
  }

  async reorder(ids: string[]): Promise<void> {
    if (!this.collection) return;
    for (let i = 0; i < ids.length; i++) {
      await this.collection.updateOne({ _id: ids[i] as any }, { $set: { orden: i } });
    }
  }
}
