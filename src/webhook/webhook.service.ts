import { Injectable, Logger } from '@nestjs/common';
import { StateService } from '../state/state.service';
import { IntentService } from '../intent/intent.service';
import { VisionService } from '../media/vision.service';
import { LlmService } from '../llm/llm.service';
import { BotResult, IncomingMessage } from '../types';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private readonly state: StateService,
    private readonly intent: IntentService,
    private readonly vision: VisionService,
    private readonly llm: LlmService,
  ) {}

  /** Full pipeline: dedupe -> vision -> intent -> reply -> persist state. */
  async process(msg: IncomingMessage): Promise<BotResult> {
    const startedAt = Date.now();

    if (this.state.isDuplicate(msg.messageId)) {
      return { reply: '', intent: 'duplicate', latencyMs: Date.now() - startedAt };
    }

    const conversation = this.state.get(msg.phone);
    const history = [...conversation.turns];

    let imageDescription = conversation.lastImageDescription;
    if (msg.imageBase64) {
      const fresh = await this.vision.describe(
        msg.imageBase64,
        msg.imageMediaType,
      );
      if (fresh) {
        imageDescription = fresh;
        this.state.setImageDescription(msg.phone, fresh);
      }
    }

    const intent = await this.intent.classify(msg.text, Boolean(msg.imageBase64));

    const reply = await this.llm.generateReply({
      intent,
      text: msg.text,
      imageDescription,
      history,
    });

    const userTurnText = msg.imageBase64
      ? `${msg.text} [foto adjunta]`.trim()
      : msg.text;
    this.state.appendTurn(msg.phone, { role: 'user', text: userTurnText });
    this.state.appendTurn(msg.phone, { role: 'assistant', text: reply });
    this.state.setIntent(msg.phone, intent);

    const latencyMs = Date.now() - startedAt;
    this.logger.log(
      JSON.stringify({ phone: msg.phone, intent, latency_ms: latencyMs }),
    );

    return { reply, intent, latencyMs };
  }
}
