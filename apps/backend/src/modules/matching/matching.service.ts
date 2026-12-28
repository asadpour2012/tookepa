import { Injectable } from '@nestjs/common';
import { AssessmentService } from '../assessment/assessment.service.js';

@Injectable()
export class MatchingService {
  constructor(private readonly assessments: AssessmentService) {}

  async findJobs(assessmentId: string, userId: string) {
    await this.assessments.get(assessmentId, userId);
    return { assessmentId, jobs: [] };
  }
}