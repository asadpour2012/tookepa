import { createHmac, timingSafeEqual } from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;
const CODE_DIGITS = 6;
const WINDOW_STEPS = 1;

function decodeBase32(secret: string): Buffer {
  const normalized = secret.replace(/=+$/g, '').replace(/\s+/g, '').toUpperCase();
  if (!normalized || !/^[A-Z2-7]+$/.test(normalized)) {
    throw new Error('OWNER_TOTP_SECRET must be a valid Base32 secret.');
  }

  let bits = '';
  for (const character of normalized) {
    const value = BASE32_ALPHABET.indexOf(character);
    if (value < 0) throw new Error('OWNER_TOTP_SECRET must be a valid Base32 secret.');
    bits += value.toString(2).padStart(5, '0');
  }

  const bytes: number[] = [];
  for (let offset = 0; offset + 8 <= bits.length; offset += 8) {
    bytes.push(Number.parseInt(bits.slice(offset, offset + 8), 2));
  }
  if (bytes.length < 16) {
    throw new Error('OWNER_TOTP_SECRET must contain at least 128 bits of entropy.');
  }
  return Buffer.from(bytes);
}

export function assertTotpSecret(secretValue: string): void {
  decodeBase32(secretValue);
}

function codeAt(secret: Buffer, counter: number): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', secret).update(message).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary =
    ((digest[offset]! & 0x7f) << 24) |
    ((digest[offset + 1]! & 0xff) << 16) |
    ((digest[offset + 2]! & 0xff) << 8) |
    (digest[offset + 3]! & 0xff);
  return String(binary % 10 ** CODE_DIGITS).padStart(CODE_DIGITS, '0');
}

export function matchingTotpCounter(
  secretValue: string,
  candidate: string,
  now = Date.now(),
): number | null {
  if (!/^\d{6}$/.test(candidate)) return null;
  const secret = decodeBase32(secretValue);
  const counter = Math.floor(now / 1000 / STEP_SECONDS);
  const candidateBuffer = Buffer.from(candidate, 'ascii');

  // Prefer the current time step, then accept one adjacent step for clock drift.
  for (const drift of [0, -1, 1]) {
    const matchedCounter = counter + drift;
    const expected = Buffer.from(codeAt(secret, matchedCounter), 'ascii');
    if (expected.length === candidateBuffer.length && timingSafeEqual(expected, candidateBuffer)) {
      return matchedCounter;
    }
  }
  return null;
}

export function verifyTotp(secretValue: string, candidate: string, now = Date.now()): boolean {
  return matchingTotpCounter(secretValue, candidate, now) !== null;
}
