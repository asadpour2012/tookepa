import { Injectable } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';

/**
 * MockLlmProvider — test/development fixture only.
 * Production defaults to DeterministicReportProvider.
 */
@Injectable()
export class MockLlmProvider implements LlmProvider {
  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    const top = input.ranking.slice(0, 2)
      .map(({ dimension, score }) => dimension + '=' + score)
      .join(', ');

    return {
      text: '[MOCK REPORT — test only]\n' +
        'Holland code: ' + input.hollandCode + '.\n' +
        'Leading dimensions: ' + top + '.\n' +
        'This is a test fixture and must not be used for real user decisions.\n',
      model: 'mock-v2',
      tokensUsed: 0,
    };
  }
}
