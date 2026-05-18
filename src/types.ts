export type Intent = 'diagnose_repair' | 'diy_steps' | 'fair_price' | 'general';

export interface IncomingMessage {
  phone: string;
  text: string;
  messageId: string;
  imageBase64?: string;
  imageMediaType?: string;
}

export interface BotResult {
  reply: string;
  intent: Intent | 'duplicate';
  latencyMs: number;
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ConversationState {
  phone: string;
  turns: ConversationTurn[];
  lastIntent: Intent | null;
  lastImageDescription: string | null;
  updatedAt: number;
}
