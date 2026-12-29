import {
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { WalletService } from '../wallet/wallet.service.js';
import type { OtpProvider } from './otp/otp-provider.interface.js';

interface FakeRate {
  id: string;
  phone: string;
  windowStartedAt: Date;
  requestCount: number;
  blockedUntil: Date | null;
}

interface FakeChallenge {
  id: string;
  phone: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  createdAt: Date;
}

function createHarness() {
  const state: {
    rate: FakeRate | null;
    challenges: FakeChallenge[];
    users: Array<{ id: string; phone: string; role: string }>;
    wallets: Array<{ id: string; userId: string; balance: number }>;
    walletTransactions: Array<{
      walletId: string;
      type: 'CREDIT';
      amount: number;
      balanceAfter: number;
      idempotencyKey: string;
      description: string;
    }>;
  } = {
    rate: null,
    challenges: [],
    users: [],
    wallets: [],
    walletTransactions: [],
  };

  const matches = (row: Record<string, unknown>, filter: Record<string, unknown>) =>
    Object.entries(filter).every(([key, value]) => row[key] === value);

  const challengeCollection = {
    where(filter: Record<string, unknown>) {
      const builder = {
        orderBy: vi.fn(() => builder),
        forUpdate: vi.fn(() => builder),
        first: vi.fn(async () => {
          const rows = state.challenges.filter((row) => matches(row, filter));
          rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          return rows[0] ?? null;
        }),
        update: vi.fn(async (data: Partial<FakeChallenge>) => {
          const row = state.challenges.find((item) => matches(item, filter));
          if (!row) return null;
          Object.assign(row, data);
          return row;
        }),
        updateAll: vi.fn(async (data: Partial<FakeChallenge>) => {
          const rows = state.challenges.filter((row) => matches(row, filter));
          rows.forEach((row) => Object.assign(row, data));
          return rows;
        }),
      };
      return builder;
    },
    create: vi.fn(async (data: Omit<FakeChallenge, 'id' | 'createdAt'>) => {
      const row: FakeChallenge = {
        id: `challenge-${state.challenges.length + 1}`,
        createdAt: new Date(),
        ...data,
      };
      state.challenges.push(row);
      return row;
    }),
  };

  const rateCollection = {
    upsert: vi.fn(async ({ create }: { create: Omit<FakeRate, 'id'> }) => {
      if (!state.rate) state.rate = { id: 'rate-1', ...create };
      return state.rate;
    }),
    where(filter: Record<string, unknown>) {
      const builder = {
        forUpdate: vi.fn(() => builder),
        first: vi.fn(async () => state.rate && matches(state.rate, filter) ? state.rate : null),
        update: vi.fn(async (data: Partial<FakeRate>) => {
          if (!state.rate || !matches(state.rate, filter)) return null;
          Object.assign(state.rate, data);
          return state.rate;
        }),
      };
      return builder;
    },
  };

  const userCollection = {
    where(filter: Record<string, unknown>) {
      return {
        first: vi.fn(async () =>
          state.users.find((item) => matches(item, filter)) ?? null,
        ),
      };
    },
    upsert: vi.fn(async ({ create }: { create: { phone: string; role: string } }) => {
      let user = state.users.find((item) => item.phone === create.phone);
      if (!user) {
        user = { id: `user-${state.users.length + 1}`, ...create };
        state.users.push(user);
      }
      return user;
    }),
  };

  const walletCollection = {
    upsert: vi.fn(async ({ create }: {
      create: { userId: string; balance: number };
    }) => {
      let wallet = state.wallets.find(
        (item) => item.userId === create.userId,
      );

      if (!wallet) {
        wallet = {
          id: `wallet-${state.wallets.length + 1}`,
          ...create,
        };
        state.wallets.push(wallet);
      }

      return wallet;
    }),
    where(filter: Record<string, unknown>) {
      const builder = {
        forUpdate: vi.fn(() => builder),
        first: vi.fn(async () =>
          state.wallets.find((row) => matches(row, filter)) ?? null,
        ),
      };

      return builder;
    },
  };

  const walletTransactionCollection = {
    where(filter: Record<string, unknown>) {
      return {
        first: vi.fn(async () =>
          state.walletTransactions.find((row) => matches(row, filter)) ?? null,
        ),
      };
    },
    create: vi.fn(async (data: {
      walletId: string;
      type: 'CREDIT';
      amount: number;
      balanceAfter: number;
      idempotencyKey: string;
      description: string;
    }) => {
      state.walletTransactions.push(data);
      return data;
    }),
  };

  const orm = {
    public: {
      OtpRateLimit: rateCollection,
      OtpChallenge: challengeCollection,
      User: userCollection,
      Wallet: walletCollection,
      WalletTransaction: walletTransactionCollection,
    },
  };

  const tx = { orm };
  const transaction = vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx));
  const client = { transaction, orm };
  const prisma = { client, orm } as unknown as PrismaService;

  return { state, prisma, transaction, rateCollection, challengeCollection, userCollection };
}

