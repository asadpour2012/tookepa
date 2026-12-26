import { Logger } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';
import { isFailoverEligible } from './llm-provider.error.js';

export class FailoverLlmProvider implements LlmProvider {
  private readonly logger = new Logger(FailoverLlmProvider.name);

  constructor(
    private readonly primaryName: string,
    private readonly primary: LlmProvider,
    private readonly secondaryName: string,
    private readonly secondary: LlmProvider,
    private readonly enabled: boolean,
  ) {}

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    try {
      return await this.primary.generate(input);
    } catch (error) {
      if (!this.enabled || !isFailoverEligible(error)) {
        throw error;
      }

      this.logger.warn(
        `Failing over from ${this.primaryName} to ${this.secondaryName}; reason=${error.kind}`,
      );
      // A timeout can occur after the upstream service has processed the request.
      // Failover may therefore incur a second provider charge; callers must keep
      // request budgets bounded and avoid using this wrapper for side-effecting work.
      return this.secondary.generate(input);
    }
  }
}
