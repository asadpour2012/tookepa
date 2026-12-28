import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export interface SynthesizedAssistantAudio {
  buffer: Buffer;
  mimeType: string;
}

const SUPPORTED_LOCALES = ['fa', 'en', 'ar', 'zh'] as const;
const MAX_TEXT_CHARS = 5_000;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'application/octet-stream',
]);

function isLoopback(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/gu, '');
  return host === 'localhost' || host === '::1' || /^127(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/u.test(host);
}

@Injectable()
export class LoopbackAudioSynthesizer {
  isEnabled(): boolean {
    return process.env.ASSISTANT_LOCAL_TTS_ENABLED === 'true';
  }

  async synthesize(text: string, locale: string): Promise<SynthesizedAssistantAudio | null> {
    if (!this.isEnabled()) return null;
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT_CHARS) {
      throw new Error('ASSISTANT_TTS_INVALID_TEXT');
    }
    if (!SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])) {
      throw new Error('ASSISTANT_TTS_LOCALE_NOT_SUPPORTED');
    }

    const baseUrl = process.env.ASSISTANT_LOCAL_TTS_BASE_URL || 'http://127.0.0.1:5002';
    let endpoint: URL;
    try {
      const base = new URL(baseUrl);
      if (!['http:', 'https:'].includes(base.protocol) || !isLoopback(base.hostname)) {
        throw new Error('ASSISTANT_TTS_LOOPBACK_ONLY');
      }
      if (base.username || base.password || base.search || base.hash) {
        throw new Error('ASSISTANT_TTS_BASE_URL_INVALID');
      }
      endpoint = new URL('/v1/audio/speech', base.origin);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('ASSISTANT_TTS_')) throw error;
      throw new Error('ASSISTANT_TTS_BASE_URL_INVALID');
    }

    const timeoutMs = this.readBoundedInteger(
      process.env.ASSISTANT_LOCAL_TTS_TIMEOUT_MS,
      60_000,
      1_000,
      120_000,
    );
    const model = process.env.ASSISTANT_LOCAL_TTS_MODEL?.trim() || 'tts-1';
    const voice = process.env.ASSISTANT_LOCAL_TTS_VOICE?.trim() || 'alloy';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          model,
          input: text,
          voice,
          response_format: 'mp3',
        }),
      });

      if (!response.ok) {
        throw new ServiceUnavailableException('ASSISTANT_TTS_PROVIDER_UNAVAILABLE');
      }
      const mimeType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_AUDIO_TYPES.has(mimeType)) {
        throw new ServiceUnavailableException('ASSISTANT_TTS_INVALID_CONTENT_TYPE');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new ServiceUnavailableException('ASSISTANT_TTS_INVALID_AUDIO_SIZE');
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          totalBytes += value.byteLength;
          if (totalBytes > MAX_AUDIO_BYTES) {
            await reader.cancel();
            throw new ServiceUnavailableException('ASSISTANT_TTS_INVALID_AUDIO_SIZE');
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      if (totalBytes === 0) throw new ServiceUnavailableException('ASSISTANT_TTS_INVALID_AUDIO_SIZE');
      const bytes = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), totalBytes);
      return {
        buffer: bytes,
        mimeType: mimeType === 'audio/mp3' || mimeType === 'application/octet-stream' ? 'audio/mpeg' : mimeType,
      };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('ASSISTANT_TTS_PROVIDER_UNAVAILABLE');
    } finally {
      clearTimeout(timeout);
    }
  }

  private readBoundedInteger(value: string | undefined, fallback: number, min: number, max: number): number {
    if (!value) return fallback;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
  }
}
