import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { UsersService } from './users.service.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('users')
@UseGuards(AuthGuard('jwt'))
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@Req() request: AuthenticatedRequest) {
    const userId = request.user.userId;
    const [user, identityStatus] = await Promise.all([
      this.usersService.findOne(userId),
      this.usersService.getIdentityStatus(userId),
    ]);
    return { user, identityStatus };
  }

  @Patch('me')
  async updateMe(
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    return {
      user: await this.usersService.updateProfile(request.user.userId, body),
    };
  }

  @Post('me/identity-answer')
  async submitIdentityAnswer(
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID_REQUEST');
    }

    const input = body as Record<string, unknown>;
    if (
      !('field' in input) ||
      !('answer' in input) ||
      Object.keys(input).some((key) => !['field', 'answer', 'context'].includes(key))
    ) {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID_REQUEST');
    }

    return this.usersService.submitIdentityAnswer(
      request.user.userId,
      input.field,
      input.answer,
      input.context,
    );
  }

  @Get('me/onboarding')
  async getOnboarding(@Req() request: AuthenticatedRequest) {
    return this.usersService.getOnboarding(request.user.userId);
  }

  @Patch('me/onboarding/profile')
  async saveOnboardingProfile(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.usersService.saveOnboardingProfile(request.user.userId, body);
  }

  @Patch('me/onboarding/goals')
  async saveOnboardingGoals(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body as Record<string, unknown>).length !== 1 ||
        !('goals' in (body as Record<string, unknown>))) {
      throw new BadRequestException('USER_ONBOARDING_GOALS_INVALID_REQUEST');
    }
    return this.usersService.saveOnboardingGoals(
      request.user.userId,
      (body as Record<string, unknown>).goals,
    );
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (id !== request.user.userId) {
      throw new ForbiddenException('USER_PROFILE_ACCESS_DENIED');
    }
    return { user: await this.usersService.findOne(request.user.userId) };
  }
}
