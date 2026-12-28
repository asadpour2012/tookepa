import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { AssistantMediaStore } from './assistant-media.store.js';

describe('AssistantMediaStore ownership, encryption, and capabilities', () => {
  let directory: string;
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'tookepa-assistant-media-'));
    vi.stubEnv('ASSISTANT_UPLOAD_DIR', directory);
    vi.stubEnv('CONVERSATION_ENCRYPTION_KEYS', JSON.stringify({
      v1: Buffer.alloc(32, 7).toString('base64'),
    }));
    vi.stubEnv('CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION', 'v1');
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true, force: true });
  });
  const file = () => ({
    buffer: Buffer.from('private attachment'),
    originalname: 'notes.txt',
    mimetype: 'text/plain',
    size: Buffer.byteLength('private attachment'),
  });
  const createStore = () => new AssistantMediaStore(new ConversationEncryptionService());

  it('returns a one-time capability and decrypts only for the matching owner and conversation', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'guest:conversation-1', 'conversation-1');
    expect(uploaded.accessToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const fetched = await store.get(uploaded.id, uploaded.accessToken, 'guest:conversation-1', 'conversation-1');
    expect(fetched.attachment).toMatchObject({ id: uploaded.id, name: 'notes.txt', mimeType: 'text/plain' });
    expect(fetched.attachment).not.toHaveProperty('accessToken');
    expect(fetched.buffer).toEqual(file().buffer);
  });

  it('supports authenticated owner-scoped retrieval without a persisted bearer token', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    const fetched = await store.getOwned(uploaded.id, 'account-1', 'conversation-1');
    expect(fetched.buffer).toEqual(file().buffer);
    await expect(store.getOwned(uploaded.id, 'account-2', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
    await expect(store.getOwned(uploaded.id, 'account-1', 'conversation-2'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('allows authenticated owner-scoped revocation without the one-time token', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await expect(store.revokeOwned(uploaded.id, 'account-1', 'conversation-1')).resolves.toBeUndefined();
    await expect(store.getOwned(uploaded.id, 'account-1', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('stores ciphertext rather than plaintext file bytes', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    const encryptedPath = join(directory, `${uploaded.id}.enc`);
    const encrypted = await readFile(encryptedPath, 'utf8');
    const metadata = JSON.parse(await readFile(join(directory, `${uploaded.id}.json`), 'utf8'));
    expect(encrypted).not.toContain('private attachment');
    expect(encrypted).toMatch(/^v1\.v1\./);
    expect(metadata.encryptionKeyVersion).toBe('v1');
    expect(metadata.accessTokenHash).not.toBe(uploaded.accessToken);
    expect(metadata).not.toHaveProperty('name');
    expect(encrypted).not.toContain('notes.txt');
  });

  it('rejects MIME spoofing before storing file bytes', async () => {
    const store = createStore();
    await expect(store.save({
      buffer: Buffer.from([1, 2, 3, 4]),
      originalname: 'spoofed.png',
      mimetype: 'image/png',
      size: 4,
    }, 'account-1', 'conversation-1')).rejects.toThrow('ASSISTANT_FILE_SIGNATURE_INVALID');
  });

  it('authenticates capability and expiry metadata as associated data', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    const metadataPath = join(directory, `${uploaded.id}.json`);
    const metadata = JSON.parse(await readFile(metadataPath, 'utf8')) as {
      accessTokenHash: string;
      expiresAt: number;
    };
    const forgedToken = 'B'.repeat(43);
    const { createHash } = await import('node:crypto');
    metadata.accessTokenHash = createHash('sha256').update(forgedToken).digest('hex');
    metadata.expiresAt += 60_000;
    await writeFile(metadataPath, JSON.stringify(metadata));
    await expect(store.get(uploaded.id, forgedToken, 'account-1', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('denies a different owner and an invalid capability without revealing existence', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-2', 'conversation-1')).rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
    await expect(store.get(uploaded.id, 'A'.repeat(43), 'account-1', 'conversation-1')).rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('denies access from a different conversation even for the same account', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-2'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('rejects an expired attachment capability', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    const metadataPath = join(directory, `${uploaded.id}.json`);
    const metadata = JSON.parse(await readFile(metadataPath, 'utf8')) as { expiresAt: number };
    metadata.expiresAt = Date.now() - 1;
    await writeFile(metadataPath, JSON.stringify(metadata));
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('revokes an attachment capability and removes encrypted and metadata files', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await store.revoke(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1');
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
    await expect(readFile(join(directory, `${uploaded.id}.enc`))).rejects.toThrow();
    await expect(readFile(join(directory, `${uploaded.id}.json`))).rejects.toThrow();
  });

  it('purges expired encrypted content and orphaned ciphertext files', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    const metadataPath = join(directory, `${uploaded.id}.json`);
    const metadata = JSON.parse(await readFile(metadataPath, 'utf8')) as { expiresAt: number };
    metadata.expiresAt = Date.now() - 1;
    await writeFile(metadataPath, JSON.stringify(metadata));
    await expect(store.pruneExpired()).resolves.toBe(1);
    await expect(readFile(join(directory, `${uploaded.id}.enc`))).rejects.toThrow();
    await expect(readFile(metadataPath)).rejects.toThrow();

    const orphanId = '123e4567-e89b-42d3-a456-426614174000';
    await writeFile(join(directory, `${orphanId}.enc`), 'ciphertext');
    await expect(store.pruneExpired()).resolves.toBe(1);
    await expect(readFile(join(directory, `${orphanId}.enc`))).rejects.toThrow();
  });

  it('allows revocation even when the encryption key is unavailable', async () => {
    const store = createStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    vi.stubEnv('CONVERSATION_ENCRYPTION_KEYS', '{}');
    await expect(store.revoke(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1'))
      .resolves.toBeUndefined();
  });
});
