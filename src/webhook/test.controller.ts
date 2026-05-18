import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { Throttle } from '@nestjs/throttler';
import { WebhookService } from './webhook.service';
import { PhoneThrottlerGuard } from './phone-throttler.guard';
import { TestMessageDto } from './dto/kapso-payload.dto';

/**
 * Kapso-free endpoint for local testing and curl checks.
 * Runs the full pipeline and returns the bot reply in the JSON response
 * instead of pushing it to WhatsApp. MVP-only.
 */
@Controller('api/test')
export class TestController {
  constructor(private readonly webhook: WebhookService) {}

  @Post()
  @HttpCode(200)
  @UseGuards(PhoneThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async simulate(
    @Body() dto: TestMessageDto,
  ): Promise<Record<string, unknown>> {
    const result = await this.webhook.process({
      phone: dto.phone,
      text: dto.message,
      messageId: `test-${Date.now()}-${randomBytes(4).toString('hex')}`,
      imageBase64: dto.imageBase64,
      imageMediaType: dto.imageMediaType,
    });
    return {
      ok: true,
      bot_response: result.reply,
      intent_detected: result.intent,
      latency_ms: result.latencyMs,
    };
  }
}
