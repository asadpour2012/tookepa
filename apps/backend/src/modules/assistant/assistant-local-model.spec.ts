import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoopbackAssistantLocalModel } from './assistant-local-model.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('LoopbackAssistantLocalModel', () => {
  it('is disabled by default and makes no request', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_MODEL_ENABLED', 'false');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const model = new LoopbackAssistantLocalModel();

    expect(model.isEnabled()).toBe(false);
    await expect(model.generate({
      locale: 'fa',
      systemPrompt: 'system',
      messages: [{ role: 'user', content: 'hello' }],
    })).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects non-loopback endpoints before making a request', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_MODEL_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_MODEL', 'synthetic-model');
    vi.stubEnv('ASSISTANT_LOCAL_MODEL_BASE_URL', 'https://provider.example');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const model = new LoopbackAssistantLocalModel();

    await expect(model.generate({
      locale: 'fa',
      systemPrompt: 'system',
      messages: [{ role: 'user', content: 'hello' }],
    })).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses only loopback Ollama-compatible endpoint and returns model output', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_MODEL_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_MODEL', 'synthetic-model');
    vi.stubEnv('ASSISTANT_LOCAL_MODEL_BASE_URL', 'http://127.0.0.1:11434');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: 'پاسخ مدل محلی' } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const model = new LoopbackAssistantLocalModel();

    await expect(model.generate({
      locale: 'fa',
      systemPrompt: 'system',
      messages: [{ role: 'user', content: 'hello' }],
    })).resolves.toEqual({ text: 'پاسخ مدل محلی', model: 'synthetic-model' });
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('/api/chat', 'http://127.0.0.1:11434'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('does not accept an empty or oversized model response', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_MODEL_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_MODEL', 'synthetic-model');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: ' '.repeat(12001) } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const model = new LoopbackAssistantLocalModel();

    await expect(model.generate({
      locale: 'fa',
      systemPrompt: 'system',
      messages: [{ role: 'user', content: 'hello' }],
    })).resolves.toBeNull();
  });
});
