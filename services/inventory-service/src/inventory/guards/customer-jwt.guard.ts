import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface CustomerJwtPayload {
  sub?: string;
  email?: string;
  fullName?: string;
  role?: string;
  exp?: number;
}

@Injectable()
export class CustomerJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer token');
    }

    const token = authHeader.slice(7).trim();
    request.user = this.verifyHs256(token);
    return true;
  }

  private verifyHs256(token: string): CustomerJwtPayload {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Malformed JWT token');
    }

    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const secret = process.env.JWT_SECRET || 'novacart_dev_jwt_secret_2026';
    const expectedSig = createHmac('sha256', secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64url');

    const sigBuf = Buffer.from(encodedSig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      throw new UnauthorizedException('Invalid JWT signature');
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as CustomerJwtPayload;

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      throw new UnauthorizedException('JWT token expired');
    }

    return payload;
  }
}
