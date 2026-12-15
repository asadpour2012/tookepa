import { Module } from '@nestjs/common';
import { OTP_PROVIDER } from './otp-provider.interface.js';
import { ConsoleOtpProvider } from './console-otp.provider.js';
import { KavenegarOtpProvider } from './kavenegar-otp.provider.js';

@Module({
  providers: [
    ConsoleOtpProvider,
    KavenegarOtpProvider,
    {
      provide: OTP_PROVIDER,
      useFactory: (
        consoleProvider: ConsoleOtpProvider,
        kavenegarProvider: KavenegarOtpProvider,
      ) =>
        process.env.NODE_ENV === 'production' ||
        Boolean(process.env.KAVENEGAR_API_KEY)
          ? kavenegarProvider
          : consoleProvider,
      inject: [ConsoleOtpProvider, KavenegarOtpProvider],
    },
  ],
  exports: [OTP_PROVIDER],
})
export class OtpModule {}