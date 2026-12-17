export type SourceStatus = 'idle' | 'indexing' | 'ready' | 'error';

export type Source = {
  id: string;
  name: string;
  size: string;
  kind: string;
  enabled: boolean;
  status: SourceStatus;
  chunkCount?: number;
  progress?: number;
  error?: string;
};

export type Citation = {
  title: string;
  publisher: string;
  url?: string;
  sourceId?: string;
  excerpt?: string;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  bullets?: string[];
  citations?: Citation[];
  preview?: boolean;
  pending?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  group: 'Today' | 'Previous 7 days';
  messages: Message[];
};

export type AgentSettings = {
  systemPrompt: string;
  responseStyle: 'Simple' | 'Balanced' | 'Technical';
  creativity: number;
  webSearch: boolean;
  documentSearch: boolean;
  citations: boolean;
  apiKey: string;
  model: string;
  deepResearch: boolean;
};
