import { Injectable } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import type { ConversationAttachment } from '../conversation/conversation.types.js';
import { LoopbackAudioTranscriber } from './loopback-audio-transcriber.js';

export interface ProcessedAssistantAttachments {
  text: string[];
  images: string[];
  unsupported: boolean;
}

const MAX_TEXT_CHARS = 20_000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

@Injectable()
export class AssistantAttachmentProcessor {
  constructor(private readonly audio: LoopbackAudioTranscriber) {}

  async process(
    attachments: ConversationAttachment[],
    paths: string[],
  ): Promise<ProcessedAssistantAttachments> {
    if (attachments.length === 0) return { text: [], images: [], unsupported: false };
    if (attachments.length !== paths.length || attachments.length > 5) {
      return { text: [], images: [], unsupported: true };
    }

    const text: string[] = [];
    const images: string[] = [];
    for (let index = 0; index < attachments.length; index += 1) {
      const attachment = attachments[index];
      const path = paths[index];
      if (!attachment || typeof path !== 'string' || !path) {
        return { text: [], images: [], unsupported: true };
      }

      let buffer: Buffer;
      try {
        buffer = await readFile(path);
      } catch {
        return { text: [], images: [], unsupported: true };
      }
      if (!buffer.length || buffer.length > 12 * 1024 * 1024) {
        return { text: [], images: [], unsupported: true };
      }

      if (attachment.mimeType === 'text/plain' || attachment.mimeType === 'text/csv') {
        const extracted = buffer.toString('utf8').replace(/\u0000/gu, '').slice(0, MAX_TEXT_CHARS);
        if (!extracted.trim()) return { text: [], images: [], unsupported: true };
        text.push(\`[File: \${attachment.name ?? 'text'}]\\n\${extracted}\`);
        continue;
      }

      if (
        attachment.mimeType === 'image/jpeg' ||
        attachment.mimeType === 'image/png' ||
        attachment.mimeType === 'image/webp'
      ) {
        if (buffer.length > MAX_IMAGE_BYTES) {
          return { text: [], images: [], unsupported: true };
        }
        images.push(buffer.toString('base64'));
        continue;
      }

      if (attachment.kind === 'audio' || attachment.mimeType?.startsWith('audio/')) {
        const transcript = await this.audio.transcribe(
          path,
          attachment.name ?? 'audio-message',
          attachment.mimeType ?? 'audio/webm',
        );
        if (!transcript) return { text: [], images: [], unsupported: true };
        text.push(\`[Audio transcript: \${attachment.name ?? 'audio'}]\\n\${transcript}\`);
        continue;
      }

      // PDF and Office extraction are intentionally not guessed or sent remotely.
      return { text: [], images: [], unsupported: true };
    }

    return { text, images, unsupported: false };
  }
}
