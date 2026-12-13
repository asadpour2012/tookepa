import { Module } from '@nestjs/common';
import { AssessmentController } from './assessment.controller.js';
import { AssessmentService } from './assessment.service.js';
import { ScoringService } from '../scoring/scoring.service.js';

@Module({
  controllers: [AssessmentController],
  providers: [AssessmentService, ScoringService],
  exports: [AssessmentService],
})
export class AssessmentModule {}