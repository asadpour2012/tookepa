import { describe, expect, it } from 'vitest';
import { classifyAiProviderHttpError } from './ai-gateway.errors.js';

describe('classifyAiProviderHttpError', () => {
  it('marks temporary rate limits as failover eligible', () => {
    const error = classifyAiProviderHttpError('avalai', 429, 'rate_limit_exceeded');
    expect(error.kind).toBe('rate_limit');
    expect(error.failoverEligible).toBe(true);
  });

  it('does not treat exhausted quota as a temporary rate limit', () => {
    const error = classifyAiProviderHttpError('avalai', 429, 'insufficient_quota');
    expect(error.kind).toBe('quota_exhausted');
    expect(error.failoverEligible).toBe(false);
  });

  it('classifies payment-required responses as exhausted quota', () => {
    const error = classifyAiProviderHttpError('gapgpt', 402);
    expect(error.kind).toBe('quota_exhausted');
    expect(error.failoverEligible).toBe(false);
  });

  it('does not fail over on authentication errors', () => {
    const error = classifyAiProviderHttpError('gapgpt', 401, 'invalid_api_key');
    expect(error.kind).toBe('authentication');
    expect(error.failoverEligible).toBe(false);
  });

  it('allows failover for temporary upstream failures', () => {
    const error = classifyAiProviderHttpError('gapgpt', 503);
    expect(error.kind).toBe('unavailable');
    expect(error.failoverEligible).toBe(true);
  });

  it('classifies request timeout as failover eligible', () => {
    const error = classifyAiProviderHttpError('avalai', 408);
    expect(error.kind).toBe('timeout');
    expect(error.failoverEligible).toBe(true);
  });
});
