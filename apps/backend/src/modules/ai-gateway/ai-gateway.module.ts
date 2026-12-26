import { Module } from '@nestjs/common';
import type { AiProviderAdapter } from './ai-gateway.contracts.js';
import { loadAiGatewayConfiguration } from './ai-gateway.config.js';
import { AiCapabilityRouter } from './ai-capability.router.js';
import { AiProviderCircuitBreaker } from './ai-provider-circuit-breaker.js';
import { AiGatewayService } from './ai-gateway.service.js';
import { OpenAiCompatibleProvider } from './openai-compatible.provider.js';

const configuration = loadAiGatewayConfiguration();
const avalai = new OpenAiCompatibleProvider('avalai', configuration.providers.avalai, configuration.requestTimeoutMs);
const gapgpt = new OpenAiCompatibleProvider('gapgpt', configuration.providers.gapgpt, configuration.requestTimeoutMs);

@Module({
  providers: [
    { provide: 'AI_GATEWAY_CONFIGURATION', useValue: configuration },
    { provide: 'AI_PROVIDER_AVALAI', useValue: avalai },
    { provide: 'AI_PROVIDER_GAPGPT', useValue: gapgpt },
    {
      provide: AiCapabilityRouter,
      useFactory: () => new AiCapabilityRouter(configuration),
    },
    {
      provide: AiProviderCircuitBreaker,
      useFactory: () => new AiProviderCircuitBreaker(
        configuration.circuitFailureThreshold,
        configuration.circuitResetMs,
      ),
    },
    {
      provide: AiGatewayService,
      useFactory: (
        router: AiCapabilityRouter,
        circuit: AiProviderCircuitBreaker,
        primary: AiProviderAdapter,
        secondary: AiProviderAdapter,
      ) => new AiGatewayService(configuration, router, circuit, primary, secondary),
      inject: [AiCapabilityRouter, AiProviderCircuitBreaker, 'AI_PROVIDER_AVALAI', 'AI_PROVIDER_GAPGPT'],
    },
  ],
  exports: [AiGatewayService],
})
export class AiGatewayModule {}
