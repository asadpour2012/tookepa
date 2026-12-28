import { Controller, Post, Body, Get, Param, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { GapPlanService } from './gap-plan.service.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('gap-plans')
@UseGuards(AuthGuard('jwt'))
export class GapPlanController {
  constructor(private readonly gapPlanService: GapPlanService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: { reportId: string }) {
    return this.gapPlanService.create(body.reportId, req.user.userId);
  }

  @Get(':id')
  findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.gapPlanService.findOne(id, req.user.userId);
  }
}