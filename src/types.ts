export type Source = {
  id: string;
  name: string;
  size: string;
  kind: string;
  enabled: boolean;
};

export type Citation = {
  title: string;
  publisher: string;
  url: string;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  bullets?: string[];
  citations?: Citation[];
  preview?: boolean;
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
};

export type AIConnection = {
  baseUrl: string;
  model: string;
  apiKey: string;
  embeddingModel: string;
};
