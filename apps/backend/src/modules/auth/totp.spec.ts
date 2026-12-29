import { describe, expect, it } from 'vitest';
import { assertTotpSecret, verifyTotp } from './totp.js';

describe('RFC 6238 TOTP verification', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

  it('accepts the six-digit RFC 6238 SHA-1 test vector', () => {
    // RFC 6238 timestamp 59 seconds; the six-digit truncation is 287082.
    expect(verifyTotp(secret, '287082', 59_000)).toBe(true);
  });

  it('accepts a code within the configured one-step clock-drift window', () => {
    expect(verifyTotp(secret, '287082', 60_000)).toBe(true);
  });

  it('validates Base32 secret configuration without checking a code', () => {
    expect(() => assertTotpSecret(secret)).not.toThrow();
    expect(() => assertTotpSecret('ABC')).toThrow();
    expect(() => assertTotpSecret('not-a-base32-secret!')).toThrow();
  });

  it('rejects malformed or incorrect codes', () => {
    expect(verifyTotp(secret, '12345', 59_000)).toBe(false);
    expect(verifyTotp(secret, '287083', 59_000)).toBe(false);
  });

  it('rejects weak or malformed Base32 secrets', () => {
    expect(() => verifyTotp('not-a-base32-secret!', '287082', 59_000)).toThrow();
    expect(() => verifyTotp('ABC', '287082', 59_000)).toThrow();
  });
});
