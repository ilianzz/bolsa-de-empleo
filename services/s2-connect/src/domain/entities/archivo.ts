/**
 * Value Object Archivo – validaciones de seguridad (magic bytes, doble extensión)
 * Mirror backend/app/services/storage/service.py
 */

export const FOLDER_CONFIG: Record<string, { exts: Set<string>; maxMb: number; resourceType: string }> = {
  convocatorias: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']), maxMb: 10, resourceType: 'image' },
  carousel: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp']), maxMb: 10, resourceType: 'image' },
  logos_empresas: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']), maxMb: 5, resourceType: 'image' },
  fotos_perfil: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp']), maxMb: 5, resourceType: 'image' },
  cvs: { exts: new Set(['.pdf']), maxMb: 10, resourceType: 'raw' },
  // aliases legacy
  flyers: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']), maxMb: 10, resourceType: 'auto' },
  documentos: { exts: new Set(['.pdf']), maxMb: 10, resourceType: 'raw' },
  fotos: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp']), maxMb: 5, resourceType: 'image' },
  logos: { exts: new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']), maxMb: 5, resourceType: 'image' },
};

export const ALLOWED_FOLDERS = new Set(['fotos', 'flyers', 'documentos', 'logos', 'convocatorias', 'carousel', 'cvs']);

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function validateMagicBytes(content: Buffer, suffix: string): boolean {
  if (!content || content.length === 0) return false;
  if (suffix === '.pdf') return content.subarray(0, 4).toString() === '%PDF';
  if (suffix === '.png') return content.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (suffix === '.jpg' || suffix === '.jpeg') return content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff;
  if (suffix === '.webp') return content.subarray(0, 4).toString() === 'RIFF' && content.subarray(8, 12).toString() === 'WEBP';
  if (suffix === '.svg') {
    const head = content.subarray(0, 2048).toString('utf-8').toLowerCase();
    return head.includes('<svg');
  }
  return true;
}

export function validateDoubleExtension(filename: string): boolean {
  const parts = filename.toLowerCase().split('.');
  if (parts.length <= 2) return true;
  const dangerous = new Set(['php', 'exe', 'sh', 'js', 'html', 'htm', 'py', 'phtml']);
  for (let i = 1; i < parts.length - 1; i++) {
    if (dangerous.has(parts[i])) return false;
  }
  return true;
}

export function validateFilename(filename: string): boolean {
  if (!filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) return false;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return false;
  if (filename.startsWith('.') || filename.length > 255) return false;
  return true;
}

export function isAllowedCloudinaryPdf(url: string, cloudName: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'res.cloudinary.com') return false;
    if (!parsed.pathname.startsWith(`/${cloudName}/`)) return false;
    return true;
  } catch {
    return false;
  }
}
