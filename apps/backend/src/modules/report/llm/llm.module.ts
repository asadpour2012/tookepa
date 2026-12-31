import { Logger, Module } from '@nestjs/common';
import { DeterministicReportProvider } from './deterministic-report.provider.js';
import { OllamaReportProvider } from './ollama-report.provider.js';
import { ResilientReportProvider } from './resilient-report.provider.js';
import { REPORT_CONTENT_PROVIDER } from './llm.provider.js';
import type { LlmProvider } from './llm.provider.js';

function selectReportProvider(
  configuredName: string | undefined,
  deterministic: DeterministicReportProvider,
  ollama: OllamaReportProvider,
): LlmProvider {
  const name = configuredName?.trim().toLowerCase() || 'deterministic';
  if (name === 'deterministic') return deterministic;
  if (name === 'ollama') return new ResilientReportProvider(ollama, deterministic, 'ollama');
  throw new Error('REPORT_PROVIDER must be either "deterministic" or "ollama"');
}

@Module({
  providers: [
    DeterministicReportProvider,
    OllamaReportProvider,
    {
      provide: REPORT_CONTENT_PROVIDER,
      useFactory: (
        deterministic: DeterministicReportProvider,
        ollama: OllamaReportProvider,
      ): LlmProvider => {
        const logger = new Logger('ReportContentModule');
        const configured = process.env.REPORT_PROVIDER;
        const provider = selectReportProvider(configured, deterministic, ollama);
        logger.log('Report content provider selected: ' + (configured?.trim().toLowerCase() || 'deterministic'));
        return provider;
      },
      inject: [DeterministicReportProvider, OllamaReportProvider],
    },
  ],
  exports: [REPORT_CONTENT_PROVIDER],
})
export class LlmModule {}
