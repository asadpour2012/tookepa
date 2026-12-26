import type { AiProviderAdapter, AiProviderId } from './ai-gateway.contracts.js';

export class AiProviderRegistry {
  private readonly providers: Record<AiProviderId, AiProviderAdapter>;

  constructor(avalai: AiProviderAdapter, gapgpt: AiProviderAdapter) {
    this.providers = { avalai, gapgpt };
  }

  get(provider: AiProviderId): AiProviderAdapter {
    return this.providers[provider];
  }

  all(): Record<AiProviderId, AiProviderAdapter> {
    return this.providers;
  }
}
