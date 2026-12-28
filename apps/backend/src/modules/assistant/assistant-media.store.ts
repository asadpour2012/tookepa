import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';

export interface AssistantUploadFile { buffer: Buffer; originalname: string; mimetype: string; size: number; }
export type AssistantAttachmentKind = 'image' | 'audio' | 'file';
export interface StoredAssistantAttachment {
  id: string; name: string; mimeType: string; size: number;
  kind: AssistantAttachmentKind; url: string;
}
export interface UploadedAssistantAttachment extends StoredAssistantAttachment {
  /** Bearer capability; returned once and never persisted in plaintext. */
  accessToken: string;
}
interface StoredMetadata {
  id: string;
  mimeType: string;
  size: number;
  kind: AssistantAttachmentKind;
  url: string;
  extension: string;
  ownerId: string;
  conversationId: string;
  accessTokenHash: string;
  encryptionKeyVersion: string;
  expiresAt: number;
}
const MAX_FILE_SIZE = 12 * 1024 * 1024;
const DEFAULT_ATTACHMENT_TTL_MS = 24 * 60 * 60 * 1000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function hasExpectedSignature(buffer: Buffer, mimeType: string): boolean {
  const starts = (...bytes: number[]) => bytes.every((value, index) => buffer[index] === value);
  switch (mimeType) {
    case 'image/jpeg': return starts(0xff, 0xd8, 0xff);
    case 'image/png': return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case 'image/webp': return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    case 'application/pdf': return buffer.toString('ascii', 0, 5) === '%PDF-';
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return starts(0x50, 0x4b, 0x03, 0x04);
    case 'audio/webm': return starts(0x1a, 0x45, 0xdf, 0xa3);
    case 'audio/ogg': return buffer.toString('ascii', 0, 4) === 'OggS';
    case 'audio/mp4': return buffer.length >= 8 && buffer.toString('ascii', 4, 8) === 'ftyp';
    case 'audio/mpeg':
      return buffer.toString('ascii', 0, 3) === 'ID3' ||
        (buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
    case 'audio/wav':
    case 'audio/x-wav':
      return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WAVE';
    case 'text/plain':
    case 'text/csv':
      return !buffer.includes(0);
    default: return false;
  }
}

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
  'application/pdf': '.pdf', 'text/plain': '.txt', 'text/csv': '.csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'audio/webm': '.webm', 'audio/ogg': '.ogg', 'audio/mp4': '.m4a',
  'audio/mpeg': '.mp3', 'audio/wav': '.wav', 'audio/x-wav': '.wav',
};

@Injectable()
export class AssistantMediaStore {
  private readonly directory: string;
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;
  private lastPruneAt = 0;
  constructor(private readonly encryption: ConversationEncryptionService) {
    this.directory = process.env.ASSISTANT_UPLOAD_DIR || join(process.cwd(), 'var', 'assistant-uploads');
  }

