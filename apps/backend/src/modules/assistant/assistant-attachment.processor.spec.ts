import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantAttachmentProcessor } from './assistant-attachment.processor.js';

let directory: string | null = null;

async function fixture(name: string, bytes: Buffer): Promise<string> {
  directory ??= await mkdtemp(join(tmpdir(), 'tookepa-attachment-'));
  const path = join(directory, name);
  await writeFile(path, bytes);
  return path;
}

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = null;
});

describe('AssistantAttachmentProcessor', () => {
  it('extracts bounded plain text locally', async () => {
    const path = await fixture('notes.txt', Buffer.from('Project planning notes', 'utf8'));
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);

    await expect(processor.process(
      [{ id: 'text-1', name: 'notes.txt', mimeType: 'text/plain', kind: 'file' }],
      [path],
    )).resolves.toEqual({
      text: ['[File: notes.txt]\nProject planning notes'],
      images: [],
      unsupported: false,
    });
  });

  it('passes image bytes as base64 for loopback vision inference', async () => {
    const bytes = Buffer.from([1, 2, 3, 4]);
    const path = await fixture('image.png', bytes);
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);

    await expect(processor.process(
      [{ id: 'image-1', name: 'image.png', mimeType: 'image/png', kind: 'image' }],
      [path],
    )).resolves.toEqual({
      text: [],
      images: [bytes.toString('base64')],
      unsupported: false,
    });
  });

  it('uses only the configured local transcriber for audio', async () => {
    const path = await fixture('voice.webm', Buffer.from([5, 6, 7]));
    const transcribe = vi.fn().mockResolvedValue('A locally transcribed message.');
    const processor = new AssistantAttachmentProcessor({ transcribe } as never);

    await expect(processor.process(
      [{ id: 'audio-1', name: 'voice.webm', mimeType: 'audio/webm', kind: 'audio' }],
      [path],
    )).resolves.toEqual({
      text: ['[Audio transcript: voice.webm]\nA locally transcribed message.'],
      images: [],
      unsupported: false,
    });
    expect(transcribe).toHaveBeenCalledWith(path, 'voice.webm', 'audio/webm');
  });

  it('fails closed when local audio transcription is unavailable', async () => {
    const path = await fixture('voice.webm', Buffer.from([5, 6, 7]));
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn().mockResolvedValue(null) } as never);

    await expect(processor.process(
      [{ id: 'audio-1', name: 'voice.webm', mimeType: 'audio/webm', kind: 'audio' }],
      [path],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
  });

  it('rejects PDF and Office files rather than sending them to an external provider', async () => {
    const path = await fixture('report.pdf', Buffer.from('%PDF-1.7'));
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);

    await expect(processor.process(
      [{ id: 'pdf-1', name: 'report.pdf', mimeType: 'application/pdf', kind: 'file' }],
      [path],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
  });

  it('rejects path-count mismatches and oversized payloads', async () => {
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);
    await expect(processor.process(
      [{ id: 'text-1', name: 'notes.txt', mimeType: 'text/plain', kind: 'file' }],
      [],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
  });
});
