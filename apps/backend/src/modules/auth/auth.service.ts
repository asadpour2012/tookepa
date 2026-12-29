import {
  Inject,
  Injectable,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { WalletService } from '../wallet/wallet.service.js';
import { OTP_PROVIDER } from './otp/otp-provider.interface.js';
import type { OtpProvider } from './otp/otp-provider.interface.js';
import type { JwtPayload } from './jwt.strategy.js';
import { assertTotpSecret, matchingTotpCounter } from './totp.js';

const OTP_TTL_MS = 2 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 3;

function ownerTotpSecret(): string {
  const secret = process.env.OWNER_TOTP_SECRET?.trim();
  if (!secret) {
    throw new ServiceUnavailableException('ورود امن مالک پیکربندی نشده است.');
  }

  try {
    assertTotpSecret(secret);
  } catch {
    throw new ServiceUnavailableException('تنظیمات ورود امن مالک معتبر نیست.');
  }

  return secret;
}

type VerifyOutcome =
  | { kind: 'missing' }
  | { kind: 'expired' }
  | { kind: 'attempts-exceeded' }
  | { kind: 'invalid' }
  | { kind: 'success'; user: { id: string; phone: string; role: string } };

function otpHashSecret(): string {
  const secret = process.env.OTP_HASH_SECRET?.trim();
  if (!secret || secret.length < 32 || secret.toLowerCase().includes('replace_with')) {
    throw new Error('OTP_HASH_SECRET must be configured with a random secret of at least 32 characters.');
  }
  return secret;
}

function hashOtp(phone: string, code: string): Buffer {
  return createHmac('sha256', otpHashSecret())
    .update(`${phone}:${code}`, 'utf8')
    .digest();
}

function matchesOtp(phone: string, code: string, storedHash: string): boolean {
  const expected = hashOtp(phone, code);
  const actual = Buffer.from(storedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(expected, actual);
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(OTP_PROVIDER) private readonly otp: OtpProvider,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly wallet?: WalletService,
  ) {}

  async requestOtp(phone: string): Promise<{ sent: boolean; method: 'sms' | 'totp' }> {
    const ownerPhone = process.env.OWNER_LOGIN_PHONE?.trim();
    if (ownerPhone && phone === ownerPhone) {
      // Fail closed: never fall back to SMS for the configured owner account.
      ownerTotpSecret();
      return { sent: false, method: 'totp' };
    }

    const code = randomInt(100000, 1000000).toString();
    const codeHash = hashOtp(phone, code);
    const now = new Date();

    const result = await this.prisma.client.transaction(async (tx) => {
      // Upsert creates the per-phone rate-limit row once; the following
      // FOR UPDATE serializes concurrent requests for the same phone.
      await tx.orm.public.OtpRateLimit.upsert({
        create: {
          phone,
          windowStartedAt: now,
          requestCount: 0,
          blockedUntil: null,
        },
        update: {},
        conflictOn: { phone },
      });

      const rate = await tx.orm.public.OtpRateLimit
        .where({ phone })
        .forUpdate()
        .first();

      if (!rate) {
        throw new Error('OTP rate-limit row could not be loaded after upsert.');
      }

      if (rate.blockedUntil && rate.blockedUntil > now) {
        return { kind: 'limited' as const, retryAt: rate.blockedUntil };
      }

      let windowStartedAt = rate.windowStartedAt;
      let requestCount = rate.requestCount;

      if (now.getTime() - windowStartedAt.getTime() >= RATE_WINDOW_MS) {
        windowStartedAt = now;
        requestCount = 0;
      }

      if (requestCount >= RATE_MAX_REQUESTS) {
        const retryAt = new Date(windowStartedAt.getTime() + RATE_WINDOW_MS);
        await tx.orm.public.OtpRateLimit
          .where({ phone })
          .update({ windowStartedAt, requestCount, blockedUntil: retryAt });

        return { kind: 'limited' as const, retryAt };
      }

      await tx.orm.public.OtpRateLimit
        .where({ phone })
        .update({
          windowStartedAt,
          requestCount: requestCount + 1,
          blockedUntil: null,
        });

      // A new code invalidates every earlier outstanding code for this phone.
      await tx.orm.public.OtpChallenge
        .where({ phone, consumedAt: null })
        .updateAll({ consumedAt: now });

      const challenge = await tx.orm.public.OtpChallenge.create({
        phone,
        codeHash: codeHash.toString('hex'),
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
        attempts: 0,
        consumedAt: null,
      });

      return { kind: 'created' as const, challengeId: challenge.id };
    });

    if (result.kind === 'limited') {
      const seconds = Math.max(1, Math.ceil((result.retryAt.getTime() - Date.now()) / 1000));
      throw new HttpException(
        `درخواست کد بیش از حد مجاز است. ${seconds} ثانیه دیگر تلاش کنید.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    try {
      await this.otp.send(phone, code);
    } catch {
      // A code that could not be delivered must never remain verifiable.
      try {
        await this.prisma.client.transaction(async (tx) => {
          await tx.orm.public.OtpChallenge
            .where({ id: result.challengeId })
            .update({ consumedAt: new Date() });
        });
      } catch {
        // Do not expose provider or database details to the client.
      }
      throw new ServiceUnavailableException('ارسال کد تأیید انجام نشد. لطفاً بعداً تلاش کنید.');
    }

    return { sent: true, method: 'sms' };
  }

  private async verifyOwnerTotp(
    phone: string,
    code: string,
  ): Promise<{ accessToken: string; user: { id: string; phone: string; role: string } }> {
    const secret = ownerTotpSecret();

    const outcome = await this.prisma.client.transaction(async (tx) => {
      const now = new Date();
      await tx.orm.public.OtpRateLimit.upsert({
        create: { phone, windowStartedAt: now, requestCount: 0, blockedUntil: null },
        update: {},
        conflictOn: { phone },
      });

      const rate = await tx.orm.public.OtpRateLimit.where({ phone }).forUpdate().first();
      if (!rate) throw new Error('Owner TOTP rate-limit row could not be loaded.');

      if (rate.blockedUntil && rate.blockedUntil > now) {
        return { kind: 'limited' as const };
      }

      let windowStartedAt = rate.windowStartedAt;
      let attempts = rate.requestCount;
      if (now.getTime() - windowStartedAt.getTime() >= RATE_WINDOW_MS) {
        windowStartedAt = now;
        attempts = 0;
      }

      if (attempts >= 5) {
        await tx.orm.public.OtpRateLimit.where({ phone }).update({
          windowStartedAt,
          requestCount: attempts,
          blockedUntil: new Date(now.getTime() + RATE_WINDOW_MS),
        });
        return { kind: 'limited' as const };
      }

      const matchedCounter = matchingTotpCounter(secret, code, now.getTime());
      if (matchedCounter === null) {
        const nextAttempts = attempts + 1;
        await tx.orm.public.OtpRateLimit.where({ phone }).update({
          windowStartedAt,
          requestCount: nextAttempts,
          blockedUntil: nextAttempts >= 5 ? new Date(now.getTime() + RATE_WINDOW_MS) : null,
        });
        return { kind: 'invalid' as const };
      }

      const user = await tx.orm.public.User.where({ phone }).first();
      if (!user) return { kind: 'missing-user' as const };

      // Persist a consumed marker in the existing OTP challenge table so the
      // same TOTP time step cannot be replayed across app instances/restarts.
      const replayMarker = createHmac('sha256', secret)
        .update(`owner-totp:${matchedCounter}`, 'utf8')
        .digest('hex');
      const replay = await tx.orm.public.OtpChallenge
        .where({ phone, codeHash: replayMarker })
        .first();
      if (replay) return { kind: 'replayed' as const };

      await tx.orm.public.OtpChallenge.create({
        phone,
        codeHash: replayMarker,
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
        attempts: 0,
        consumedAt: now,
      });

      await tx.orm.public.OtpRateLimit.where({ phone }).update({
        windowStartedAt: now,
        requestCount: 0,
        blockedUntil: null,
      });
      return { kind: 'success' as const, user: { id: user.id, phone: user.phone, role: user.role } };
    });

    if (outcome.kind === 'limited') {
      throw new HttpException('تعداد تلاش برای ورود بیش از حد مجاز است. بعداً تلاش کنید.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (outcome.kind === 'invalid') {
      throw new UnauthorizedException('کد برنامه احراز هویت نادرست است.');
    }
    if (outcome.kind === 'missing-user') {
      throw new UnauthorizedException('حساب مالک با این شماره ثبت نشده است.');
    }
    if (outcome.kind === 'replayed') {
      throw new UnauthorizedException('این کد قبلاً استفاده شده است. کد جدید برنامه را وارد کنید.');
    }

    const payload: JwtPayload = {
      sub: outcome.user.id,
      phone: outcome.user.phone,
      role: outcome.user.role,
    };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      user: { id: outcome.user.id, phone: outcome.user.phone, role: outcome.user.role },
    };
  }

  async verifyOtp(
    phone: string,
    code: string,
  ): Promise<{ accessToken: string; user: { id: string; phone: string; role: string } }> {
    const ownerPhone = process.env.OWNER_LOGIN_PHONE?.trim();
    if (ownerPhone && phone === ownerPhone) {
      return this.verifyOwnerTotp(phone, code);
    }

    const outcome: VerifyOutcome = await this.prisma.client.transaction(async (tx) => {
      // Lock the newest outstanding challenge. Concurrent verification
      // attempts cannot both consume the same code.
      const challenge = await tx.orm.public.OtpChallenge
        .where({ phone, consumedAt: null })
        .orderBy((row) => row.createdAt.desc())
        .forUpdate()
        .first();

      if (!challenge) return { kind: 'missing' };

      const now = new Date();

      if (challenge.expiresAt <= now) {
        await tx.orm.public.OtpChallenge
          .where({ id: challenge.id })
          .update({ consumedAt: now });
        return { kind: 'expired' };
      }

      if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
        return { kind: 'attempts-exceeded' };
      }

      if (!/^\d{6}$/.test(code) || !matchesOtp(phone, code, challenge.codeHash)) {
        await tx.orm.public.OtpChallenge
          .where({ id: challenge.id })
          .update({ attempts: challenge.attempts + 1 });
        return { kind: 'invalid' };
      }

      await tx.orm.public.OtpChallenge
        .where({ id: challenge.id })
        .update({ consumedAt: now });

          // Determine whether this is a genuinely new account before upsert.
          const existingUser = await tx.orm.public.User
            .where({ phone })
            .first();

          // User.id is the stable identity used by assessments and other FKs.
          const user = await tx.orm.public.User.upsert({
            create: { phone, role: 'STUDENT' },
            update: {},
            conflictOn: { phone },
          });

          // Welcome credit is granted only during first account creation.
          // Wallet and transaction writes share this OTP verification transaction.
          if (!existingUser && this.wallet) {
            await this.wallet.grantWelcomeCredit(tx, user.id);
          }

          return {
            kind: 'success',
            user: { id: user.id, phone: user.phone, role: user.role },
          };    });

    if (outcome.kind === 'missing') {
      throw new UnauthorizedException('کدی برای این شماره درخواست نشده است');
    }
    if (outcome.kind === 'expired') {
      throw new UnauthorizedException('کد تأیید منقضی شده است');
    }
    if (outcome.kind === 'attempts-exceeded') {
      throw new UnauthorizedException('تعداد تلاش بیش از حد مجاز است');
    }
    if (outcome.kind === 'invalid') {
      throw new UnauthorizedException('کد تأیید نادرست است');
    }

    const payload: JwtPayload = {
      sub: outcome.user.id,
      phone: outcome.user.phone,
      role: outcome.user.role,
    };
    const accessToken = await this.jwt.signAsync(payload);

    return {
      accessToken,
      user: {
        id: outcome.user.id,
        phone: outcome.user.phone,
        role: outcome.user.role,
      },
    };
  }
}
