import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';

export const MODEL_REASONING =
  process.env.LLM_MODEL_REASONING ?? 'claude-sonnet-4-6';
export const MODEL_INTENT =
  process.env.LLM_MODEL_INTENT ?? 'claude-haiku-4-5';

/**
 * Thin wrapper around the Anthropic SDK.
 * If ANTHROPIC_API_KEY is missing the service stays disabled and callers
 * fall back to canned responses - this keeps the MVP testable without a key.
 */
@Injectable()
export class AnthropicService {
  private readonly logger = new Logger(AnthropicService.name);
  private readonly client: Anthropic | null;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    this.client = apiKey ? new Anthropic({ apiKey }) : null;
    if (!this.client) {
      this.logger.warn('ANTHROPIC_API_KEY not set - LLM calls will use fallbacks');
    }
  }

  enabled(): boolean {
    return this.client !== null;
  }

  get raw(): Anthropic {
    if (!this.client) {
      throw new Error('Anthropic client not configured');
    }
    return this.client;
  }
}
