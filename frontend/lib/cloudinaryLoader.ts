/**
 * Cloudinary Loader para next/image.
 * Permite optimizar imágenes en tiempo real usando las transformaciones de Cloudinary.
 */
export default function cloudinaryLoader({ 
    src, 
    width, 
    quality 
}: { 
    src: string; 
    width: number; 
    quality?: number 
}) {
    // Si la URL no es de Cloudinary, retornamos la fuente original
    if (!src.includes('res.cloudinary.com')) {
        return src;
    }

    // Parámetros de transformación:
    // w_[width]: Redimensionar al ancho solicitado por Next.js
    // c_limit: Escala la imagen para que quepa dentro del ancho sin estirarla
    // q_auto o q_[quality]: Optimiza la calidad automáticamente o usa la solicitada
    // f_auto: Selecciona automáticamente el mejor formato (AVIF > WebP > JPG)
    const params = [
        `w_${width}`,
        'c_limit',
        `q_${quality || 'auto'}`,
        'f_auto'
    ].join(',');

    // Cloudinary URLs suelen tener el formato: .../upload/v1234567/public_id.jpg
    // Insertamos los parámetros justo después de '/upload/'
    return src.replace('/upload/', `/upload/${params}/`);
}
