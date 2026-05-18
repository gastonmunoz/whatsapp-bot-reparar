import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { WebhookService } from './webhook.service';
import { KapsoClient } from '../kapso/kapso.client';
import { KapsoHmacGuard } from './hmac.guard';
import { PhoneThrottlerGuard } from './phone-throttler.guard';
import {
  KapsoWebhookDto,
  normalizeKapsoPayload,
} from './dto/kapso-payload.dto';

@Controller('api/webhook')
export class WebhookController {
  constructor(
    private readonly webhook: WebhookService,
    private readonly kapso: KapsoClient,
  ) {}

  @Post()
  @HttpCode(200)
  @UseGuards(KapsoHmacGuard, PhoneThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async receive(@Body() body: KapsoWebhookDto): Promise<Record<string, unknown>> {
    const msg = normalizeKapsoPayload(body);
    if (!msg) {
      return { ok: true, ignored: true };
    }
    const result = await this.webhook.process(msg);
    if (result.intent !== 'duplicate' && result.reply) {
      await this.kapso.sendText(msg.phone, result.reply);
    }
    return { ok: true, intent: result.intent };
  }
}
