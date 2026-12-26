export type LlmProviderErrorKind =
  | 'network'
  | 'timeout'
  | 'rate_limit'
  | 'unavailable'
  | 'quota_exhausted'
  | 'authentication'
  | 'invalid_request'
  | 'invalid_response'
  | 'unknown';

export class LlmProviderError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly kind: LlmProviderErrorKind,
    readonly status?: number,
    readonly providerCode?: string,
  ) {
    super(message);
    this.name = 'LlmProviderError';
  }

  get failoverEligible(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      this.kind === 'rate_limit' ||
      this.kind === 'unavailable'
    );
  }
}

export function classifyProviderHttpError(
  provider: string,
  status: number,
  providerCode?: string,
): LlmProviderError {
  const code = providerCode?.toLowerCase() ?? '';

  if (
    code.includes('quota') ||
    code.includes('billing') ||
    code.includes('insufficient_funds') ||
    code.includes('payment_required')
  ) {
    return new LlmProviderError(
      `${provider} quota or billing limit reached`,
      provider,
      'quota_exhausted',
      status,
      providerCode,
    );
  }

  if (status === 401 || status === 403) {
    return new LlmProviderError(
      `${provider} authentication or permission failed`,
      provider,
      'authentication',
      status,
      providerCode,
    );
  }

  if (status === 408) {
    return new LlmProviderError(
      `${provider} request timed out`,
      provider,
      'timeout',
      status,
      providerCode,
    );
  }

  if (status === 429) {
    return new LlmProviderError(
      `${provider} rate limit reached`,
      provider,
      'rate_limit',
      status,
      providerCode,
    );
  }

  if (status >= 500 && status <= 599) {
    return new LlmProviderError(
      `${provider} is temporarily unavailable`,
      provider,
      'unavailable',
      status,
      providerCode,
    );
  }

  return new LlmProviderError(
    `${provider} rejected the request`,
    provider,
    'invalid_request',
    status,
    providerCode,
  );
}

export function isFailoverEligible(error: unknown): error is LlmProviderError {
  return error instanceof LlmProviderError && error.failoverEligible;
}
