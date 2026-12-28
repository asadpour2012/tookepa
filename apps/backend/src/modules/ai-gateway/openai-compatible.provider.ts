import { Logger } from '@nestjs/common';
import type {
  AiGatewayConfiguration,
  AiProviderAdapter,
  AiProviderCapabilities,
  AiProviderId,
  AiTextGenerationRequest,
} from './ai-gateway.contracts.js';
import { AiProviderError, classifyAiProviderHttpError } from './ai-gateway.errors.js';

interface ChatCompletionResponse {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export class OpenAiCompatibleProvider implements AiProviderAdapter {
  private readonly logger: Logger;
  readonly model: string;
  readonly configured: boolean;
  readonly capabilities: AiProviderCapabilities;

  constructor(
    readonly id: AiProviderId,
    private readonly config: AiGatewayConfiguration['providers'][AiProviderId],
    private readonly timeoutDefaultMs: number,
  ) {
    this.logger = new Logger(`AiProvider:${id}`);
    this.model = config.model;
    this.configured = Boolean(config.apiKey);
    const approvedTasks = [
      ...(config.textCapabilityApproved ? ['report.generate' as const] : []),
      ...(config.assistantCapabilityApproved ? ['assistant.respond' as const] : []),
      ...(config.discoveryCapabilityApproved ? ['discovery.respond' as const] : []),
    ];
    this.capabilities = {
      capabilities: ['text.generate', 'text.chat'],
      locales: [
        ...(config.textCapabilityApproved ? ['fa'] : []),
        ...(config.conversationLocales ?? []),
      ],
      approved: approvedTasks.length > 0,
      approvedTasks,
    };
  }

  async generateText(request: AiTextGenerationRequest, timeoutMs: number) {
    if (!this.config.apiKey) {
      throw new AiProviderError('Provider API key is not configured', this.id, 'authentication');
    }

    const effectiveTimeout = Math.max(1, Math.min(timeoutMs, this.timeoutDefaultMs));
    const payload = {
      model: this.model,
      messages: request.messages,
      ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
      ...(request.maxOutputTokens === undefined ? {} : { max_tokens: request.maxOutputTokens }),
    };

    let response: Response;
    try {
      response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(effectiveTimeout),
      });
    } catch (error) {
      const timedOut = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name);
      throw new AiProviderError(
        timedOut ? 'Provider request timed out' : 'Provider network request failed',
        this.id,
        timedOut ? 'timeout' : 'network',
      );
    }

    if (!response.ok) {
      let providerCode: string | undefined;
      try {
        const body = (await response.json()) as { error?: { code?: string; type?: string } };
        providerCode = body.error?.code ?? body.error?.type;
      } catch {
        // Provider response bodies are deliberately not logged or retained.
      }
      const error = classifyAiProviderHttpError(this.id, response.status, providerCode);
      this.logger.warn(`request_failed status=${response.status} kind=${error.kind}`);
      throw error;
    }

    let body: ChatCompletionResponse;
    try {
      body = (await response.json()) as ChatCompletionResponse;
    } catch {
      throw new AiProviderError('Provider returned an unreadable response', this.id, 'invalid_response', response.status);
    }

    const text = body.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new AiProviderError('Provider returned empty content', this.id, 'invalid_response', response.status);
    }

    const inputTokens = body.usage?.prompt_tokens ?? 0;
    const outputTokens = body.usage?.completion_tokens ?? 0;
    return {
      text,
      provider: this.id,
      model: body.model ?? this.model,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: body.usage?.total_tokens ?? inputTokens + outputTokens,
      },
      usageReported:
        body.usage?.prompt_tokens !== undefined &&
        body.usage?.completion_tokens !== undefined,
    };
  }

  estimateCost(inputTokens: number, outputTokens: number): number | null {
    const inputRate = this.config.inputCostUsdPer1k;
    const outputRate = this.config.outputCostUsdPer1k;
    if (inputRate === undefined || outputRate === undefined) return null;
    return (inputTokens * inputRate + outputTokens * outputRate) / 1000;
  }
}
