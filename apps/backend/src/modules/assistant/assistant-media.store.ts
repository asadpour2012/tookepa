import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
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
interface StoredMetadata extends StoredAssistantAttachment {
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
  constructor(private readonly encryption: ConversationEncryptionService) {
    this.directory = process.env.ASSISTANT_UPLOAD_DIR || join(process.cwd(), 'var', 'assistant-uploads');
  }

  async save(file: AssistantUploadFile, ownerId: string, conversationId: string): Promise<UploadedAssistantAttachment> {
    if (!file?.buffer || !file.size || file.size !== file.buffer.length) throw new BadRequestException('ASSISTANT_FILE_REQUIRED');
    if (!ownerId?.trim()) throw new BadRequestException('ASSISTANT_ATTACHMENT_OWNER_REQUIRED');
    if (!conversationId?.trim() || conversationId.length > 128) throw new BadRequestException('ASSISTANT_ATTACHMENT_CONVERSATION_REQUIRED');
    if (file.size > MAX_FILE_SIZE) throw new BadRequestException('ASSISTANT_FILE_TOO_LARGE');
    const extension = MIME_EXTENSIONS[file.mimetype];
    if (!extension) throw new BadRequestException('ASSISTANT_FILE_TYPE_NOT_ALLOWED');

    const id = randomUUID();
    const accessToken = randomBytes(32).toString('base64url');
    const accessTokenHash = createHash('sha256').update(accessToken).digest('hex');
    const rawName = basename(file.originalname || 'attachment');
    const name = rawName.replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 120) || `attachment${extension}`;
    const kind: AssistantAttachmentKind = file.mimetype.startsWith('audio/') ? 'audio' : file.mimetype.startsWith('image/') ? 'image' : 'file';
    const encrypted = this.encryption.encrypt(file.buffer.toString('base64'), this.aad(ownerId, conversationId, id));
    const metadata: StoredMetadata = {
      id, name, mimeType: file.mimetype, size: file.size, kind,
      url: `/assistant/attachments/${id}`, extension, ownerId, conversationId, accessTokenHash,
      encryptionKeyVersion: encrypted.keyVersion,
      expiresAt: Date.now() + DEFAULT_ATTACHMENT_TTL_MS,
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
    return { ...this.toPublicAttachment(metadata), accessToken };
  }

  async get(
    id: string,
    accessToken: string,
    ownerId: string | undefined,
    conversationId: string,
  ): Promise<{ attachment: StoredAssistantAttachment; buffer: Buffer }> {
    try {
      const metadata = await this.readMetadata(id, accessToken, ownerId, conversationId);
      const ciphertext = await readFile(join(this.directory, `${id}.enc`), 'utf8');
      const encoded = this.encryption.decrypt(
        ciphertext,
        this.aad(metadata.ownerId, metadata.conversationId, metadata.id),
        metadata.encryptionKeyVersion,
      );
      const buffer = Buffer.from(encoded, 'base64');
      if (buffer.length !== metadata.size || buffer.toString('base64') !== encoded) {
        throw new Error('INVALID_ATTACHMENT_CONTENT');
      }
      return { attachment: this.toPublicAttachment(metadata), buffer };
    } catch {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
  }

  async revoke(
    id: string,
    accessToken: string,
    ownerId: string | undefined,
    conversationId: string,
  ): Promise<void> {
    await this.readMetadata(id, accessToken, ownerId, conversationId);
    await Promise.all([
      rm(join(this.directory, `${id}.enc`), { force: true }),
      rm(join(this.directory, `${id}.json`), { force: true }),
    ]);
  }

  private async readMetadata(
    id: string,
    accessToken: string,
    ownerId: string | undefined,
    conversationId: string,
  ): Promise<StoredMetadata> {
    if (!/^[0-9a-f-]{36}$/i.test(id) || !TOKEN_PATTERN.test(accessToken || '')) {
      throw new NotFoundException('ASSISTANT_ATTACHMENT_NOT_FOUND');
    }
    const raw = await readFile(join(this.directory, `${id}.json`), 'utf8');
    const metadata = JSON.parse(raw) as StoredMetadata;
    if (
      metadata.id !== id || !metadata.ownerId || !metadata.conversationId ||
      metadata.conversationId !== conversationId ||
      (ownerId !== undefined && metadata.ownerId !== ownerId) ||
      !Number.isSafeInteger(metadata.expiresAt) || metadata.expiresAt <= Date.now() ||
      !/^[a-f0-9]{64}$/.test(metadata.accessTokenHash) ||
      !Object.values(MIME_EXTENSIONS).includes(metadata.extension) ||
      typeof metadata.encryptionKeyVersion !== 'string' || !metadata.encryptionKeyVersion
    ) throw new Error('INVALID_METADATA');
    const suppliedHash = createHash('sha256').update(accessToken).digest();
    const storedHash = Buffer.from(metadata.accessTokenHash, 'hex');
    if (!timingSafeEqual(suppliedHash, storedHash)) throw new Error('INVALID_ATTACHMENT_CAPABILITY');
    return metadata;
  }

  private aad(ownerId: string, conversationId: string, id: string): string {
    return `assistant-attachment:${ownerId}:${conversationId}:${id}:content`;
  }

  private toPublicAttachment(metadata: StoredMetadata): StoredAssistantAttachment {
    const {
      extension: _extension,
      ownerId: _ownerId,
      conversationId: _conversationId,
      accessTokenHash: _accessTokenHash,
      encryptionKeyVersion: _encryptionKeyVersion,
      expiresAt: _expiresAt,
      ...attachment
    } = metadata;
    return attachment;
  }
}
