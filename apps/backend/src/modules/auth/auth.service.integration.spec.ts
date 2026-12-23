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
import { WalletService } from '../wallet/wallet.service.js';

const integrationEnabled = process.env.RUN_OTP_INTEGRATION === 'true';

let service: AuthServiceType | undefined;
let prisma: PrismaServiceType | undefined;
let phoneSequence = 0;
const sentCodes = new Map<string, string>();
const sentCodeCounts = new Map<string, number>();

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

describe.skipIf(!integrationEnabled)('PostgreSQL auth and wallet integration', () => {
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
    process.env.WALLET_INITIAL_CREDIT_TOMAN = '300000';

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
        sentCodeCounts.set(phone, (sentCodeCounts.get(phone) ?? 0) + 1);
      },
    };

    const signAsync = vi.fn(async (payload: { sub: string }) =>
      `integration-token:${payload.sub}`,
    );
    const jwt = { signAsync } as unknown as JwtService;

    service = new AuthServiceClass(
      provider,
      jwt,
      prisma,
      new WalletService(),
    );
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
    expect(result.user.id).toBeTruthy();
    expect(result.user.phone).toBe(phone);
    expect(result.user.role).toBe('STUDENT');
    expect(result.accessToken).toMatch(/^integration-token:/);

    const wallet = await getPrisma().client.orm.public.Wallet
      .first({ userId: result.user.id });

    expect(wallet).toBeTruthy();
    expect(wallet?.balance).toBe(300000);

    const welcomeTransaction = await getPrisma().client.orm.public.WalletTransaction
      .where({ walletId: wallet!.id })
      .first();

    expect(welcomeTransaction).toBeTruthy();
    expect(welcomeTransaction?.type).toBe('CREDIT');
    expect(welcomeTransaction?.amount).toBe(300000);
    expect(welcomeTransaction?.balanceAfter).toBe(300000);

    await expect(getService().verifyOtp(phone, code))
      .rejects.toBeInstanceOf(UnauthorizedException);

    const consumed = await getPrisma().client.orm.public.OtpChallenge
      .where({ phone })
      .first();
    expect(consumed?.consumedAt).toBeInstanceOf(Date);
  });

  it('does not grant welcome credit to an existing user', async () => {
    const phone = nextPhone();

    await getPrisma().client.orm.public.User.upsert({
      create: { phone, role: 'STUDENT' },
      update: {},
      conflictOn: { phone },
    });

    const existingUser = await getPrisma().client.orm.public.User
      .where({ phone })
      .first();

    if (!existingUser) throw new Error('The existing test user was not persisted.');

    await getService().requestOtp(phone);

    const code = sentCodes.get(phone);
    if (!code) throw new Error('The test OTP provider did not capture a code.');

    const result = await getService().verifyOtp(phone, code);

    expect(result.user.id).toBeTruthy();
    expect(result.user.phone).toBe(phone);

    const wallet = await getPrisma().client.orm.public.Wallet
      .first({ userId: result.user.id });

    const transaction = wallet
      ? await getPrisma().client.orm.public.WalletTransaction
          .first({ walletId: wallet.id })
      : null;

    expect(wallet).toBeNull();
    expect(transaction).toBeNull();
  });

  it('does not grant welcome credit again on subsequent logins', async () => {
    const phone = nextPhone();

    await getService().requestOtp(phone);

    const firstCode = sentCodes.get(phone);
    if (!firstCode) throw new Error('The test OTP provider did not capture a code.');

    const firstResult = await getService().verifyOtp(phone, firstCode);

    const firstWallet = await getPrisma().client.orm.public.Wallet
      .first({ userId: firstResult.user.id });

    const firstTransaction = firstWallet
      ? await getPrisma().client.orm.public.WalletTransaction
          .first({ walletId: firstWallet.id })
      : null;

    expect(firstWallet?.balance).toBe(300000);
    expect(firstTransaction?.amount).toBe(300000);

    await getService().requestOtp(phone);

    const secondCode = sentCodes.get(phone);
    if (!secondCode) throw new Error('The test OTP provider did not capture a second code.');

    const secondResult = await getService().verifyOtp(phone, secondCode);

    expect(secondResult.user.id).toBe(firstResult.user.id);

    const secondWallet = await getPrisma().client.orm.public.Wallet
      .first({ userId: firstResult.user.id });

    const secondTransaction = secondWallet
      ? await getPrisma().client.orm.public.WalletTransaction
          .first({ walletId: secondWallet.id })
      : null;

    expect(secondWallet?.id).toBe(firstWallet?.id);
    expect(secondWallet?.balance).toBe(300000);
    expect(secondTransaction?.id).toBe(firstTransaction?.id);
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

  it('serializes concurrent OTP requests and enforces the per-phone rate limit', async () => {
    const phone = nextPhone();

    const outcomes = await Promise.allSettled(
      Array.from({ length: 4 }, () => getService().requestOtp(phone)),
    );

    const fulfilled = outcomes.filter((outcome) => outcome.status === 'fulfilled');
    const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');

    expect(fulfilled).toHaveLength(3);
    expect(rejected).toHaveLength(1);

    if (rejected[0]?.status === 'rejected') {
      expect(rejected[0].reason).toBeInstanceOf(HttpException);
      expect((rejected[0].reason as HttpException).getStatus())
        .toBe(HttpStatus.TOO_MANY_REQUESTS);
    }

    expect(sentCodeCounts.get(phone)).toBe(3);

    const rate = await getPrisma().client.orm.public.OtpRateLimit
      .where({ phone })
      .first();

    expect(rate?.requestCount).toBe(3);
    expect(rate?.blockedUntil).toBeInstanceOf(Date);

    const outstandingChallenge = await getPrisma().client.orm.public.OtpChallenge
      .where({ phone, consumedAt: null })
      .first();

    expect(outstandingChallenge).toBeTruthy();
  });

  it('serializes concurrent verification attempts and grants welcome credit only once', async () => {
    const phone = nextPhone();

    await getService().requestOtp(phone);

    await new Promise((resolve) => setTimeout(resolve, 10));

    await getService().requestOtp(phone);

    const latestCode = sentCodes.get(phone);
    if (!latestCode) throw new Error('The test OTP provider did not capture the latest code.');

    const outcomes = await Promise.allSettled([
      getService().verifyOtp(phone, latestCode),
      getService().verifyOtp(phone, latestCode),
    ]);

    const fulfilled = outcomes.filter((outcome) => outcome.status === 'fulfilled');
    const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    if (rejected[0]?.status === 'rejected') {
      expect(rejected[0].reason).toBeInstanceOf(UnauthorizedException);
    }

    const user = await getPrisma().client.orm.public.User
      .where({ phone })
      .first();

    expect(user).toBeTruthy();

    const wallet = await getPrisma().client.orm.public.Wallet
      .first({ userId: user!.id });

    expect(wallet?.balance).toBe(300000);

    const transaction = wallet
      ? await getPrisma().client.orm.public.WalletTransaction
          .first({ walletId: wallet.id })
      : null;

    expect(transaction?.amount).toBe(300000);
    expect(transaction?.idempotencyKey).toBe(`welcome-credit:${user!.id}:v1`);
  });

  it('grants welcome credit exactly once across independent concurrent PostgreSQL transactions', async () => {
    const phone = nextPhone();

    const user = await getPrisma().client.orm.public.User.upsert({
      create: { phone, role: 'STUDENT' },
      update: {},
      conflictOn: { phone },
    });

    const walletService = new WalletService();
    const concurrentCalls = 8;

    const outcomes = await Promise.allSettled(
      Array.from({ length: concurrentCalls }, () =>
        getPrisma().client.transaction(async (tx) => {
          await walletService.grantWelcomeCredit(tx, user.id);
        }),
      ),
    );

    const fulfilled = outcomes.filter((outcome) => outcome.status === 'fulfilled');
    const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');

    expect(
      rejected.map((outcome) =>
        outcome.status === 'rejected' ? String(outcome.reason) : '',
      ),
    ).toEqual([]);
    expect(fulfilled).toHaveLength(concurrentCalls);

    const wallet = await getPrisma().client.orm.public.Wallet
      .first({ userId: user.id });

    expect(wallet).toBeTruthy();
    expect(wallet?.balance).toBe(300000);

    const idempotencyKey = `welcome-credit:${user.id}:v1`;
    const transaction = await getPrisma().client.orm.public.WalletTransaction
      .where({ idempotencyKey })
      .first();

    expect(transaction).toBeTruthy();
    expect(transaction?.walletId).toBe(wallet?.id);
    expect(transaction?.type).toBe('CREDIT');
    expect(transaction?.amount).toBe(300000);
    expect(transaction?.balanceAfter).toBe(300000);
    expect(transaction?.idempotencyKey).toBe(idempotencyKey);
  });

  it('executes a parameterized PostgreSQL advisory transaction lock through the ORM', async () => {
    const lockKey = 987654321n;

    const result = await getPrisma().client.transaction(async (tx) => {
      const plan = tx.raw.sql`
        WITH lock AS MATERIALIZED (
          SELECT pg_advisory_xact_lock(${lockKey})
        )
        SELECT true AS locked
        FROM lock
      `
        .returnsRow({ locked: 'pg/bool@1' })
        .build();

      return tx.query(plan).first();
    });

    expect(result).toEqual({ locked: true });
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
