import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

interface RawRequest {
  headers: Record<string, string | string[] | undefined>;
  rawBody?: Buffer;
}

/** Verifies the Kapso webhook HMAC-SHA256 signature over the raw request body. */
@Injectable()
export class KapsoHmacGuard implements CanActivate {
  private readonly logger = new Logger(KapsoHmacGuard.name);

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<RawRequest>();
    const secret = process.env.KAPSO_WEBHOOK_SECRET;
    if (!secret) {
      this.logger.error('KAPSO_WEBHOOK_SECRET not set - rejecting webhook');
      throw new UnauthorizedException('webhook secret not configured');
    }

    const header = req.headers['x-kapso-signature'];
    const signature = Array.isArray(header) ? header[0] : header;
    const raw = req.rawBody;
    if (!signature || !raw) {
      throw new UnauthorizedException('missing webhook signature');
    }

    const expected = createHmac('sha256', secret).update(raw).digest('hex');
    const provided = signature.replace(/^sha256=/, '').trim();
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('invalid webhook signature');
    }
    return true;
  }
}
