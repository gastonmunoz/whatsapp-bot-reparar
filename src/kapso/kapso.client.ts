import { Injectable, Logger } from '@nestjs/common';

/**
 * Minimal client to push outbound WhatsApp messages through Kapso.
 * If KAPSO_API_KEY is not set the client logs and no-ops - the bot still
 * works through the /api/test endpoint without a Kapso account.
 */
@Injectable()
export class KapsoClient {
  private readonly logger = new Logger(KapsoClient.name);
  private readonly baseUrl =
    process.env.KAPSO_BASE_URL ?? 'https://api.kapso.ai';
  private readonly apiKey = process.env.KAPSO_API_KEY ?? '';

  async sendText(phone: string, text: string): Promise<void> {
    if (!this.apiKey) {
      this.logger.warn(
        `KAPSO_API_KEY not set - would send to ${phone}: "${text.slice(0, 60)}..."`,
      );
      return;
    }
    try {
      const res = await fetch(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({ to: phone, type: 'text', text: { body: text } }),
      });
      if (!res.ok) {
        this.logger.error(`Kapso send failed: ${res.status} ${await res.text()}`);
      }
    } catch (err) {
      this.logger.error(`Kapso send error: ${(err as Error).message}`);
    }
  }
}
