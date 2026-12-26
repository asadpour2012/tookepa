import { Module } from '@nestjs/common';
import type { AiProviderAdapter } from './ai-gateway.contracts.js';
import { loadAiGatewayConfiguration } from './ai-gateway.config.js';
import { AiCapabilityRouter } from './ai-capability.router.js';
import { AiProviderCircuitBreaker } from './ai-provider-circuit-breaker.js';
import { AiGatewayService } from './ai-gateway.service.js';
import { AiProviderRegistry } from './ai-provider.registry.js';
import { AiProviderRateLimiter } from './ai-provider-rate-limiter.js';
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
      provide: AiProviderRegistry,
      useFactory: () => new AiProviderRegistry(avalai, gapgpt),
    },
    {
      provide: AiProviderRateLimiter,
      useFactory: () => new AiProviderRateLimiter(
        configuration.maxConcurrentRequests,
        configuration.maxRequestsPerMinute,
      ),
    },
    {
      provide: AiGatewayService,
      useFactory: (
        router: AiCapabilityRouter,
        circuit: AiProviderCircuitBreaker,
        registry: AiProviderRegistry,
        rateLimiter: AiProviderRateLimiter,
      ) => new AiGatewayService(configuration, router, circuit, registry, rateLimiter),
      inject: [AiCapabilityRouter, AiProviderCircuitBreaker, AiProviderRegistry, AiProviderRateLimiter],
    },
  ],
  exports: [AiGatewayService],
})
export class AiGatewayModule {}
