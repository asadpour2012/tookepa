import { Injectable } from '@nestjs/common';

@Injectable()
export class ScoringService {
  async calculate(assessmentId: string) {
    // TODO: محاسبه نمرات (قاعده‌محور)
    return { assessmentId, scores: [] };
  }
}