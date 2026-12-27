import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from './users.service.js';

interface IdentityFirstRequest {
  user?: { userId?: string } | null;
}

@Injectable()
export class IdentityFirstGuard implements CanActivate {
  constructor(private readonly users: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<IdentityFirstRequest>();
    const userId = request.user?.userId?.trim();

    if (!userId) {
      throw new UnauthorizedException('ASSISTANT_AUTHENTICATION_REQUIRED');
    }

    const { missingFields } = await this.users.getIdentityStatus(userId);
    if (missingFields.length > 0) {
      throw new HttpException(
        {
          code: 'IDENTITY_PROFILE_INCOMPLETE',
          missingFields,
        },
        HttpStatus.PRECONDITION_REQUIRED,
      );
    }

    return true;
  }
}
