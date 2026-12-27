import { Injectable } from '@nestjs/common';
import type {
  IdentityLocalModelRequest,
  IdentityLocalModelSuggestion,
} from './identity-context.types.js';

export const IDENTITY_LOCAL_MODEL = Symbol('IDENTITY_LOCAL_MODEL');

export interface IdentityLocalModel {
  suggest(request: IdentityLocalModelRequest): Promise<IdentityLocalModelSuggestion | null>;
}

/**
 * Optional Ollama-compatible inference restricted to loopback.
 * Disabled by default. No remote URL, provider key, or external fallback exists.
 */
@Injectable()
export class LoopbackIdentityLocalModel implements IdentityLocalModel {
  async suggest(request: IdentityLocalModelRequest): Promise<IdentityLocalModelSuggestion | null> {
    if (process.env.IDENTITY_LOCAL_MODEL_ENABLED !== 'true') return null;

    const model = process.env.IDENTITY_LOCAL_MODEL?.trim();
    const baseUrl = process.env.IDENTITY_LOCAL_MODEL_BASE_URL?.trim() || 'http://127.0.0.1:11434';
    if (!model) return null;

    let endpoint: URL;
    try {
      const base = new URL(baseUrl);
      const host = base.hostname.toLowerCase().replace(/^\[|\]$/gu, '');
      const loopback = host === '127.0.0.1' || host === '::1';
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

    const system = [
      'You are a privacy-local identity response interpreter for a chat application.',
      'Interpret only the CURRENT user answer in the context of the supplied prior turns and currently missing account fields.',
      'Distinguish the authenticated account owner speaking about themself from a person mentioned by the user.',
      'Never treat a child, relative, friend, client, or other third party name as the account owner.',
      'Do not infer a name from a profile reference, guess, or fabricate missing information.',
      'A correction may replace an earlier conversational claim, but must never overwrite a stored profile field.',
      'Return only JSON with keys: intent, subjectOwner, fields, confidence, evidence, abstain.',
      'subjectOwner must be account_owner only when the current answer clearly refers to the speaker.',
      'Evidence must contain exact short spans copied from the current answer, not from prior turns.',
      'Use high confidence only for clear self-identification; otherwise abstain.',
      'The backend independently validates every field and owns persistence.',
    ].join(' ');

    const controller = new AbortController();
    const configuredTimeout = Number(process.env.IDENTITY_LOCAL_MODEL_TIMEOUT_MS ?? 12000);
    const timeoutMs = Number.isFinite(configuredTimeout)
      ? Math.min(15000, Math.max(1000, configuredTimeout))
      : 12000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          format: 'json',
          options: { temperature: 0, num_predict: 220 },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: JSON.stringify(request) },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const payload = await response.json() as {
        message?: { content?: string };
      };
      if (typeof payload.message?.content !== 'string') return null;
      const parsed = JSON.parse(payload.message.content) as Partial<IdentityLocalModelSuggestion>;
      if (
        !parsed ||
        !['identity_answer', 'greeting', 'thanks', 'acknowledgement', 'unrelated', 'ambiguous'].includes(String(parsed.intent)) ||
        !['account_owner', 'third_party', 'unknown'].includes(String(parsed.subjectOwner)) ||
        !['high', 'medium', 'low'].includes(String(parsed.confidence)) ||
        typeof parsed.abstain !== 'boolean' ||
        !parsed.fields ||
        typeof parsed.fields !== 'object' ||
        Array.isArray(parsed.fields) ||
        !Array.isArray(parsed.evidence) ||
        parsed.evidence.some((item) => typeof item !== 'string')
      ) return null;
      return parsed as IdentityLocalModelSuggestion;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
