import { Logger, Module } from '@nestjs/common';
import { AiGatewayModule } from '../../ai-gateway/ai-gateway.module.js';
import { AiGatewayService } from '../../ai-gateway/ai-gateway.service.js';
import { MockLlmProvider } from './mock-llm.provider.js';
import { AvalAiLlmProvider } from './avalai-llm.provider.js';
import { GapGptLlmProvider } from './gapgpt-llm.provider.js';
import { FailoverLlmProvider } from './failover-llm.provider.js';
import { ReportAiGatewayAdapter } from './report-ai-gateway.adapter.js';
import { LLM_PROVIDER } from './llm.provider.js';
import type { LlmProvider } from './llm.provider.js';

function resolveProvider(name: string, providers: Record<string, LlmProvider>): LlmProvider {
  const provider = providers[name];
  if (!provider) {
    throw new Error(`Unsupported AI provider "${name}"`);
  }
  return provider;
}

@Module({
  imports: [AiGatewayModule],
  providers: [
    MockLlmProvider,
    AvalAiLlmProvider,
    GapGptLlmProvider,
    {
      provide: LLM_PROVIDER,
      useFactory: (
        mock: MockLlmProvider,
        avalai: AvalAiLlmProvider,
        gapgpt: GapGptLlmProvider,
        gateway: AiGatewayService,
      ): LlmProvider => {
        const logger = new Logger('LlmModule');

        // The shared gateway is opt-in until both provider credentials and the
        // text capability have passed the explicit live/quality acceptance gate.
        if ((process.env.AI_GATEWAY_ENABLED ?? 'false').trim().toLowerCase() === 'true') {
          logger.log('Using shared AI Gateway for Report generation');
          return new ReportAiGatewayAdapter(gateway);
        }

        // Preserve the existing Report-specific provider selection until the
        // shared gateway is deliberately enabled in the deployment environment.
        const configuredPrimary = process.env.AI_PROVIDER_PRIMARY?.trim().toLowerCase();
        const legacyChoice = process.env.LLM_PROVIDER?.trim().toLowerCase();
        const primaryName = configuredPrimary || legacyChoice || 'mock';
        const providers: Record<string, LlmProvider> = { avalai, gapgpt, mock };

        if (primaryName === 'mock') {
          logger.log('Using MockLlmProvider (shared AI Gateway is disabled)');
          return mock;
        }

        const primary = resolveProvider(primaryName, providers);
        const configuredSecondary = process.env.AI_PROVIDER_SECONDARY?.trim().toLowerCase();
        const secondaryName =
          configuredSecondary ||
          (configuredPrimary ? (primaryName === 'avalai' ? 'gapgpt' : 'avalai') : '');
        const failoverEnabled =
          (process.env.AI_PROVIDER_FAILOVER_ENABLED ?? 'true').trim().toLowerCase() === 'true';
        const configuredAttempts = Number(process.env.AI_PROVIDER_MAX_ATTEMPTS ?? 2);
        if (!Number.isInteger(configuredAttempts) || configuredAttempts < 1 || configuredAttempts > 2) {
          throw new Error('AI_PROVIDER_MAX_ATTEMPTS must be either 1 or 2');
        }
        if (!failoverEnabled || configuredAttempts < 2 || !secondaryName) {
          logger.log(`Using ${primaryName} without secondary failover`);
          return primary;
        }
        if (secondaryName === primaryName) {
          throw new Error('AI_PROVIDER_SECONDARY must differ from AI_PROVIDER_PRIMARY');
        }
        if (secondaryName === 'mock') {
          throw new Error('MockLlmProvider cannot be configured as a production failover provider');
        }

        const secondary = resolveProvider(secondaryName, providers);
        logger.log(`Using ${primaryName} with ${secondaryName} as failover provider`);
        return new FailoverLlmProvider(primaryName, primary, secondaryName, secondary, true);
      },
      inject: [MockLlmProvider, AvalAiLlmProvider, GapGptLlmProvider, AiGatewayService],
    },
  ],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}
