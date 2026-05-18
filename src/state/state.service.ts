import { Injectable } from '@nestjs/common';
import { ConversationState, ConversationTurn, Intent } from '../types';

const MAX_TURNS = 8;
const MAX_SEEN_IDS = 100;

@Injectable()
export class StateService {
  private readonly states = new Map<string, ConversationState>();
  private readonly seenIds: string[] = [];
  private readonly seenSet = new Set<string>();

  get(phone: string): ConversationState {
    let state = this.states.get(phone);
    if (!state) {
      state = {
        phone,
        turns: [],
        lastIntent: null,
        lastImageDescription: null,
        updatedAt: Date.now(),
      };
      this.states.set(phone, state);
    }
    return state;
  }

  appendTurn(phone: string, turn: ConversationTurn): void {
    const state = this.get(phone);
    state.turns.push(turn);
    if (state.turns.length > MAX_TURNS) {
      state.turns.splice(0, state.turns.length - MAX_TURNS);
    }
    state.updatedAt = Date.now();
  }

  setIntent(phone: string, intent: Intent): void {
    this.get(phone).lastIntent = intent;
  }

  setImageDescription(phone: string, description: string): void {
    this.get(phone).lastImageDescription = description;
  }

  /** Returns true if this message id was already processed; records it otherwise. */
  isDuplicate(messageId: string): boolean {
    if (!messageId) return false;
    if (this.seenSet.has(messageId)) return true;
    this.seenSet.add(messageId);
    this.seenIds.push(messageId);
    if (this.seenIds.length > MAX_SEEN_IDS) {
      const evicted = this.seenIds.shift();
      if (evicted) this.seenSet.delete(evicted);
    }
    return false;
  }

  activePhones(): number {
    return this.states.size;
  }
}
