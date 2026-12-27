import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { getJwtSecret } from './auth.security.js';
import { JwtStrategy } from './jwt.strategy.js';
import { OtpModule } from './otp/otp.module.js';
import { WalletModule } from '../wallet/wallet.module.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    OtpModule,
    WalletModule,
    UsersModule,
    PassportModule,
    JwtModule.register({
      secret: getJwtSecret(),
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
