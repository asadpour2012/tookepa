import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  async requestOtp(phone: string) {
    // TODO: اتصال به کاوه‌نگار
    return { message: 'OTP sent', phone };
  }

  async verifyOtp(phone: string, code: string) {
    // TODO: تأیید OTP
    return { message: 'OTP verified', phone, code };
  }
}