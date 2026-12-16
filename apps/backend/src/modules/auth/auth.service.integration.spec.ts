import {
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { AuthService as AuthServiceType } from './auth.service.js';
import type { PrismaService as PrismaServiceType } from '../../prisma/prisma.service.js';
import type { OtpProvider } from './otp/otp-provider.interface.js';

const integrationEnabled = process.env.RUN_OTP_INTEGRATION === 'true';

let service: AuthServiceType | undefined;
let prisma: PrismaServiceType | undefined;
let phoneSequence = 0;
const sentCodes = new Map<string, string>();

function nextPhone(): string {
  phoneSequence += 1;
  const timestamp = String(Date.now()).slice(-9);
  const sequence = String(phoneSequence).padStart(2, '0').slice(-2);
  return `4917${timestamp}${sequence}`;
}

function getService(): AuthServiceType {
  if (!service) throw new Error('OTP integration service was not initialized.');
  return service;
}

function getPrisma(): PrismaServiceType {
  if (!prisma) throw new Error('OTP integration database was not initialized.');
  return prisma;
}

describe.skipIf(!integrationEnabled)('AuthService PostgreSQL OTP integration', () => {
  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL must explicitly target the isolated OTP test database.');
    }

    let databaseName = '';
    try {
      const parsed = new URL(databaseUrl);
      databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
    } catch {
      throw new Error('DATABASE_URL is not a valid database URL.');
    }

    if (databaseName !== 'tookepa_otp_test') {
      throw new Error('OTP integration tests are permitted only on database tookepa_otp_test.');
    }

    process.env.OTP_HASH_SECRET = 'integration-only-secret-with-at-least-32-characters';

    const [
      { AuthService: AuthServiceClass },
      { PrismaService: PrismaServiceClass },
    ] = await Promise.all([
      import('./auth.service.js'),
      import('../../prisma/prisma.service.js'),
    ]);

    prisma = new PrismaServiceClass();

    const provider: OtpProvider = {
      send: async (phone, code) => {
        sentCodes.set(phone, code);
      },
    };

    const signAsync = vi.fn(async (payload: { sub: string }) =>
      `integration-token:${payload.sub}`,
    );
    const jwt = { signAsync } as unknown as JwtService;

    service = new AuthServiceClass(provider, jwt, prisma);
  });

  afterAll(async () => {
    if (prisma) {
      const client = prisma.client as unknown as {
        close?: () => Promise<void>;
      };
      await client.close?.();
    }
  });

  it('persists an HMAC challenge, verifies it once, and rejects replay', async () => {
    const phone = nextPhone();

    await getService().requestOtp(phone);

    const code = sentCodes.get(phone);
    if (!code) throw new Error('The test OTP provider did not capture a code.');
    expect(code).toMatch(/^\d{6}$/);

    const challenge = await getPrisma().client.orm.public.OtpChallenge
      .where({ phone })
      .first();

    expect(challenge).toBeTruthy();
    expect(challenge?.codeHash).not.toBe(code);
    expect(challenge?.codeHash).toMatch(/^[a-f0-9]{64}$/);

    const result = await getService().verifyOtp(phone, code);
    expect(result.user.phone).toBe(phone);
    expect(result.user.role).toBe('STUDENT');
    expect(result.accessToken).toMatch(/^integration-token:/);

    await expect(getService().verifyOtp(phone, code))
      .rejects.toBeInstanceOf(UnauthorizedException);

    const consumed = await getPrisma().client.orm.public.OtpChallenge
      .where({ phone })
      .first();
    expect(consumed?.consumedAt).toBeInstanceOf(Date);
  });

  it('persists failed verification attempts in PostgreSQL', async () => {
    const phone = nextPhone();

    await getService().requestOtp(phone);
    await expect(getService().verifyOtp(phone, '000000'))
      .rejects.toBeInstanceOf(UnauthorizedException);

    const challenge = await getPrisma().client.orm.public.OtpChallenge
      .where({ phone })
      .first();

    expect(challenge?.attempts).toBe(1);
    expect(challenge?.consumedAt).toBeNull();
  });

  it('persists the rate limit and rejects the fourth request', async () => {
    const phone = nextPhone();

    await getService().requestOtp(phone);
    await getService().requestOtp(phone);
    await getService().requestOtp(phone);

    const error = await getService().requestOtp(phone)
      .catch((value: unknown) => value);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);

    const rate = await getPrisma().client.orm.public.OtpRateLimit
      .where({ phone })
      .first();

    expect(rate?.requestCount).toBe(3);
    expect(rate?.blockedUntil).toBeInstanceOf(Date);
  });
});
