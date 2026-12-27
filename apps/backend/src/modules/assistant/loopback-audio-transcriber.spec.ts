import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoopbackAudioTranscriber } from './loopback-audio-transcriber.js';

const originalEnabled = process.env.ASSISTANT_LOCAL_ASR_ENABLED;
const originalBase = process.env.ASSISTANT_LOCAL_ASR_BASE_URL;
const originalModel = process.env.ASSISTANT_LOCAL_ASR_MODEL;
let directory: string | null = null;

async function audioFixture(): Promise<string> {
  directory ??= await mkdtemp(join(tmpdir(), 'tookepa-asr-'));
  const path = join(directory, 'voice.webm');
  await writeFile(path, Buffer.from([1, 2, 3, 4]));
  return path;
}

afterEach(async () => {
  vi.unstubAllGlobals();
  if (originalEnabled === undefined) delete process.env.ASSISTANT_LOCAL_ASR_ENABLED;
  else process.env.ASSISTANT_LOCAL_ASR_ENABLED = originalEnabled;
  if (originalBase === undefined) delete process.env.ASSISTANT_LOCAL_ASR_BASE_URL;
  else process.env.ASSISTANT_LOCAL_ASR_BASE_URL = originalBase;
  if (originalModel === undefined) delete process.env.ASSISTANT_LOCAL_ASR_MODEL;
  else process.env.ASSISTANT_LOCAL_ASR_MODEL = originalModel;
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = null;
});

describe('LoopbackAudioTranscriber', () => {
  it('does not make a request while local ASR is disabled', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_ASR_ENABLED', 'false');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const transcriber = new LoopbackAudioTranscriber();

    await expect(transcriber.transcribe(await audioFixture(), 'voice.webm', 'audio/webm'))
      .resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects non-loopback ASR endpoints', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_ASR_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_ASR_BASE_URL', 'https://asr.example.com');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const transcriber = new LoopbackAudioTranscriber();

    await expect(transcriber.transcribe(await audioFixture(), 'voice.webm', 'audio/webm'))
      .resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts audio to the loopback OpenAI-compatible transcription endpoint', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_ASR_ENABLED', 'true');
    vi.stubEnv('ASSISTANT_LOCAL_ASR_BASE_URL', 'http://127.0.0.1:9000');
    vi.stubEnv('ASSISTANT_LOCAL_ASR_MODEL', 'whisper-local');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ text: 'Transcribed locally.' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const transcriber = new LoopbackAudioTranscriber();

    await expect(transcriber.transcribe(await audioFixture(), 'voice.webm', 'audio/webm'))
      .resolves.toBe('Transcribed locally.');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://127.0.0.1:9000/v1/audio/transcriptions');
    expect(fetchMock.mock.calls[0][1].body).toBeInstanceOf(FormData);
  });

  it('rejects oversized audio before making a request', async () => {
    vi.stubEnv('ASSISTANT_LOCAL_ASR_ENABLED', 'true');
    const path = await audioFixture();
    await writeFile(path, Buffer.alloc(12 * 1024 * 1024 + 1));
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const transcriber = new LoopbackAudioTranscriber();

    await expect(transcriber.transcribe(path, 'voice.webm', 'audio/webm')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
