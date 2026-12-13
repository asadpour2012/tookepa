import { Module } from '@nestjs/common';
import { GapPlanController } from './gap-plan.controller.js';
import { GapPlanService } from './gap-plan.service.js';

@Module({
  controllers: [GapPlanController],
  providers: [GapPlanService],
  exports: [GapPlanService],
})
export class GapPlanModule {}