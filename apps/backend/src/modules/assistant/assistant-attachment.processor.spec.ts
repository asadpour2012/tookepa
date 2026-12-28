import { describe, expect, it, vi } from 'vitest';
import { AssistantAttachmentProcessor } from './assistant-attachment.processor.js';

describe('AssistantAttachmentProcessor', () => {
  it('extracts bounded plain text from decrypted buffers locally', async () => {
    const buffer = Buffer.from('Project planning notes', 'utf8');
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);

    await expect(processor.process(
      [{ id: 'text-1', name: 'notes.txt', mimeType: 'text/plain', kind: 'file', size: buffer.length } as never],
      [buffer],
    )).resolves.toEqual({
      text: ['[File: notes.txt]\nProject planning notes'],
      images: [],
      unsupported: false,
    });
  });

  it('passes decrypted image bytes as base64 for loopback vision inference', async () => {
    const bytes = Buffer.from([1, 2, 3, 4]);
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);

    await expect(processor.process(
      [{ id: 'image-1', name: 'image.png', mimeType: 'image/png', kind: 'image', size: bytes.length } as never],
      [bytes],
    )).resolves.toEqual({
      text: [],
      images: [bytes.toString('base64')],
      unsupported: false,
    });
  });

  it('uses only the configured local transcriber for audio buffers', async () => {
    const bytes = Buffer.from([5, 6, 7]);
    const transcribe = vi.fn().mockResolvedValue('A locally transcribed message.');
    const processor = new AssistantAttachmentProcessor({ transcribe } as never);

    await expect(processor.process(
      [{ id: 'audio-1', name: 'voice.webm', mimeType: 'audio/webm', kind: 'audio', size: bytes.length } as never],
      [bytes],
    )).resolves.toEqual({
      text: ['[Audio transcript: voice.webm]\nA locally transcribed message.'],
      images: [],
      unsupported: false,
    });
    expect(transcribe).toHaveBeenCalledWith(bytes, 'voice.webm', 'audio/webm');
  });

  it('fails closed when local audio transcription is unavailable', async () => {
    const bytes = Buffer.from([5, 6, 7]);
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn().mockResolvedValue(null) } as never);

    await expect(processor.process(
      [{ id: 'audio-1', name: 'voice.webm', mimeType: 'audio/webm', kind: 'audio', size: bytes.length } as never],
      [bytes],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
  });

  it('rejects PDF and Office files rather than sending them to an external provider', async () => {
    const bytes = Buffer.from('%PDF-1.7');
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);

    await expect(processor.process(
      [{ id: 'pdf-1', name: 'report.pdf', mimeType: 'application/pdf', kind: 'file', size: bytes.length } as never],
      [bytes],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
  });

  it('rejects buffer-count and attachment-size mismatches', async () => {
    const processor = new AssistantAttachmentProcessor({ transcribe: vi.fn() } as never);
    await expect(processor.process(
      [{ id: 'text-1', name: 'notes.txt', mimeType: 'text/plain', kind: 'file', size: 5 } as never],
      [],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
    await expect(processor.process(
      [{ id: 'text-1', name: 'notes.txt', mimeType: 'text/plain', kind: 'file', size: 5 } as never],
      [Buffer.from('longer')],
    )).resolves.toEqual({ text: [], images: [], unsupported: true });
  });
});
