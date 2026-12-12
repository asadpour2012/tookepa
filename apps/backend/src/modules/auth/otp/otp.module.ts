import { Module } from '@nestjs/common';
import { OTP_PROVIDER } from './otp-provider.interface';
import { ConsoleOtpProvider } from './console-otp.provider';

@Module({
  providers: [{ provide: OTP_PROVIDER, useClass: ConsoleOtpProvider }],
  exports: [OTP_PROVIDER],
})
export class OtpModule {}