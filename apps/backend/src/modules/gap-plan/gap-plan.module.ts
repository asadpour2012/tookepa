import { Module } from '@nestjs/common';
import { ReportModule } from '../report/report.module.js';
import { GapPlanController } from './gap-plan.controller.js';
import { GapPlanService } from './gap-plan.service.js';

@Module({
  imports: [ReportModule],
  controllers: [GapPlanController],
  providers: [GapPlanService],
  exports: [GapPlanService],
})
export class GapPlanModule {}