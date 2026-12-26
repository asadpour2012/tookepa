import { describe, expect, it, vi } from 'vitest';
import type { AiProviderAdapter } from './ai-gateway.contracts.js';
import { AiProviderRegistry } from './ai-provider.registry.js';

function provider(id: 'avalai' | 'gapgpt'): AiProviderAdapter {
  return {
    id,
    model: 'gpt-6.1-terra',
    configured: true,
    capabilities: {
      approved: false,
      approvedTasks: [],
      capabilities: [],
      locales: [],
    },
    generateText: vi.fn(),
  };
}

describe('AiProviderRegistry', () => {
  it('registers and returns each provider by stable identifier', () => {
    const avalai = provider('avalai');
    const gapgpt = provider('gapgpt');
    const registry = new AiProviderRegistry(avalai, gapgpt);
    expect(registry.get('avalai')).toBe(avalai);
    expect(registry.get('gapgpt')).toBe(gapgpt);
    expect(registry.all()).toEqual({ avalai, gapgpt });
  });
});
