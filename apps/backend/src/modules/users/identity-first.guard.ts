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
  identityProfile?: { firstName: string | null; lastName: string | null };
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

    const identity = await this.users.getIdentityStatus(userId);
    if (identity.missingFields.length > 0) {
      throw new HttpException(
        {
          code: 'IDENTITY_PROFILE_INCOMPLETE',
          missingFields: identity.missingFields,
        },
        HttpStatus.PRECONDITION_REQUIRED,
      );
    }

    request.identityProfile = {
      firstName: identity.firstName,
      lastName: identity.lastName,
    };

    return true;
  }
}