  async onModuleInit(): Promise<void> {
    await this.pruneExpired();
    this.cleanupTimer = setInterval(() => {
      void this.pruneExpired().catch(() => undefined);
    }, 15 * 60 * 1000);
    this.cleanupTimer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.cleanupTimer) clearInterval(this.cleanupTimer);
    this.cleanupTimer = null;
  }

  async pruneExpired(): Promise<number> {
    this.lastPruneAt = Date.now();
    let names: string[];
    try {
      names = await readdir(this.directory);
    } catch {
      return 0;
    }
    const now = Date.now();
    const metadataIds = new Set(
      names.filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)),
    );
    let removed = 0;
    for (const id of metadataIds) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) continue;
      const metadataPath = join(this.directory, `${id}.json`);
      try {
        const metadata = JSON.parse(await readFile(metadataPath, 'utf8')) as Partial<StoredMetadata>;
        if (Number.isSafeInteger(metadata.expiresAt) && Number(metadata.expiresAt) <= now) {
          await Promise.all([
            rm(join(this.directory, `${id}.enc`), { force: true }),
            rm(metadataPath, { force: true }),
          ]);
          removed += 1;
        }
      } catch {
        // A corrupt metadata record cannot safely authorize access; delete its
        // ciphertext as well so damaged metadata does not retain user content.
        await Promise.all([
          rm(join(this.directory, `${id}.enc`), { force: true }),
          rm(metadataPath, { force: true }),
        ]);
        removed += 1;
      }
    }
    for (const name of names.filter((entry) => entry.endsWith('.enc'))) {
      const id = name.slice(0, -4);
      if (!metadataIds.has(id)) {
        await rm(join(this.directory, name), { force: true });
        removed += 1;
      }
    }
    return removed;
  }

  private async pruneExpiredIfDue(): Promise<void> {
    if (Date.now() - this.lastPruneAt < 60_000) return;
    await this.pruneExpired();
  }

  async save(file: AssistantUploadFile, ownerId: string, conversationId: string): Promise<UploadedAssistantAttachment> {
    if (!file?.buffer || !file.size || file.size !== file.buffer.length) throw new BadRequestException('ASSISTANT_FILE_REQUIRED');
    if (!ownerId?.trim()) throw new BadRequestException('ASSISTANT_ATTACHMENT_OWNER_REQUIRED');
    if (!conversationId?.trim() || conversationId.length > 128) throw new BadRequestException('ASSISTANT_ATTACHMENT_CONVERSATION_REQUIRED');
    if (file.size > MAX_FILE_SIZE) throw new BadRequestException('ASSISTANT_FILE_TOO_LARGE');
    const extension = MIME_EXTENSIONS[file.mimetype];
    if (!extension) throw new BadRequestException('ASSISTANT_FILE_TYPE_NOT_ALLOWED');
    if (!hasExpectedSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('ASSISTANT_FILE_SIGNATURE_INVALID');
    }

    await this.pruneExpiredIfDue();
    const id = randomUUID();
    const accessToken = randomBytes(32).toString('base64url');
    const accessTokenHash = createHash('sha256').update(accessToken).digest('hex');
    const rawName = basename(file.originalname || 'attachment');
    const name = rawName.replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 120) || `attachment${extension}`;
    const kind: AssistantAttachmentKind = file.mimetype.startsWith('audio/') ? 'audio' : file.mimetype.startsWith('image/') ? 'image' : 'file';
    const metadataBase = {
      id, mimeType: file.mimetype, size: file.size, kind,
      url: `/assistant/attachments/${id}`, extension, ownerId, conversationId, accessTokenHash,
      expiresAt: Date.now() + DEFAULT_ATTACHMENT_TTL_MS,
    };
    const encrypted = this.encryption.encrypt(
      JSON.stringify({ name, content: file.buffer.toString('base64') }),
      this.aad(metadataBase),
    );
    const metadata: StoredMetadata = {
      ...metadataBase,
      encryptionKeyVersion: encrypted.keyVersion,
    };
    const dataPath = join(this.directory, `${id}.enc`);
    const metadataPath = join(this.directory, `${id}.json`);
    await mkdir(this.directory, { recursive: true, mode: 0o700 });
    try {
      await writeFile(dataPath, encrypted.ciphertext, { flag: 'wx', mode: 0o600 });
      await writeFile(metadataPath, JSON.stringify(metadata), { flag: 'wx', mode: 0o600 });
    } catch (error) {
      await Promise.all([rm(dataPath, { force: true }), rm(metadataPath, { force: true })]);
      throw error;
    }
    return { ...this.toPublicAttachment(metadata, name), accessToken };
  }

  async get(
    id: string,
    accessToken: string,
    ownerId: string,
    conversationId: string,
  ): Promise<{ attachment: StoredAssistantAttachment; buffer: Buffer }> {
    try {
      const metadata = await this.readMetadata(id, ownerId, conversationId, accessToken);
      return await this.readContent(metadata);
    } catch {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
  }

  async getOwned(
    id: string,
    ownerId: string,
    conversationId: string,
  ): Promise<{ attachment: StoredAssistantAttachment; buffer: Buffer }> {
    try {
      const metadata = await this.readMetadata(id, ownerId, conversationId);
      return await this.readContent(metadata);
    } catch {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
  }

  async revoke(
    id: string,
    accessToken: string,
    ownerId: string,
    conversationId: string,
  ): Promise<void> {
    try {
      await this.readMetadata(id, ownerId, conversationId, accessToken);
    } catch {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
    await this.removeFiles(id);
  }

  async revokeOwned(id: string, ownerId: string, conversationId: string): Promise<void> {
    try {
      await this.readMetadata(id, ownerId, conversationId);
    } catch {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
    await this.removeFiles(id);
  }

  private async readContent(
    metadata: StoredMetadata,
  ): Promise<{ attachment: StoredAssistantAttachment; buffer: Buffer }> {
    const ciphertext = await readFile(join(this.directory, `${metadata.id}.enc`), 'utf8');
    const plaintext = this.encryption.decrypt(
      ciphertext,
      this.aad(metadata),
      metadata.encryptionKeyVersion,
    );
    const payload = JSON.parse(plaintext) as { name?: unknown; content?: unknown };
    if (
      typeof payload.name !== 'string' ||
      !payload.name ||
      payload.name.length > 120 ||
      basename(payload.name) !== payload.name ||
      typeof payload.content !== 'string'
    ) throw new Error('INVALID_ATTACHMENT_CONTENT');
    const buffer = Buffer.from(payload.content, 'base64');
    if (buffer.length !== metadata.size || buffer.toString('base64') !== payload.content) {
      throw new Error('INVALID_ATTACHMENT_CONTENT');
    }
    return { attachment: this.toPublicAttachment(metadata, payload.name), buffer };
  }

  private async removeFiles(id: string): Promise<void> {
    await Promise.all([
      rm(join(this.directory, `${id}.enc`), { force: true }),
      rm(join(this.directory, `${id}.json`), { force: true }),
    ]);
  }

  private async readMetadata(
    id: string,
    ownerId: string,
    conversationId: string,
    accessToken?: string,
  ): Promise<StoredMetadata> {
    if (
      !/^[0-9a-f-]{36}$/i.test(id) ||
      !ownerId?.trim() ||
      !conversationId?.trim() ||
      (accessToken !== undefined && !TOKEN_PATTERN.test(accessToken))
    ) {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
    const raw = await readFile(join(this.directory, `${id}.json`), 'utf8');
    const metadata = JSON.parse(raw) as StoredMetadata;
    if (
      metadata.id !== id || !metadata.ownerId || !metadata.conversationId ||
      metadata.conversationId !== conversationId ||
      metadata.ownerId !== ownerId ||
      !Number.isSafeInteger(metadata.expiresAt) || metadata.expiresAt <= Date.now() ||
      !/^[a-f0-9]{64}$/.test(metadata.accessTokenHash) ||
      MIME_EXTENSIONS[metadata.mimeType] !== metadata.extension ||
      !Number.isSafeInteger(metadata.size) || metadata.size < 1 || metadata.size > MAX_FILE_SIZE ||
      metadata.url !== `/assistant/attachments/${id}` ||
      metadata.kind !== (metadata.mimeType.startsWith('audio/') ? 'audio' : metadata.mimeType.startsWith('image/') ? 'image' : 'file') ||
      typeof metadata.encryptionKeyVersion !== 'string' || !metadata.encryptionKeyVersion
    ) throw new Error('INVALID_METADATA');
    if (accessToken !== undefined) {
      const suppliedHash = createHash('sha256').update(accessToken).digest();
      const storedHash = Buffer.from(metadata.accessTokenHash, 'hex');
      if (!timingSafeEqual(suppliedHash, storedHash)) throw new Error('INVALID_ATTACHMENT_CAPABILITY');
    }
    return metadata;
  }

  private aad(metadata: Pick<StoredMetadata,
    'ownerId' | 'conversationId' | 'id' | 'mimeType' | 'size' | 'kind' |
    'extension' | 'accessTokenHash' | 'expiresAt' | 'url'
  >): string {
    return `assistant-attachment:${JSON.stringify({
      ownerId: metadata.ownerId,
      conversationId: metadata.conversationId,
      id: metadata.id,
      mimeType: metadata.mimeType,
      size: metadata.size,
      kind: metadata.kind,
      extension: metadata.extension,
      accessTokenHash: metadata.accessTokenHash,
      expiresAt: metadata.expiresAt,
      url: metadata.url,
    })}`;
  }

  private toPublicAttachment(metadata: StoredMetadata, name: string): StoredAssistantAttachment {
    return {
      id: metadata.id,
      name,
      mimeType: metadata.mimeType,
      size: metadata.size,
      kind: metadata.kind,
      url: metadata.url,
    };
  }
}
