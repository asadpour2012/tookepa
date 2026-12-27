import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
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
    return { user: await this.usersService.findOne(request.user.userId) };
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
