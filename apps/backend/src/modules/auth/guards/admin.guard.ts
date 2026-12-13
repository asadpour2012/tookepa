import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

interface AuthUser {
  userId: string;
  phone: string;
  role: string;
}

interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

// P138: AdminGuard — فقط role === 'ADMIN' (طبق JwtPayload در jwt.strategy.ts)
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = req.user;
    if (!user || user.role !== 'ADMIN') {
      throw new ForbiddenException('دسترسی فقط برای ادمین مجاز است');
    }
    return true;
  }
}