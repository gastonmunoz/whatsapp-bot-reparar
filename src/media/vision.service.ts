import { Injectable, Logger } from '@nestjs/common';
import { AnthropicService, MODEL_INTENT } from '../llm/anthropic.service';

type SupportedMediaType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/gif'
  | 'image/webp';

const VISION_PROMPT =
  'Sos los ojos de un handyman. Describi en 2-3 frases que desperfecto del hogar se ve en la imagen: que objeto/zona es, que falla se observa (mancha, fuga, grieta, rotura, etc.) y cualquier detalle util para diagnosticar. Si no se ve un desperfecto, deci que se ve.';

@Injectable()
export class VisionService {
  private readonly logger = new Logger(VisionService.name);

  constructor(private readonly anthropic: AnthropicService) {}

  /** Returns a short text description of the image, or null if vision is unavailable. */
  async describe(
    imageBase64: string,
    mediaType = 'image/jpeg',
  ): Promise<string | null> {
    if (!this.anthropic.enabled() || !imageBase64) {
      return null;
    }
    try {
      const res = await this.anthropic.raw.messages.create({
        model: MODEL_INTENT,
        max_tokens: 200,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: this.normalizeMediaType(mediaType),
                  data: imageBase64,
                },
              },
              { type: 'text', text: VISION_PROMPT },
            ],
          },
        ],
      });
      const desc = res.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join(' ')
        .trim();
      return desc || null;
    } catch (err) {
      this.logger.error(`Vision call failed: ${(err as Error).message}`);
      return null;
    }
  }

  private normalizeMediaType(mediaType: string): SupportedMediaType {
    const m = mediaType.toLowerCase();
    if (m.includes('png')) return 'image/png';
    if (m.includes('gif')) return 'image/gif';
    if (m.includes('webp')) return 'image/webp';
    return 'image/jpeg';
  }
}
