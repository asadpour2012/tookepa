export type ConversationStatus = 'ACTIVE' | 'PAUSED' | 'CLOSED';
export type ConversationMessageRole = 'USER' | 'ASSISTANT';

export interface ConversationAttachment {
  id?: string;
  name?: string;
  mimeType?: string;
  size?: number;
  kind?: 'image' | 'audio' | 'file';
  url?: string;
}

export interface ConversationMessage {
  id: string;
  role: ConversationMessageRole;
  content: string;
  attachments: ConversationAttachment[];
  createdAt: string;
}

export interface ConversationAggregate {
  conversationId: string;
  actorId: string;
  status: ConversationStatus;
  version: number;
  locale: string;
  specialistId: string | null;
  /** Last active self-discovery specialist, retained across temporary General side questions. */
  activeDiscoverySpecialistId?: string | null;
  messages: ConversationMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationTurnContext {
  /** Snapshot read while this turn owns the conversation lock. */
  conversation: ConversationAggregate | null;
}

export interface ConversationReceipt<T = unknown> {
  commandId: string;
  fingerprint: string;
  result: T;
}

export interface ConversationTurnInput {
  conversationId: string;
  commandId: string;
  actorId: string | null;
  locale: string;
  userMessage: string;
  messageRole?: ConversationMessageRole;
  attachments: ConversationAttachment[];
  specialistId?: string;
  metadata?: Record<string, unknown>;
}

export interface ConversationTurnResponse {
  conversationId: string;
  assistantMessage: string;
}

export type ConversationTurnHandler<TResult extends ConversationTurnResponse> =
  (context: ConversationTurnContext) => Promise<TResult> | TResult;
