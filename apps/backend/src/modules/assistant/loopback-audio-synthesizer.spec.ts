import { afterEach, describe, expect, it, vi } from 'vitest';
import { ServiceUnavailableException } from '@nestjs/common';
import { LoopbackAudioSynthesizer } from './loopback-audio-synthesizer.js';

describe('LoopbackAudioSynthesizer', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends bounded text only to a loopback OpenAI-compatible speech endpoint', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_TTS_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_TTS_BASE_URL', 'http://127.0.0.1:5002');
    vi.stubEnv('ASSISTANT_LOCAL_TTS_MODEL', 'local-tts');
    vi.stubEnv('ASSISTANT_LOCAL_TTS_VOICE', 'fa-voice');
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      new Uint8Array([1, 2, 3, 4]),
      { status: 200, headers: { 'content-type': 'audio/mpeg' } },
    ));
    vi.stubGlobal('fetch', fetchMock);

    const result = await new LoopbackAudioSynthesizer().synthesize('سلام، حالت چطور است؟', 'fa');

    expect(result?.mimeType).toBe('audio/mpeg');
    expect(result?.buffer).toEqual(Buffer.from([1, 2, 3, 4]));
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('http://127.0.0.1:5002/v1/audio/speech');
    expect(options).toMatchObject({
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    });
    expect(JSON.parse(String(options.body))).toEqual({
      model: 'local-tts',
      input: 'سلام، حالت چطور است؟',
      voice: 'fa-voice',
      response_format: 'mp3',
    });
  });

  it('is disabled by default and does not make a network request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await new LoopbackAudioSynthesizer().synthesize('Hello', 'en');
    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects non-loopback hosts before making a request', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_TTS_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_TTS_BASE_URL', 'https://tts.example.com');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(new LoopbackAudioSynthesizer().synthesize('Hello', 'en'))
      .rejects.toThrow('ASSISTANT_TTS_LOOPBACK_ONLY');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects invalid text and unsupported locales', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_TTS_ENABLED', 'true');
    const service = new LoopbackAudioSynthesizer();
    await expect(service.synthesize('   ', 'en')).rejects.toThrow('ASSISTANT_TTS_INVALID_TEXT');
    await expect(service.synthesize('Hello', 'de')).rejects.toThrow('ASSISTANT_TTS_LOCALE_NOT_SUPPORTED');
  });

  it('rejects non-audio responses and oversized audio streams', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_TTS_ENABLED', 'true');
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response('not audio', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(new Uint8Array(10 * 1024 * 1024 + 1), {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' },
      })));
    const service = new LoopbackAudioSynthesizer();
    await expect(service.synthesize('Hello', 'en')).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(service.synthesize('Hello', 'en')).rejects.toThrow('ASSISTANT_TTS_INVALID_AUDIO_SIZE');
  });
});
