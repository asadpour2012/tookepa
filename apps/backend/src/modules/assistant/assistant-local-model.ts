import { Injectable } from '@nestjs/common';
import type { AssistantLocale } from './assistant-routing.service.js';

export interface AssistantLocalModelRequest {
  locale: AssistantLocale;
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string; images?: string[] }>;
}

export interface AssistantLocalModelResult {
  text: string;
  model: string;
}

/**
 * Optional Ollama-compatible local inference. Requests are restricted to loopback;
 * this adapter never falls back to a remote URL or external provider.
 */
@Injectable()
export class LoopbackAssistantLocalModel {
  isEnabled(): boolean {
    return process.env.ASSISTANT_LOCAL_MODEL_ENABLED === 'true';
  }

  async generate(request: AssistantLocalModelRequest): Promise<AssistantLocalModelResult | null> {
    if (!this.isEnabled()) return null;

    const model = process.env.ASSISTANT_LOCAL_MODEL?.trim();
    const baseUrl = process.env.ASSISTANT_LOCAL_MODEL_BASE_URL?.trim() || 'http://127.0.0.1:11434';
    if (!model) return null;

    let endpoint: URL;
    try {
      const base = new URL(baseUrl);
      const host = base.hostname.toLowerCase().replace(/^\[|\]$/gu, '');
      const loopback = host === '127.0.0.1' || host === '::1' || host === 'localhost';
      if (
        !loopback ||
        !['http:', 'https:'].includes(base.protocol) ||
        base.username ||
        base.password ||
        base.search ||
        base.hash
      ) return null;
      endpoint = new URL('/api/chat', base.origin);
    } catch {
      return null;
    }

    const configuredTimeout = Number(process.env.ASSISTANT_LOCAL_MODEL_TIMEOUT_MS ?? 20000);
    const timeoutMs = Number.isFinite(configuredTimeout)
      ? Math.min(60000, Math.max(1000, configuredTimeout))
      : 20000;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          options: { temperature: 0.4, num_predict: 1200 },
          messages: [
            { role: 'system', content: request.systemPrompt },
            ...request.messages,
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const payload = await response.json() as { message?: { content?: string } };
      const text = payload.message?.content;
      if (typeof text !== 'string' || !text.trim() || text.length > 12000) return null;
      return { text: text.trim(), model };
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
