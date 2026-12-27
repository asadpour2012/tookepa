import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { IdentityFirstGuard } from './identity-first.guard.js';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [UsersService, IdentityFirstGuard],
  exports: [UsersService, IdentityFirstGuard],
})
export class UsersModule {}
