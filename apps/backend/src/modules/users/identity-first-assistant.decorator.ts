import { applyDecorators, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IdentityFirstGuard } from './identity-first.guard.js';

/**
 * Apply to every assistant or AI conversation controller.
 * Authentication and complete account identity are checked before handlers run.
 */
export function IdentityFirstAssistant() {
  return applyDecorators(
    UseGuards(AuthGuard('jwt'), IdentityFirstGuard),
  );
}
