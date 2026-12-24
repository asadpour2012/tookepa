import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';

export interface AssistantUploadFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export type AssistantAttachmentKind = 'image' | 'audio' | 'file';

export interface StoredAssistantAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AssistantAttachmentKind;
  url: string;
}

interface StoredMetadata extends StoredAssistantAttachment {
  extension: string;
}

const MAX_FILE_SIZE = 12 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'text/plain': '.txt',
  'text/csv': '.csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    '.xlsx',
  'audio/webm': '.webm',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
};

@Injectable()
export class AssistantMediaStore {
  private readonly directory = join(
    process.cwd(),
    'var',
    'assistant-uploads',
  );

  async save(file: AssistantUploadFile): Promise<StoredAssistantAttachment> {
    if (!file?.buffer || !file.size) {
      throw new BadRequestException('ASSISTANT_FILE_REQUIRED');
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('ASSISTANT_FILE_TOO_LARGE');
    }

    const extension = MIME_EXTENSIONS[file.mimetype];
    if (!extension) {
      throw new BadRequestException('ASSISTANT_FILE_TYPE_NOT_ALLOWED');
    }

    const id = randomUUID();
    const rawName = basename(file.originalname || 'attachment');
    const name = rawName
      .replace(/[^\p{L}\p{N}._ -]/gu, '_')
      .slice(0, 120) || `attachment${extension}`;

    const kind: AssistantAttachmentKind = file.mimetype.startsWith('audio/')
      ? 'audio'
      : file.mimetype.startsWith('image/')
        ? 'image'
        : 'file';

    const metadata: StoredMetadata = {
      id,
      name,
      mimeType: file.mimetype,
      size: file.size,
      kind,
      url: `/assistant/attachments/${id}`,
      extension,
    };

    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, `${id}${extension}`), file.buffer, {
      flag: 'wx',
    });
    await writeFile(
      join(this.directory, `${id}.json`),
      JSON.stringify(metadata),
      { flag: 'wx' },
    );

    return this.toPublicAttachment(metadata);
  }

  async get(id: string): Promise<{
    attachment: StoredAssistantAttachment;
    path: string;
  }> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }

    try {
      const raw = await readFile(join(this.directory, `${id}.json`), 'utf8');
      const metadata = JSON.parse(raw) as StoredMetadata;

      if (
        metadata.id !== id ||
        !Object.values(MIME_EXTENSIONS).includes(metadata.extension)
      ) {
        throw new Error('INVALID_METADATA');
      }

      return {
        attachment: this.toPublicAttachment(metadata),
        path: join(this.directory, `${id}${metadata.extension}`),
      };
    } catch {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
  }

  private toPublicAttachment(
    metadata: StoredMetadata,
  ): StoredAssistantAttachment {
    const { extension: _extension, ...attachment } = metadata;
    return attachment;
  }
}