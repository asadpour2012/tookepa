export type AiProviderId = 'avalai' | 'gapgpt';
export type AiDataClassification = 'public' | 'internal' | 'sensitive' | 'restricted';

export type AiTask =
  | 'report.generate'
  | 'assistant.respond'
  | 'discovery.respond'
  | 'custom';

export type AiCapability =
  | 'text.generate'
  | 'text.chat'
  | 'vision.analyze'
  | 'document.extract'
  | 'audio.transcribe'
  | 'audio.synthesize'
  | 'audio.realtime';

export type AiMessageRole = 'system' | 'user' | 'assistant';

export interface AiTextMessage {
  role: AiMessageRole;
  content: string;
}

export interface AiTextGenerationRequest {
  task: AiTask;
  capability: 'text.generate' | 'text.chat';
  messages: AiTextMessage[];
  locale: string;
  dataClassification: AiDataClassification;
  correlationId?: string;
  temperature?: number;
  maxOutputTokens?: number;
  deadlineMs?: number;
}

export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface AiTextGenerationResult {
  text: string;
  provider: AiProviderId;
  model: string;
  usage: AiUsage;
  usageReported: boolean;
  latencyMs: number;
  attempts: number;
  failoverUsed: boolean;
  failoverReason: string | null;
  correlationId: string;
  estimatedCostUsd: number | null;
}

export interface AiProviderCapabilities {
  capabilities: readonly AiCapability[];
  locales: readonly string[];
  approved: boolean;
  approvedTasks: readonly AiTask[];
}

export interface AiProviderAdapter {
  readonly id: AiProviderId;
  readonly model: string;
  readonly configured: boolean;
  readonly capabilities: AiProviderCapabilities;
  generateText(
    request: AiTextGenerationRequest,
    timeoutMs: number,
  ): Promise<Omit<AiTextGenerationResult, 'latencyMs' | 'attempts' | 'failoverUsed' | 'failoverReason' | 'correlationId' | 'estimatedCostUsd'>>;
}

export interface AiGatewayConfiguration {
  enabled: boolean;
  primary: AiProviderId;
  secondary: AiProviderId;
  failoverEnabled: boolean;
  maxAttempts: 1 | 2;
  requestTimeoutMs: number;
  circuitFailureThreshold: number;
  circuitResetMs: number;
  maxConcurrentRequests: number;
  maxRequestsPerMinute: number;
  providers: Record<AiProviderId, {
    baseUrl: string;
    apiKey: string;
    model: string;
    inputCostUsdPer1k?: number;
    outputCostUsdPer1k?: number;
    textCapabilityApproved: boolean;
    assistantCapabilityApproved?: boolean;
    discoveryCapabilityApproved?: boolean;
    conversationLocales?: readonly string[];
  }>;
}

