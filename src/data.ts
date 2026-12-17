import type { AgentSettings, Conversation, Source } from './types';

export const defaultSettings: AgentSettings = {
  systemPrompt:
    'You are Axiom, a careful science research assistant. Explain ideas clearly, ground claims in retrieved evidence, acknowledge uncertainty, and never invent citations.',
  responseStyle: 'Balanced',
  creativity: 0.3,
  webSearch: true,
  documentSearch: true,
  citations: true,
  apiKey: '',
  model: 'gpt-4o-mini',
  deepResearch: false,
};

export const initialSources: Source[] = [];
export const initialConversations: Conversation[] = [];
