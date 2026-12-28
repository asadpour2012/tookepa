import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

interface ParentRequest extends Request {
  user?: { role?: string };
}

@Injectable()
export class ParentGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<ParentRequest>();
    if (request.user?.role !== 'PARENT') {
      throw new ForbiddenException('PARENT_ROLE_REQUIRED');
    }
    return true;
  }
}
