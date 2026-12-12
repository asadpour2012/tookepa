import { Injectable } from '@nestjs/common';

@Injectable()
export class MatchingService {
  async findJobs(assessmentId: string) {
    // TODO: موتور تطبیق شغلی
    return { assessmentId, jobs: [] };
  }
}