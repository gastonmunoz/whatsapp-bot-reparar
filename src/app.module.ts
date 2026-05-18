import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { HealthController } from './health/health.controller';
import { WebhookController } from './webhook/webhook.controller';
import { TestController } from './webhook/test.controller';
import { WebhookService } from './webhook/webhook.service';
import { PhoneThrottlerGuard } from './webhook/phone-throttler.guard';
import { StateService } from './state/state.service';
import { IntentService } from './intent/intent.service';
import { AnthropicService } from './llm/anthropic.service';
import { LlmService } from './llm/llm.service';
import { VisionService } from './media/vision.service';
import { KapsoClient } from './kapso/kapso.client';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [HealthController, WebhookController, TestController],
  providers: [
    WebhookService,
    StateService,
    IntentService,
    AnthropicService,
    LlmService,
    VisionService,
    KapsoClient,
    PhoneThrottlerGuard,
  ],
})
export class AppModule {}
