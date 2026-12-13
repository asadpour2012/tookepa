import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { GapPlanService } from './gap-plan.service.js';

@Controller('gap-plans')
export class GapPlanController {
  constructor(private readonly gapPlanService: GapPlanService) {}

  @Post()
  create(@Body() body: { reportId: string }) {
    return this.gapPlanService.create(body.reportId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gapPlanService.findOne(id);
  }
}