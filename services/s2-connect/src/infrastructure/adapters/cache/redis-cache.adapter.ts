import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { CachePort } from '../../../application/ports/out/cache.port';

@Injectable()
export class RedisCacheAdapter extends CachePort implements OnModuleInit, OnModuleDestroy {
  private client: any = null;
  private memory = new Map<string, { value: unknown; expiresAt?: number }>();

  async onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379/0';
    try {
      const Redis = (await import('ioredis')).default;
      this.client = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1 });
      await this.client.connect().catch(() => null);
      // Test ping
      await this.client.ping().catch(() => { throw new Error('ping fail'); });
      console.log('✅ S2 Redis conectado');
    } catch (e: any) {
      console.warn('⚠️ S2 Redis no disponible, usando memoria', e.message);
      this.client = null;
    }
  }

  async onModuleDestroy() {
    if (this.client) await this.client.quit().catch(() => null);
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.client) {
      try {
        const raw = await this.client.get(key);
        if (!raw) return null;
        return JSON.parse(raw) as T;
      } catch { /* fallback memory */ }
    }
    const entry = this.memory.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) { this.memory.delete(key); return null; }
    return entry.value as T;
  }

  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    if (this.client) {
      try {
        await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
        return;
      } catch {}
    }
    this.memory.set(key, { value, expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined });
  }

  async del(key: string): Promise<void> {
    if (this.client) await this.client.del(key).catch(() => null);
    this.memory.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    if (this.client) {
      const n = await this.client.exists(key).catch(() => 0);
      if (n) return true;
    }
    const e = this.memory.get(key);
    if (!e) return false;
    if (e.expiresAt && Date.now() > e.expiresAt) { this.memory.delete(key); return false; }
    return true;
  }
}
