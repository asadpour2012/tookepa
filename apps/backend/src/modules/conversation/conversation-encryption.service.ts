import { Injectable } from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';

interface EncryptionKeyring {
  activeVersion: string;
  keys: Map<string, Buffer>;
}

const CIPHER_VERSION = 'v1';
const KEY_VERSION_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

/**
 * Application-level AES-256-GCM encryption for conversation and memory data.
 *
 * Key material is loaded only from process environment (or a secret manager
 * that injects these variables). It is never persisted in the database.
 *
 * CONVERSATION_ENCRYPTION_KEYS must be a JSON object mapping key versions to
 * base64-encoded 32-byte keys. CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION
 * selects the key used for new writes. Keep old versions available until all
 * ciphertext encrypted with them has been re-encrypted or deleted.
 */
@Injectable()
export class ConversationEncryptionService {
  encrypt(plaintext: string, associatedData: string): {
    ciphertext: string;
    keyVersion: string;
  } {
    if (typeof plaintext !== 'string' || !associatedData.trim()) {
      throw new Error('CONVERSATION_ENCRYPTION_INPUT_INVALID');
    }

    const keyring = this.loadKeyring();
    const key = keyring.keys.get(keyring.activeVersion);
    if (!key) throw new Error('CONVERSATION_ENCRYPTION_ACTIVE_KEY_MISSING');

    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    cipher.setAAD(Buffer.from(associatedData, 'utf8'));
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();

    return {
      ciphertext: [
        CIPHER_VERSION,
        keyring.activeVersion,
        nonce.toString('base64url'),
        tag.toString('base64url'),
        encrypted.toString('base64url'),
      ].join('.'),
      keyVersion: keyring.activeVersion,
    };
  }

  decrypt(ciphertext: string, associatedData: string, expectedKeyVersion?: string): string {
    if (typeof ciphertext !== 'string' || !associatedData.trim()) {
      throw new Error('CONVERSATION_DECRYPTION_INPUT_INVALID');
    }

    const [version, keyVersion, noncePart, tagPart, encryptedPart, extra] = ciphertext.split('.');
    if (
      version !== CIPHER_VERSION ||
      !keyVersion ||
      !KEY_VERSION_PATTERN.test(keyVersion) ||
      !noncePart ||
      !tagPart ||
      encryptedPart === undefined ||
      extra !== undefined ||
      (expectedKeyVersion && expectedKeyVersion !== keyVersion)
    ) {
      throw new Error('CONVERSATION_CIPHERTEXT_FORMAT_INVALID');
    }

    const key = this.loadKeyring().keys.get(keyVersion);
    if (!key) throw new Error('CONVERSATION_ENCRYPTION_KEY_VERSION_UNAVAILABLE');

    try {
      const nonce = Buffer.from(noncePart, 'base64url');
      const tag = Buffer.from(tagPart, 'base64url');
      const encrypted = Buffer.from(encryptedPart, 'base64url');
      if (nonce.length !== 12 || tag.length !== 16) {
        throw new Error('invalid nonce or authentication tag length');
      }

      const decipher = createDecipheriv('aes-256-gcm', key, nonce);
      decipher.setAAD(Buffer.from(associatedData, 'utf8'));
      decipher.setAuthTag(tag);
      return Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]).toString('utf8');
    } catch {
      // Do not leak whether the key, nonce, tag, or associated data was wrong.
      throw new Error('CONVERSATION_CIPHERTEXT_AUTHENTICATION_FAILED');
    }
  }

  assertConfigured(): void {
    this.loadKeyring();
  }

  private loadKeyring(): EncryptionKeyring {
    const raw = process.env.CONVERSATION_ENCRYPTION_KEYS?.trim();
    const activeVersion = process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION?.trim();

    if (!raw || !activeVersion || !KEY_VERSION_PATTERN.test(activeVersion)) {
      throw new Error('CONVERSATION_ENCRYPTION_KEYRING_NOT_CONFIGURED');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('CONVERSATION_ENCRYPTION_KEYRING_INVALID');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('CONVERSATION_ENCRYPTION_KEYRING_INVALID');
    }

    const keys = new Map<string, Buffer>();
    for (const [version, encoded] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        !KEY_VERSION_PATTERN.test(version) ||
        typeof encoded !== 'string' ||
        !/^[A-Za-z0-9_-]+={0,2}$/.test(encoded)
      ) {
        throw new Error('CONVERSATION_ENCRYPTION_KEYRING_INVALID');
      }
      const key = Buffer.from(encoded, 'base64');
      if (key.length !== 32) {
        throw new Error('CONVERSATION_ENCRYPTION_KEY_LENGTH_INVALID');
      }
      keys.set(version, key);
    }

    if (!keys.has(activeVersion)) {
      throw new Error('CONVERSATION_ENCRYPTION_ACTIVE_KEY_MISSING');
    }

    return { activeVersion, keys };
  }
}
