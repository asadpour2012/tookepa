import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { ChildProfileService } from './child-profile.service.js';
import { ParentGuard } from '../auth/guards/parent.guard.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('child-profiles')
@UseGuards(AuthGuard('jwt'), ParentGuard)
export class ChildProfileController {
  constructor(private readonly childProfileService: ChildProfileService) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() body: { name: string; birthYear: number; band: string },
  ) {
    return this.childProfileService.create({ ...body, userId: req.user.userId });
  }
}