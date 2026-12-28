import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { ParentGuard } from '../auth/guards/parent.guard.js';
import { CreateChildProfileDto } from './child-profile.dto.js';
import { ChildProfileService } from './child-profile.service.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('child-profiles')
@UseGuards(AuthGuard('jwt'), ParentGuard)
export class ChildProfileController {
  constructor(private readonly childProfileService: ChildProfileService) {}

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.childProfileService.findAll(req.user.userId);
  }

  @Get(':id')
  findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.childProfileService.findOne(id, req.user.userId);
  }

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateChildProfileDto,
  ) {
    return this.childProfileService.create({
      ...dto,
      parentId: req.user.userId,
    });
  }
}
