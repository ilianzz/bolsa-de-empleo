import { Injectable, OnModuleInit } from '@nestjs/common';
import { MongoClient, Collection, ObjectId } from 'mongodb';
import { VideoRepository } from '../../../application/ports/out/video.repository';
import { Video } from '../../../domain/entities/video';

@Injectable()
export class MongoVideoRepository extends VideoRepository implements OnModuleInit {
  private collection!: Collection | null;
  private client!: MongoClient | null;
  private memory: Video[] = [];

  async onModuleInit() {
    const url = process.env.MONGODB_URL || 'mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO';
    const dbName = process.env.MONGODB_DB_NAME || 'BOLSA_EMPLEO_DB_UNIPMYO';
    try {
      this.client = new MongoClient(url);
      await this.client.connect();
      this.collection = this.client.db(dbName).collection('videos_informativos');
      console.log('✅ S2 Mongo videos_informativos conectado');
    } catch (e: any) {
      console.warn('⚠️ S2 Mongo videos no disponible, usando memoria', e.message);
      this.collection = null;
    }
  }

  private mapDoc(d: any): Video {
    return new Video(String(d._id), d.titulo, d.youtube_url, d.descripcion, d.orden ?? 0, d.is_active ?? true, d.created_at ? new Date(d.created_at) : new Date(), d.updated_at ? new Date(d.updated_at) : new Date());
  }

  async findAllActive(): Promise<Video[]> {
    if (!this.collection) return this.memory.filter((v) => v.isActive).sort((a, b) => a.orden - b.orden);
    const docs = await this.collection.find({ is_active: true }).sort({ orden: 1 }).toArray();
    return docs.map((d) => this.mapDoc(d));
  }

  async findAll(): Promise<Video[]> {
    if (!this.collection) return [...this.memory].sort((a, b) => a.orden - b.orden);
    const docs = await this.collection.find({}).sort({ orden: 1 }).toArray();
    return docs.map((d) => this.mapDoc(d));
  }

  async findById(id: string): Promise<Video | null> {
    if (!this.collection) return this.memory.find((v) => v.id === id) || null;
    try {
      const oid = new ObjectId(id);
      const d = await this.collection.findOne({ _id: oid });
      return d ? this.mapDoc(d) : null;
    } catch {
      const d = await this.collection.findOne({ _id: id as any });
      return d ? this.mapDoc(d) : null;
    }
  }

  async save(video: Video): Promise<Video> {
    if (!this.collection) {
      const idx = this.memory.findIndex((v) => v.id === video.id);
      if (idx >= 0) this.memory[idx] = video; else this.memory.push(video);
      return video;
    }
    const doc = { titulo: video.titulo, youtube_url: video.youtubeUrl, descripcion: video.descripcion, orden: video.orden, is_active: video.isActive, updated_at: new Date(), created_at: video.createdAt };
    try {
      const oid = new ObjectId(video.id);
      await this.collection.updateOne({ _id: oid }, { $set: doc }, { upsert: true });
    } catch {
      await this.collection.updateOne({ _id: video.id as any }, { $set: doc }, { upsert: true });
    }
    return video;
  }

  async delete(id: string): Promise<void> {
    if (!this.collection) { this.memory = this.memory.filter((v) => v.id !== id); return; }
    try { await this.collection.deleteOne({ _id: new ObjectId(id) }); } catch { await this.collection.deleteOne({ _id: id as any }); }
  }

  async reorder(items: Array<{ id: string; orden: number }>): Promise<void> {
    if (!this.collection) {
      for (const { id, orden } of items) {
        const v = this.memory.find((m) => m.id === id);
        if (v) v.orden = orden;
      }
      return;
    }
    const bulk = items.map(({ id, orden }) => {
      try { return { updateOne: { filter: { _id: new ObjectId(id) }, update: { $set: { orden } } } }; }
      catch { return { updateOne: { filter: { _id: id as any }, update: { $set: { orden } } } }; }
    });
    if (bulk.length) await this.collection.bulkWrite(bulk as any);
  }

  async count(): Promise<number> {
    if (!this.collection) return this.memory.length;
    return this.collection.countDocuments();
  }
}
