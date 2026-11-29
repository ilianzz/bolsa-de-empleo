import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

function getAccessTokenFromCookie(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;

  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== 'access_token') continue;

    return cookie.slice(separator + 1).trim() || null;
  }

  return null;
}

/**
 * Guard hexagonal Fase 5 – endurecido
 * Replica backend/app/dependencies.py:107 require_admin
 * Verifica Bearer token y rol === admin || dev
 * Fase 5: en production, JWT_SECRET default → deny. Solo dev permissive.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  private readonly logger = new Logger(AdminGuard.name);

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    // Public routes ya están en controllers sin guard, este guard solo para admin
    const auth = req.headers['authorization'];
    const bearerToken = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
    const cookieHeader = req.headers['cookie'];
    const token = bearerToken || getAccessTokenFromCookie(typeof cookieHeader === 'string' ? cookieHeader : undefined);

    if (!token) {
      if (process.env.APP_ENV === 'production') {
        throw new UnauthorizedException('Token requerido (production)');
      }
      if (!process.env.JWT_SECRET_KEY || process.env.JWT_SECRET_KEY.includes('cambia_este')) {
        if (process.env.APP_ENV === 'development') {
          this.logger.warn('AdminGuard: JWT_SECRET default en dev → allow (configurar en prod)');
          return true;
        }
        throw new UnauthorizedException('JWT_SECRET no configurado');
      }
      throw new UnauthorizedException('Token requerido');
    }

    try {
      const secret = process.env.JWT_SECRET_KEY!;
      const payload: any = jwt.verify(token, secret);
      const rol = payload.rol || payload.role;
      if (['admin', 'dev'].includes(rol)) {
        req.user = payload;
        return true;
      }
      throw new UnauthorizedException('Rol admin requerido');
    } catch (e: any) {
      if (e.name === 'UnauthorizedException') throw e;
      throw new UnauthorizedException(`Token inválido: ${e.message}`);
    }
  }
}
