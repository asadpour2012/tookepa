import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoopbackIdentityLocalModel } from './identity-local-model.js';

describe('LoopbackIdentityLocalModel privacy boundary', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('is disabled unless explicitly enabled', async () => {
    vi.stubEnv('IDENTITY_LOCAL_MODEL_ENABLED', 'false');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const model = new LoopbackIdentityLocalModel();
    await expect(model.suggest({
      locale: 'fa',
      expectedField: 'firstName',
      missingFields: ['firstName'],
      answer: 'اشکان',
      turns: [],
    })).resolves.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refuses any non-loopback inference endpoint before making a request', async () => {
    vi.stubEnv('IDENTITY_LOCAL_MODEL_ENABLED', 'true');
    vi.stubEnv('IDENTITY_LOCAL_MODEL', 'test-model');
    vi.stubEnv('IDENTITY_LOCAL_MODEL_BASE_URL', 'https://example.com');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const model = new LoopbackIdentityLocalModel();
    await expect(model.suggest({
      locale: 'fa',
      expectedField: 'firstName',
      missingFields: ['firstName'],
      answer: 'اشکان',
      turns: [],
    })).resolves.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
