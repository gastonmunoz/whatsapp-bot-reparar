import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** Rate limits by WhatsApp phone number instead of by IP (30 msg/min). */
@Injectable()
export class PhoneThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    const body = (req?.body ?? {}) as Record<string, unknown>;
    const phone =
      (body.phone as string | undefined) ??
      ((body.data as { message?: { from?: string } } | undefined)?.message
        ?.from);
    if (typeof phone === 'string' && phone.length > 0) {
      return `phone:${phone}`;
    }
    return (req?.ip as string) ?? 'unknown';
  }
}
