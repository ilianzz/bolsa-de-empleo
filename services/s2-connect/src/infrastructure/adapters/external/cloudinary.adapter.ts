import { Injectable, Logger } from '@nestjs/common';
import { StoragePort } from '../../../application/ports/out/carousel.repository';

const FOLDER_RESOURCE_TYPE: Record<string, string> = {
  carousel: 'image',
  convocatorias: 'image',
  logos_empresas: 'image',
  fotos_perfil: 'image',
  cv_egresados: 'raw',
  cv_postulaciones: 'raw',
  // aliases
  fotos: 'image',
  flyers: 'image',
  documentos: 'raw',
  logos: 'image',
};

@Injectable()
export class CloudinaryAdapter implements StoragePort {
  private readonly logger = new Logger(CloudinaryAdapter.name);

  async upload(file: Buffer, folder: string, filename: string): Promise<{ url: string; publicId: string }> {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const resourceType = FOLDER_RESOURCE_TYPE[folder] || 'auto';
    if (!cloudName) {
      this.logger.warn(`[Cloudinary] sin credenciales, usando url dummy para ${folder}/${filename}`);
      return { url: `https://res.cloudinary.com/demo/${folder}/${filename}`, publicId: `${folder}/${filename}` };
    }
    const { v2: cloudinary } = await import('cloudinary');
    cloudinary.config({
      cloud_name: cloudName,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder, public_id: filename, resource_type: resourceType as any }, (err, result) => {
        if (err || !result) return reject(err);
        this.logger.log(`[Cloudinary] subido ${result.public_id} (${resourceType})`);
        resolve({ url: result.secure_url, publicId: result.public_id });
      });
      stream.end(file);
    });
  }

  async destroy(publicId: string): Promise<void> {
    if (!process.env.CLOUDINARY_CLOUD_NAME) return;
    const { v2: cloudinary } = await import('cloudinary');
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    // Intenta image → raw → video (mirror utils/cloudinary_utils.py:128)
    for (const rt of ['image', 'raw', 'video'] as const) {
      try {
        const res = await cloudinary.uploader.destroy(publicId, { resource_type: rt });
        if (res.result === 'ok') {
          this.logger.log(`[Cloudinary] eliminado ${publicId} (${rt})`);
          return;
        }
      } catch (e: any) {
        this.logger.debug(`destroy ${publicId} ${rt} → ${e.message}`);
      }
    }
    this.logger.warn(`[Cloudinary] no se pudo eliminar ${publicId}`);
  }
}
