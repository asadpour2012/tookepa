import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AssistantMediaStore } from './assistant-media.store.js';

describe('AssistantMediaStore ownership and capabilities', () => {
  let directory: string;
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'tookepa-assistant-media-'));
    vi.stubEnv('ASSISTANT_UPLOAD_DIR', directory);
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
  it('returns a one-time capability and verifies both owner and token', async () => {
    const store = new AssistantMediaStore();
    const uploaded = await store.save(file(), 'guest:conversation-1', 'conversation-1');
    expect(uploaded.accessToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const fetched = await store.get(uploaded.id, uploaded.accessToken, 'guest:conversation-1', 'conversation-1');
    expect(fetched.attachment).toMatchObject({ id: uploaded.id, name: 'notes.txt', mimeType: 'text/plain' });
    expect(fetched.attachment).not.toHaveProperty('accessToken');
  });
  it('denies a different owner and an invalid capability without revealing existence', async () => {
    const store = new AssistantMediaStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-2', 'conversation-1')).rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
    await expect(store.get(uploaded.id, 'A'.repeat(43), 'account-1', 'conversation-1')).rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('denies access from a different conversation even for the same account', async () => {
    const store = new AssistantMediaStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-2'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('rejects an expired attachment capability', async () => {
    const store = new AssistantMediaStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    const metadataPath = join(directory, `${uploaded.id}.json`);
    const metadata = JSON.parse(await readFile(metadataPath, 'utf8')) as { expiresAt: number };
    metadata.expiresAt = Date.now() - 1;
    await writeFile(metadataPath, JSON.stringify(metadata));
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });

  it('revokes an attachment capability and removes its stored files', async () => {
    const store = new AssistantMediaStore();
    const uploaded = await store.save(file(), 'account-1', 'conversation-1');
    await store.revoke(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1');
    await expect(store.get(uploaded.id, uploaded.accessToken, 'account-1', 'conversation-1'))
      .rejects.toThrow('ASSISTANT_ATTACHMENT_NOT_FOUND');
  });
});
