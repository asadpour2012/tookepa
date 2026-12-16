import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { OtpProvider } from './otp-provider.interface.js';

interface KavenegarResponse {
  return?: {
    status?: number;
    message?: string;
  };
}

@Injectable()
export class KavenegarOtpProvider implements OtpProvider {
  private readonly logger = new Logger(KavenegarOtpProvider.name);

  async send(phone: string, code: string): Promise<void> {
    const apiKey = process.env.KAVENEGAR_API_KEY;
    const sender = process.env.KAVENEGAR_SENDER;

    if (!apiKey || !sender) {
      this.logger.error('Kavenegar configuration is missing');
      throw new InternalServerErrorException(
        'سرویس ارسال پیامک پیکربندی نشده است',
      );
    }

    const endpoint =
      `https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/sms/send.json`;

    const body = new URLSearchParams({
      receptor: phone,
      sender,
      message: `کد ورود توکپا: ${code}`,
    });

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      this.logger.error('Kavenegar network request failed');
      throw new BadGatewayException('ارتباط با سرویس پیامک برقرار نشد');
    }

    let result: KavenegarResponse;
    try {
      result = (await response.json()) as KavenegarResponse;
    } catch {
      this.logger.error('Kavenegar returned an invalid response');
      throw new BadGatewayException('پاسخ نامعتبر از سرویس پیامک دریافت شد');
    }

    if (!response.ok || result.return?.status !== 200) {
      const providerMessage =
        result.return?.message ?? 'No provider message returned';

      this.logger.error(
        `Kavenegar rejected request: http=${response.status}, status=${result.return?.status ?? 'unknown'}, message=${providerMessage}`,
      );

      throw new BadGatewayException(
        'ارسال پیامک ناموفق بود؛ لطفاً دوباره تلاش کنید',
      );
    }
  }

}