describe('AuthService persistent OTP', () => {
  const send = vi.fn();
  const signAsync = vi.fn();
  const otp = { send } as unknown as OtpProvider;
  const jwt = { signAsync } as unknown as JwtService;

  let service: AuthService;
  let harness: ReturnType<typeof createHarness>;

  const phone = '09123456789';

  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    delete process.env.OWNER_LOGIN_PHONE;
    delete process.env.OWNER_TOTP_SECRET;
    process.env.OTP_HASH_SECRET = 'test-only-secret-with-at-least-32-characters';
    process.env.WALLET_INITIAL_CREDIT_TOMAN = '300000';
    signAsync.mockResolvedValue('test-access-token');
    send.mockResolvedValue(undefined);
    harness = createHarness();
    service = new AuthService(otp, jwt, harness.prisma, new WalletService());
  });

  it('routes the configured owner to TOTP without creating or sending an SMS challenge', async () => {
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    await expect(service.requestOtp(phone)).resolves.toEqual({
      sent: false,
      method: 'totp',
    });

    expect(send).not.toHaveBeenCalled();
    expect(harness.state.challenges).toHaveLength(0);
  });

  it('fails closed before login when the owner TOTP secret is malformed', async () => {
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'not-a-valid-base32-secret!';

    await expect(service.requestOtp(phone)).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(send).not.toHaveBeenCalled();
    expect(harness.state.challenges).toHaveLength(0);
  });

  it('fails closed during verification when the owner TOTP secret is malformed', async () => {
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'ABC';

    await expect(service.verifyOtp(phone, '123456')).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(harness.transaction).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('fails closed without an owner TOTP secret and never falls back to SMS', async () => {
    process.env.OWNER_LOGIN_PHONE = phone;

    await expect(service.requestOtp(phone)).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(service.verifyOtp(phone, '123456')).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(send).not.toHaveBeenCalled();
    expect(harness.transaction).not.toHaveBeenCalled();
  });

  it('keeps SMS OTP unchanged for numbers other than the configured owner', async () => {
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    await expect(service.requestOtp('09987654321')).resolves.toEqual({
      sent: true,
      method: 'sms',
    });

    expect(send).toHaveBeenCalledOnce();
    expect(harness.state.challenges).toHaveLength(1);
  });

  it('locks the owner out after five invalid TOTP attempts for fifteen minutes', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(59_000));
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(service.verifyOtp(phone, '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    }

    expect(harness.state.rate?.requestCount).toBe(5);
    expect(harness.state.rate?.blockedUntil).toEqual(new Date(59_000 + 15 * 60 * 1000));

    const blocked = await service.verifyOtp(phone, '000000').catch((error: unknown) => error);
    expect(blocked).toBeInstanceOf(HttpException);
    expect((blocked as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(harness.state.rate?.requestCount).toBe(5);
  });

  it('does not create an account when a valid TOTP is submitted for a missing owner user', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(59_000));
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    await expect(service.verifyOtp(phone, '287082')).rejects.toBeInstanceOf(UnauthorizedException);

    expect(harness.state.users).toHaveLength(0);
    expect(harness.userCollection.upsert).not.toHaveBeenCalled();
    expect(harness.state.wallets).toHaveLength(0);
    expect(harness.state.challenges).toHaveLength(0);
  });

  it('authenticates the configured owner with TOTP and an existing account', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(59_000));
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    harness.state.users.push({ id: 'owner-user', phone, role: 'STUDENT' });

    const result = await service.verifyOtp(phone, '287082');

    expect(result).toEqual({
      accessToken: 'test-access-token',
      user: { id: 'owner-user', phone, role: 'STUDENT' },
    });
    expect(send).not.toHaveBeenCalled();
    expect(harness.state.challenges).toHaveLength(1);
    expect(harness.state.challenges[0]?.consumedAt).toBeInstanceOf(Date);
    expect(harness.state.rate?.requestCount).toBe(0);
  });

  it('rejects replay of an already accepted TOTP time step', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(59_000));
    process.env.OWNER_LOGIN_PHONE = phone;
    process.env.OWNER_TOTP_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    harness.state.users.push({ id: 'owner-user', phone, role: 'STUDENT' });

    await service.verifyOtp(phone, '287082');

    // The previous time step remains inside the accepted drift window for
    // another 30 seconds, but its already-consumed counter must stay rejected.
    vi.advanceTimersByTime(30_000);
    await expect(service.verifyOtp(phone, '287082')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(harness.state.challenges).toHaveLength(1);
  });

  it('stores only an HMAC hash and sends a six-digit code', async () => {
    await service.requestOtp(phone);

    const sentCode = String(send.mock.calls[0]?.[1] ?? '');
    expect(sentCode).toMatch(/^\d{6}$/);
    expect(harness.state.challenges).toHaveLength(1);
    expect(harness.state.challenges[0]?.codeHash).not.toBe(sentCode);
    expect(harness.state.challenges[0]?.codeHash).toMatch(/^[a-f0-9]{64}$/);
    expect(harness.transaction).toHaveBeenCalledOnce();
  });

  it('creates or reuses the real user and signs JWT with User.id as sub', async () => {
    await service.requestOtp(phone);
    const code = String(send.mock.calls[0]?.[1] ?? '');

    const result = await service.verifyOtp(phone, code);

    expect(result).toEqual({
      accessToken: 'test-access-token',
      user: { id: 'user-1', phone, role: 'STUDENT' },
    });
    expect(signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      phone,
      role: 'STUDENT',
    });
    expect(harness.state.users).toHaveLength(1);
    expect(harness.state.challenges[0]?.consumedAt).toBeInstanceOf(Date);

    expect(harness.state.wallets).toEqual([
      { id: 'wallet-1', userId: 'user-1', balance: 300000 },
    ]);
    expect(harness.state.walletTransactions).toEqual([
      {
        walletId: 'wallet-1',
        type: 'CREDIT',
        amount: 300000,
        balanceAfter: 300000,
        idempotencyKey: 'welcome-credit:user-1:v1',
        description: 'اعتبار اولیه خوشامدگویی',
      },
    ]);
  });

  it('does not grant welcome credit to an existing user', async () => {
    harness.state.users.push({
      id: 'user-existing',
      phone,
      role: 'STUDENT',
    });

    await service.requestOtp(phone);
    const code = String(send.mock.calls[0]?.[1] ?? '');

    await service.verifyOtp(phone, code);

    expect(harness.state.users).toHaveLength(1);
    expect(harness.state.wallets).toHaveLength(0);
    expect(harness.state.walletTransactions).toHaveLength(0);
  });

  it('does not grant welcome credit again on subsequent logins', async () => {
    await service.requestOtp(phone);
    const firstCode = String(send.mock.calls[0]?.[1] ?? '');

    await service.verifyOtp(phone, firstCode);

    expect(harness.state.wallets).toHaveLength(1);
    expect(harness.state.walletTransactions).toHaveLength(1);

    await service.requestOtp(phone);
    const secondCode = String(send.mock.calls[1]?.[1] ?? '');

    await service.verifyOtp(phone, secondCode);

    expect(harness.state.users).toHaveLength(1);
    expect(harness.state.wallets).toHaveLength(1);
    expect(harness.state.walletTransactions).toHaveLength(1);
    expect(harness.state.walletTransactions[0]?.idempotencyKey)
      .toBe('welcome-credit:user-1:v1');
  });

  it('rejects an incorrect code and increments the persisted attempt count', async () => {
    await service.requestOtp(phone);

    await expect(service.verifyOtp(phone, '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(harness.state.challenges[0]?.attempts).toBe(1);
  });

  it('rejects verification after five incorrect attempts', async () => {
    await service.requestOtp(phone);

    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(service.verifyOtp(phone, '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    }

    const correctCode = String(send.mock.calls[0]?.[1] ?? '');
    await expect(service.verifyOtp(phone, correctCode)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(harness.state.challenges[0]?.attempts).toBe(5);
  });

  it('rejects an expired challenge', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T08:00:00.000Z'));
    await service.requestOtp(phone);
    const code = String(send.mock.calls[0]?.[1] ?? '');

    vi.advanceTimersByTime(2 * 60 * 1000 + 1);

    await expect(service.verifyOtp(phone, code)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(harness.state.challenges[0]?.consumedAt).toBeInstanceOf(Date);
  });

  it('allows three requests per fifteen-minute window and blocks the fourth', async () => {
    await service.requestOtp(phone);
    await service.requestOtp(phone);
    await service.requestOtp(phone);

    const error = await service.requestOtp(phone).catch((value: unknown) => value);
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);

    expect(send).toHaveBeenCalledTimes(3);
    expect(harness.state.rate?.requestCount).toBe(3);
    expect(harness.state.rate?.blockedUntil).toBeInstanceOf(Date);
  });

  it('invalidates an earlier outstanding code when a new one is requested', async () => {
    await service.requestOtp(phone);
    const firstCode = String(send.mock.calls[0]?.[1] ?? '');

    await service.requestOtp(phone);
    const secondCode = String(send.mock.calls[1]?.[1] ?? '');

    await expect(service.verifyOtp(phone, firstCode)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.verifyOtp(phone, secondCode)).resolves.toMatchObject({
      accessToken: 'test-access-token',
    });
  });

  it('does not leave a verifiable challenge when the SMS provider fails', async () => {
    send.mockRejectedValueOnce(new Error('provider failure'));

    await expect(service.requestOtp(phone)).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(harness.state.challenges[0]?.consumedAt).toBeInstanceOf(Date);
  });

  it('rejects verification when no code was requested', async () => {
    await expect(service.verifyOtp(phone, '123456')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects missing or weak OTP hash secrets', async () => {
    delete process.env.OTP_HASH_SECRET;
    await expect(service.requestOtp(phone)).rejects.toThrow(/OTP_HASH_SECRET/);
  });
});
