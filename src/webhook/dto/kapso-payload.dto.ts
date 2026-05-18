import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { IncomingMessage } from '../../types';

/**
 * Assumed Kapso inbound webhook shape. Adjust the normalizer below to match
 * the exact payload your Kapso WhatsApp channel sends.
 */
export interface KapsoWebhookDto {
  event?: string;
  data?: {
    message?: {
      id?: string;
      from?: string;
      type?: string;
      text?: { body?: string };
      image?: { base64?: string; url?: string; mime_type?: string };
      caption?: string;
    };
  };
}

/** Body of the Kapso-free POST /api/test endpoint. */
export class TestMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  phone!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  message!: string;

  @IsOptional()
  @IsString()
  imageBase64?: string;

  @IsOptional()
  @IsString()
  imageMediaType?: string;
}

/** Maps a raw Kapso webhook body to the bot's internal message shape. */
export function normalizeKapsoPayload(
  body: KapsoWebhookDto,
): IncomingMessage | null {
  const m = body?.data?.message;
  if (!m || !m.from) return null;

  const text = m.text?.body ?? m.caption ?? '';
  const incoming: IncomingMessage = {
    phone: m.from,
    text,
    messageId: m.id ?? `${m.from}-${Date.now()}`,
  };
  if (m.image?.base64) {
    incoming.imageBase64 = m.image.base64;
    incoming.imageMediaType = m.image.mime_type ?? 'image/jpeg';
  }
  return incoming;
}
