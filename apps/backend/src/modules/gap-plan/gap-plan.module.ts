import { Module } from '@nestjs/common';
import { GapPlanController } from './gap-plan.controller';
import { GapPlanService } from './gap-plan.service';

@Module({
  controllers: [GapPlanController],
  providers: [GapPlanService],
  exports: [GapPlanService],
})
export class GapPlanModule {}