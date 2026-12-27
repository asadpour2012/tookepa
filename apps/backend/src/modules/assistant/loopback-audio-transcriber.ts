import { Injectable } from '@nestjs/common';
import { readFile } from 'node:fs/promises';

function isLoopbackUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/gu, '');
    if (
      !['127.0.0.1', '::1', 'localhost'].includes(host) ||
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) return null;
    return url;
  } catch {
    return null;
  }
}

/** Optional OpenAI-compatible Whisper endpoint restricted to loopback. */
@Injectable()
export class LoopbackAudioTranscriber {
  isEnabled(): boolean {
    return process.env.ASSISTANT_LOCAL_ASR_ENABLED === 'true';
  }

  async transcribe(
    path: string,
    fileName: string,
    mimeType: string,
  ): Promise<string | null> {
    if (!this.isEnabled()) return null;
    const model = process.env.ASSISTANT_LOCAL_ASR_MODEL?.trim() || 'whisper-1';
    const base = isLoopbackUrl(
      process.env.ASSISTANT_LOCAL_ASR_BASE_URL?.trim() || 'http://127.0.0.1:9000',
    );
    if (!base) return null;

    let buffer: Buffer;
    try {
      buffer = await readFile(path);
    } catch {
      return null;
    }
    if (buffer.length === 0 || buffer.length > 12 * 1024 * 1024) return null;

    const form = new FormData();
    form.append('model', model);
    form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), fileName);
    const timeoutMs = 60_000;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const endpoint = new URL('/v1/audio/transcriptions', base.origin);
      const response = await fetch(endpoint, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const payload = await response.json() as { text?: unknown };
      if (typeof payload.text !== 'string' || !payload.text.trim() || payload.text.length > 12000) {
        return null;
      }
      return payload.text.trim();
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
