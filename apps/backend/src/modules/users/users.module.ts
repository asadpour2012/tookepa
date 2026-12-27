import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { IdentityFirstGuard } from './identity-first.guard.js';
import {
  IDENTITY_SEMANTIC_CLASSIFIER,
  IdentitySemanticAnalyzer,
} from './identity-semantic-analyzer.js';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [
    UsersService,
    IdentityFirstGuard,
    { provide: IDENTITY_SEMANTIC_CLASSIFIER, useClass: IdentitySemanticAnalyzer },
  ],
  exports: [UsersService, IdentityFirstGuard],
})
export class UsersModule {}
