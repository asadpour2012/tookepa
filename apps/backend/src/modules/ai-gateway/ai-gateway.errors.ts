import type { AiProviderId } from './ai-gateway.contracts.js';

export type AiProviderErrorKind =
  | 'network'
  | 'timeout'
  | 'rate_limit'
  | 'unavailable'
  | 'quota_exhausted'
  | 'authentication'
  | 'invalid_request'
  | 'invalid_response'
  | 'unknown';

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly provider: AiProviderId,
    readonly kind: AiProviderErrorKind,
    readonly status?: number,
    readonly providerCode?: string,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }

  get failoverEligible(): boolean {
    return ['network', 'timeout', 'rate_limit', 'unavailable'].includes(this.kind);
  }
}

export class AiGatewayPolicyError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = 'AiGatewayPolicyError';
  }
}

export function classifyAiProviderHttpError(
  provider: AiProviderId,
  status: number,
  providerCode?: string,
): AiProviderError {
  const code = providerCode?.toLowerCase() ?? '';
  if (
    status === 402 ||
    code.includes('quota') ||
    code.includes('billing') ||
    code.includes('insufficient_funds') ||
    code.includes('payment_required')
  ) {
    return new AiProviderError('Provider quota or billing limit reached', provider, 'quota_exhausted', status, providerCode);
  }
  if (status === 401 || status === 403) {
    return new AiProviderError('Provider authentication or permission failed', provider, 'authentication', status, providerCode);
  }
  if (status === 408) {
    return new AiProviderError('Provider request timed out', provider, 'timeout', status, providerCode);
  }
  if (status === 429) {
    return new AiProviderError('Provider rate limit reached', provider, 'rate_limit', status, providerCode);
  }
  if (status >= 500 && status <= 599) {
    return new AiProviderError('Provider is temporarily unavailable', provider, 'unavailable', status, providerCode);
  }
  return new AiProviderError('Provider rejected the request', provider, 'invalid_request', status, providerCode);
}
