/**
 * Entidad pura Video – S2 CONNECT
 * Mirror backend/app/models/video.py
 */
export class Video {
  constructor(
    public readonly id: string,
    public titulo: string,
    public youtubeUrl: string,
    public descripcion?: string,
    public orden: number = 0,
    public isActive: boolean = true,
    public createdAt: Date = new Date(),
    public updatedAt: Date = new Date(),
  ) {}

  update(fields: Partial<Pick<Video, 'titulo' | 'youtubeUrl' | 'descripcion' | 'orden' | 'isActive'>>) {
    if (fields.titulo !== undefined) this.titulo = fields.titulo;
    if (fields.youtubeUrl !== undefined) this.youtubeUrl = fields.youtubeUrl;
    if (fields.descripcion !== undefined) this.descripcion = fields.descripcion;
    if (fields.orden !== undefined) this.orden = fields.orden;
    if (fields.isActive !== undefined) this.isActive = fields.isActive;
    this.updatedAt = new Date();
  }

  static validateYoutubeUrl(url: string): boolean {
    try {
      const u = new URL(url);
      return /(youtube\.com|youtu\.be)/.test(u.hostname);
    } catch {
      return false;
    }
  }
}
