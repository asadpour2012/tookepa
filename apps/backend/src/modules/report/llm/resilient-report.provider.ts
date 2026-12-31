import { Injectable, Logger } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';
import { DeterministicReportProvider } from './deterministic-report.provider.js';
import { assertValidReportOutput } from './report-output.validator.js';

@Injectable()
export class ResilientReportProvider implements LlmProvider {
  private readonly logger = new Logger(ResilientReportProvider.name);

  constructor(
    private readonly primary: LlmProvider,
    private readonly fallback: DeterministicReportProvider,
    private readonly primaryName: string,
  ) {}

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    try {
      const output = await this.primary.generate(input);
      assertValidReportOutput(output);
      return output;
    } catch (error) {
      // Report availability must not depend on a local model or remote provider.
      // Do not log prompts, scores, provider response bodies, or user content.
      this.logger.warn(
        'Report provider ' + this.primaryName +
        ' failed validation or generation; using deterministic fallback (' +
        (error instanceof Error ? error.name : 'unknown error') + ')',
      );
      return this.fallback.generate(input);
    }
  }
}
