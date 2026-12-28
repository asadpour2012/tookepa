import { afterEach, describe, expect, it } from 'vitest';
import { ConversationEncryptionService } from './conversation-encryption.service.js';

const originalKeys = process.env.CONVERSATION_ENCRYPTION_KEYS;
const originalActive = process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
const keyV1 = Buffer.alloc(32, 7).toString('base64');
const keyV2 = Buffer.alloc(32, 9).toString('base64');

function configure(keys: Record<string, string>, active: string): void {
  process.env.CONVERSATION_ENCRYPTION_KEYS = JSON.stringify(keys);
  process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = active;
}

afterEach(() => {
  if (originalKeys === undefined) delete process.env.CONVERSATION_ENCRYPTION_KEYS;
  else process.env.CONVERSATION_ENCRYPTION_KEYS = originalKeys;
  if (originalActive === undefined) delete process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
  else process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = originalActive;
});

describe('ConversationEncryptionService', () => {
  it('encrypts with AES-GCM and decrypts with the matching key version and AAD', () => {
    configure({ v1: keyV1 }, 'v1');
    const service = new ConversationEncryptionService();
    const sealed = service.encrypt('متن خصوصی مکالمه', 'conversation:owner-1:message-1');

    expect(sealed.keyVersion).toBe('v1');
    expect(sealed.ciphertext).not.toContain('متن خصوصی مکالمه');
    expect(service.decrypt(sealed.ciphertext, 'conversation:owner-1:message-1', 'v1'))
      .toBe('متن خصوصی مکالمه');
  });

  it('uses a fresh nonce for every encryption', () => {
    configure({ v1: keyV1 }, 'v1');
    const service = new ConversationEncryptionService();
    const first = service.encrypt('same', 'same-context');
    const second = service.encrypt('same', 'same-context');
    expect(second.ciphertext).not.toBe(first.ciphertext);
  });

  it('rejects ciphertext moved to another owner or record context', () => {
    configure({ v1: keyV1 }, 'v1');
    const service = new ConversationEncryptionService();
    const sealed = service.encrypt('private', 'conversation:owner-1:message-1');
    expect(() => service.decrypt(sealed.ciphertext, 'conversation:owner-2:message-1'))
      .toThrow('CONVERSATION_CIPHERTEXT_AUTHENTICATION_FAILED');
  });

  it('rejects tampered ciphertext', () => {
    configure({ v1: keyV1 }, 'v1');
    const service = new ConversationEncryptionService();
    const sealed = service.encrypt('private', 'receipt:conversation-1:command-1');
    const parts = sealed.ciphertext.split('.');
    parts[4] = Buffer.from('tampered').toString('base64url');
    expect(() => service.decrypt(parts.join('.'), 'receipt:conversation-1:command-1'))
      .toThrow('CONVERSATION_CIPHERTEXT_AUTHENTICATION_FAILED');
  });

  it('can decrypt old ciphertext while the old key remains in the keyring', () => {
    configure({ v1: keyV1 }, 'v1');
    const service = new ConversationEncryptionService();
    const old = service.encrypt('old data', 'memory:user-1:item-1');
    configure({ v1: keyV1, v2: keyV2 }, 'v2');
    expect(service.decrypt(old.ciphertext, 'memory:user-1:item-1', old.keyVersion))
      .toBe('old data');
    expect(service.encrypt('new data', 'memory:user-1:item-2').keyVersion).toBe('v2');
  });

  it('fails closed when key material is missing or malformed', () => {
    delete process.env.CONVERSATION_ENCRYPTION_KEYS;
    delete process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
    const service = new ConversationEncryptionService();
    expect(() => service.encrypt('private', 'context'))
      .toThrow('CONVERSATION_ENCRYPTION_KEYRING_NOT_CONFIGURED');

    configure({ v1: Buffer.alloc(16).toString('base64') }, 'v1');
    expect(() => service.encrypt('private', 'context'))
      .toThrow('CONVERSATION_ENCRYPTION_KEY_LENGTH_INVALID');
  });
});
