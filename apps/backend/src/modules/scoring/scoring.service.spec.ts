import { describe, expect, it } from 'vitest';
import { RIASEC_ITEMS } from '../assessment/riasec-items.js';
import {
  RIASEC_SCORING_ALGORITHM_VERSION,
  ScoringService,
} from './scoring.service.js';

describe('ScoringService', () => {
  it('calculates the arithmetic mean for each of the six RIASEC dimensions', () => {
    const service = new ScoringService();
    const values = { R: 1, I: 2, A: 3, S: 4, E: 5, C: 3 };
    const answers = RIASEC_ITEMS.map((item) => ({
      itemId: item.id,
      valueNum: values[item.dimension],
    }));

    const result = service.calculate(answers);

    expect(result.scores).toEqual(values);
    expect(result.topDimension).toBe('E');
    expect(result.algorithmVersion).toBe(RIASEC_SCORING_ALGORITHM_VERSION);
  });

  it('rounds each dimension mean to two decimal places', () => {
    const service = new ScoringService();
    const answers = RIASEC_ITEMS.map((item) => ({
      itemId: item.id,
      valueNum: item.dimension === 'R' ? (Number(item.id.split('-')[1]) % 2 === 1 ? 1 : 2) : 3,
    }));

    const result = service.calculate(answers);

    expect(result.scores.R).toBe(1.5);
    expect(result.scores.I).toBe(3);
    expect(result.scores.C).toBe(3);
  });

  it('uses a stable dimension order when multiple dimensions share the highest score', () => {
    const service = new ScoringService();
    const answers = RIASEC_ITEMS.map((item) => ({
      itemId: item.id,
      valueNum: item.dimension === 'R' || item.dimension === 'I' ? 5 : 2,
    }));

    const result = service.calculate(answers);

    expect(result.topDimension).toBe('R');
    expect(result.scores.R).toBe(5);
    expect(result.scores.I).toBe(5);
  });

  it('ignores unknown item identifiers instead of assigning them to a dimension', () => {
    const service = new ScoringService();
    const answers = [
      ...RIASEC_ITEMS.map((item) => ({ itemId: item.id, valueNum: 4 })),
      { itemId: 'unknown-item', valueNum: 5 },
    ];

    const result = service.calculate(answers);

    expect(result.scores).toEqual({ R: 4, I: 4, A: 4, S: 4, E: 4, C: 4 });
  });
});
