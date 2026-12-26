import { describe, expect, it } from 'vitest';
import { AiProviderRateLimiter } from './ai-provider-rate-limiter.js';

describe('AiProviderRateLimiter', () => {
  it('limits concurrent requests and releases capacity exactly once', () => {
    const limiter = new AiProviderRateLimiter(1, 10);
    const release = limiter.acquire('avalai', 1000);
    expect(release).toBeTypeOf('function');
    expect(limiter.acquire('avalai', 1001)).toBeNull();
    release?.();
    release?.();
    expect(limiter.acquire('avalai', 1002)).toBeTypeOf('function');
  });

  it('limits requests per minute independently per provider', () => {
    const limiter = new AiProviderRateLimiter(5, 1);
    const releasePrimary = limiter.acquire('avalai', 1000);
    expect(limiter.acquire('avalai', 1001)).toBeNull();
    expect(limiter.acquire('gapgpt', 1001)).toBeTypeOf('function');
    releasePrimary?.();
    expect(limiter.acquire('avalai', 61_001)).toBeTypeOf('function');
  });
});
