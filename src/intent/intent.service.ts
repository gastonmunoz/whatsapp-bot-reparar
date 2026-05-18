import { Injectable, Logger } from '@nestjs/common';
import { AnthropicService, MODEL_INTENT } from '../llm/anthropic.service';
import { INTENTS, DEFAULT_INTENT } from './intents.config';
import { Intent } from '../types';

const VALID = new Set<Intent>(INTENTS.map((i) => i.id));

@Injectable()
export class IntentService {
  private readonly logger = new Logger(IntentService.name);

  constructor(private readonly anthropic: AnthropicService) {}

  async classify(text: string, hasImage: boolean): Promise<Intent> {
    if (!this.anthropic.enabled()) {
      return this.heuristic(text, hasImage);
    }
    try {
      const res = await this.anthropic.raw.messages.create({
        model: MODEL_INTENT,
        max_tokens: 16,
        system: this.classifierPrompt(),
        messages: [
          {
            role: 'user',
            content: `${hasImage ? '[el usuario adjunto una foto] ' : ''}${text || '(sin texto)'}`,
          },
        ],
      });
      const raw = res.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('')
        .trim()
        .toLowerCase();
      const match = [...VALID].find((id) => raw.includes(id));
      return match ?? this.heuristic(text, hasImage);
    } catch (err) {
      this.logger.error(`Intent classification failed: ${(err as Error).message}`);
      return this.heuristic(text, hasImage);
    }
  }

  private classifierPrompt(): string {
    const list = INTENTS.map((i) => `- ${i.id}: ${i.description}`).join('\n');
    return `Clasifica el mensaje del usuario en UNA de estas intenciones de un bot de arreglos del hogar:\n${list}\n\nResponde SOLO con el id, sin nada mas.`;
  }

  private heuristic(text: string, hasImage: boolean): Intent {
    const t = text.toLowerCase();
    const asksHowMuch = /(cu[aá]nto|precio|presupuesto|cobr|sale|caro)/.test(t);
    if (asksHowMuch) return 'fair_price';
    if (/(c[oó]mo .*(arregl|repar|hago|cambio)|paso a paso|qu[eé] necesito)/.test(t)) {
      return 'diy_steps';
    }
    if (
      hasImage ||
      /(rompi|gotea|p[eé]rdida|pierde|no anda|no func|mancha|humedad|tap[oó]|fuga|salt[oó]|fisura|grieta)/.test(
        t,
      )
    ) {
      return 'diagnose_repair';
    }
    return DEFAULT_INTENT;
  }
}
