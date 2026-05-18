import { Injectable, Logger } from '@nestjs/common';
import { AnthropicService, MODEL_REASONING } from './anthropic.service';
import { buildSystemPrompt } from './prompts/system.prompt';
import { ConversationTurn, Intent } from '../types';

interface GenerateParams {
  intent: Intent;
  text: string;
  imageDescription: string | null;
  history: ConversationTurn[];
}

const FALLBACK: Record<Intent, string> = {
  diagnose_repair:
    'Para diagnosticarte bien necesito verlo: mandame una foto del desperfecto y contame en una linea que esta pasando. (El servicio de IA esta momentaneamente sin configurar.)',
  diy_steps:
    'En cuanto vea bien el problema te paso los pasos y los materiales de ferreteria. Mandame una foto. (El servicio de IA esta momentaneamente sin configurar.)',
  fair_price:
    'Como referencia AMBA 2026: una visita de diagnostico va $25.000-$46.000 y una destapacion simple $30.000-$52.000. Sube en urgencias y fines de semana. (El servicio de IA esta momentaneamente sin configurar.)',
  general:
    'Hola, soy ReparAR. Contame que se te rompio en casa y, si podes, mandame una foto. Ojo: ante cualquier riesgo siempre conviene un profesional matriculado.',
};

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);

  constructor(private readonly anthropic: AnthropicService) {}

  async generateReply(params: GenerateParams): Promise<string> {
    const { intent, text, imageDescription, history } = params;
    if (!this.anthropic.enabled()) {
      return FALLBACK[intent];
    }

    const userContent =
      text.trim() ||
      (imageDescription ? '(el usuario mando una foto, sin texto)' : 'hola');

    const messages = [
      ...history.map((t) => ({
        role: t.role,
        content: t.text,
      })),
      { role: 'user' as const, content: userContent },
    ];

    try {
      const res = await this.anthropic.raw.messages.create({
        model: MODEL_REASONING,
        max_tokens: 600,
        system: buildSystemPrompt(intent, imageDescription),
        messages,
      });
      const out = res.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('\n')
        .trim();
      return out || FALLBACK[intent];
    } catch (err) {
      this.logger.error(`LLM call failed: ${(err as Error).message}`);
      return FALLBACK[intent];
    }
  }
}
