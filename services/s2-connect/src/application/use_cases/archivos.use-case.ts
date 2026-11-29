import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { isAllowedCloudinaryPdf } from '../../domain/entities/archivo';

// Mirror backend/app/routers/archivos.py:_is_allowed_cloudinary_pdf + proxy logic
@Injectable()
export class ProxyPdfUseCase {
  private getCloudName(): string {
    return process.env.CLOUDINARY_CLOUD_NAME || '';
  }

  async execute(url: string, filename: string): Promise<{ content: Buffer; contentType: string; filename: string }> {
    const cloudName = this.getCloudName();
    if (!isAllowedCloudinaryPdf(url, cloudName)) throw new ForbiddenException('URL no permitida.');
    // Try direct fetch with SSRF hardening
    const variants = this.buildVariants(url);
    let lastError: string | null = null;

    for (const variant of variants) {
      if (!isAllowedCloudinaryPdf(variant, cloudName)) continue;
      try {
        const res = await fetch(variant, { headers: { Accept: 'application/pdf,*/*', 'User-Agent': 'UniPutumayo-CV-Proxy/1.0' }, redirect: 'manual' } as any);
        // handle redirect manually
        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers.get('location');
          if (loc && !isAllowedCloudinaryPdf(loc, cloudName)) {
            lastError = `redirect blocked ${loc}`;
            continue;
          }
          if (loc) {
            const r2 = await fetch(loc, { headers: { Accept: 'application/pdf,*/*' } } as any);
            if (r2.ok) {
              const buf = Buffer.from(await r2.arrayBuffer());
              if (buf.length > 3 * 1024 * 1024) throw new BadRequestException('PDF excede 3MB');
              return { content: buf, contentType: 'application/pdf', filename };
            }
          }
        }
        if (res.ok) {
          const ctype = res.headers.get('content-type') || '';
          if (!ctype.toLowerCase().includes('pdf') && !ctype.toLowerCase().includes('octet')) {
            lastError = `wrong ctype ${ctype}`;
            continue;
          }
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 3 * 1024 * 1024) throw new BadRequestException('PDF excede 3MB');
          return { content: buf, contentType: 'application/pdf', filename };
        }
        lastError = `status ${res.status}`;
      } catch (e: any) {
        lastError = e.message;
      }
    }
    throw new BadRequestException(`No se pudo obtener el PDF. ${lastError || ''}`);
  }

  private buildVariants(url: string): string[] {
    const variants: string[] = [];
    const seen = new Set<string>();
    const add = (v: string) => { if (!seen.has(v)) { seen.add(v); variants.push(v); } };
    add(url);
    if (url.toLowerCase().endsWith('.pdf')) add(url.slice(0, -4));
    else add(`${url}.pdf`);
    if (url.includes('/raw/')) { const s = url.replace('/raw/', '/image/'); add(s); add(`${s}.pdf`); }
    else if (url.includes('/image/')) { const s = url.replace('/image/', '/raw/'); add(s); add(`${s}.pdf`); }
    return variants;
  }
}
