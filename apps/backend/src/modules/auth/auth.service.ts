import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OTP_PROVIDER } from './otp/otp-provider.interface.js';
import type { OtpProvider } from './otp/otp-provider.interface.js';
import type { JwtPayload } from './jwt.strategy.js';

interface OtpRecord {
  code: string;
  expiresAt: number;
  attempts: number;
}

@Injectable()
export class AuthService {
  private readonly store = new Map<string, OtpRecord>();
  private readonly ttlMs = 2 * 60 * 1000; // ۲ دقیقه
  private readonly maxAttempts = 5;

  constructor(
    @Inject(OTP_PROVIDER) private readonly otp: OtpProvider,
    private readonly jwt: JwtService,
  ) {}

  async requestOtp(phone: string): Promise<{ sent: boolean }> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    this.store.set(phone, {
      code,
      expiresAt: Date.now() + this.ttlMs,
      attempts: 0,
    });
    await this.otp.send(phone, code);
    return { sent: true };
  }

  async verifyOtp(
    phone: string,
    code: string,
  ): Promise<{ accessToken: string; user: { phone: string; role: string } }> {
    const record = this.store.get(phone);
    if (!record) throw new UnauthorizedException('کدی درخواست نشده است');
    if (Date.now() > record.expiresAt) {
      this.store.delete(phone);
      throw new UnauthorizedException('کد منقضی شده است');
    }
    if (record.attempts >= this.maxAttempts) {
      this.store.delete(phone);
      throw new UnauthorizedException('تعداد تلاش بیش از حد مجاز');
    }
    record.attempts++;

    const ok = await this.otp.verify(phone, code);
    if (!ok || record.code !== code) {
      throw new UnauthorizedException('کد نادرست است');
    }

    this.store.delete(phone);
    const role = 'STUDENT';
    const payload: JwtPayload = { sub: phone, phone, role };
    const accessToken = await this.jwt.signAsync(payload);
    return { accessToken, user: { phone, role } };
  }
}