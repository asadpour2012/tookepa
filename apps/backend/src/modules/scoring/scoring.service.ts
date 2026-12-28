import { Injectable } from '@nestjs/common';
import { RIASEC_ITEMS, type RiasecDimension } from '../assessment/riasec-items.js';

export const RIASEC_SCORING_ALGORITHM_VERSION = 'riasec-v1.0.0';

export interface RiasecScores {
  R: number;
  I: number;
  A: number;
  S: number;
  E: number;
  C: number;
}

const DIMENSIONS: RiasecDimension[] = ['R', 'I', 'A', 'S', 'E', 'C'];

@Injectable()
export class ScoringService {
  private readonly itemDimension: Map<string, RiasecDimension> = new Map(
    RIASEC_ITEMS.map((item) => [item.id, item.dimension] as const),
  );

  calculate(answers: { itemId: string; valueNum: number }[]): {
    scores: RiasecScores;
    topDimension: RiasecDimension;
    algorithmVersion: string;
  } {
    const sums: Record<RiasecDimension, { sum: number; count: number }> = {
      R: { sum: 0, count: 0 },
      I: { sum: 0, count: 0 },
      A: { sum: 0, count: 0 },
      S: { sum: 0, count: 0 },
      E: { sum: 0, count: 0 },
      C: { sum: 0, count: 0 },
    };

    for (const answer of answers) {
      const dim = this.itemDimension.get(answer.itemId);
      if (!dim) continue;
      sums[dim].sum += answer.valueNum;
      sums[dim].count += 1;
    }

    const scores: RiasecScores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    for (const dim of DIMENSIONS) {
      const { sum, count } = sums[dim];
      scores[dim] = count > 0 ? Math.round((sum / count) * 100) / 100 : 0;
    }

    const topDimension = DIMENSIONS.reduce((best, dim) =>
      scores[dim] > scores[best] ? dim : best,
    );

    return {
      scores,
      topDimension,
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
    };
  }
}
