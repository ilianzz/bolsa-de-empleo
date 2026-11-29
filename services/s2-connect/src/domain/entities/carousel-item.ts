/**
 * Entidad pura CarouselItem – dominio S2
 * Mirror de backend/app/models/carousel.py
 */
export class CarouselItem {
  constructor(
    public readonly id: string,
    public titulo: string,
    public descripcion: string,
    public imagenUrl: string,
    public enlace?: string,
    public textoBoton?: string,
    public orden: number = 0,
    public isActive: boolean = true,
    public cloudinaryPublicId?: string,
  ) {}

  activar() {
    this.isActive = true;
  }
  desactivar() {
    this.isActive = false;
  }
}
