import { describe, expect, it } from 'vitest';
import { classifyProviderHttpError } from './llm-provider.error.js';

describe('classifyProviderHttpError', () => {
  it('allows failover for temporary rate limiting', () => {
    const error = classifyProviderHttpError('avalai', 429, 'rate_limit_exceeded');
    expect(error.kind).toBe('rate_limit');
    expect(error.failoverEligible).toBe(true);
  });

  it('does not allow failover for exhausted quota even when status is 429', () => {
    const error = classifyProviderHttpError('avalai', 429, 'insufficient_quota');
    expect(error.kind).toBe('quota_exhausted');
    expect(error.failoverEligible).toBe(false);
  });

  it('does not allow failover for authentication failures', () => {
    const error = classifyProviderHttpError('gapgpt', 401, 'invalid_api_key');
    expect(error.kind).toBe('authentication');
    expect(error.failoverEligible).toBe(false);
  });

  it('allows failover for temporary upstream failures', () => {
    const error = classifyProviderHttpError('gapgpt', 503);
    expect(error.kind).toBe('unavailable');
    expect(error.failoverEligible).toBe(true);
  });
});
