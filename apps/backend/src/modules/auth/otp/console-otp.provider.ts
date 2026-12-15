import { Injectable, Logger } from '@nestjs/common';
import { OtpProvider } from './otp-provider.interface.js';

// پیاده‌سازی dev — کد در console. جایگزین KavenegarOtpProvider در فاز بتا.
@Injectable()
export class ConsoleOtpProvider implements OtpProvider {
  private readonly logger = new Logger(ConsoleOtpProvider.name);

  async send(phone: string, code: string): Promise<void> {
    this.logger.log(`[DEV OTP] phone=${phone} code=${code}`);
  }

}