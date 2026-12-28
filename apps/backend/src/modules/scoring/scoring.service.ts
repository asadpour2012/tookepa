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

export interface RiasecRankedDimension {
  dimension: RiasecDimension;
  score: number;
  rank: number;
}

// This order is the canonical tie-break policy for the scoring algorithm.
// It is deliberately stable so the same answers always produce the same code.
export const RIASEC_DIMENSION_ORDER: readonly RiasecDimension[] = ['R', 'I', 'A', 'S', 'E', 'C'];

export function rankRiasecScores(scores: RiasecScores): RiasecRankedDimension[] {
  return [...RIASEC_DIMENSION_ORDER]
    .map((dimension) => ({ dimension, score: scores[dimension] }))
    .sort((left, right) => right.score - left.score ||
      RIASEC_DIMENSION_ORDER.indexOf(left.dimension) -
      RIASEC_DIMENSION_ORDER.indexOf(right.dimension))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

@Injectable()
export class ScoringService {
  private readonly itemDimension: Map<string, RiasecDimension> = new Map(
    RIASEC_ITEMS.map((item) => [item.id, item.dimension] as const),
  );

  calculate(answers: { itemId: string; valueNum: number }[]): {
    scores: RiasecScores;
    topDimension: RiasecDimension;
    ranking: RiasecRankedDimension[];
    hollandCode: string;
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
    for (const dim of RIASEC_DIMENSION_ORDER) {
      const { sum, count } = sums[dim];
      scores[dim] = count > 0 ? Math.round((sum / count) * 100) / 100 : 0;
    }

    const ranking = rankRiasecScores(scores);
    return {
      scores,
      topDimension: ranking[0].dimension,
      ranking,
      hollandCode: ranking.slice(0, 3).map(({ dimension }) => dimension).join(''),
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
    };
  }
}
