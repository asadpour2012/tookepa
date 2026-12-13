import { Module, Logger } from '@nestjs/common';
import { MockLlmProvider } from './mock-llm.provider.js';
import { AvalAiLlmProvider } from './avalai-llm.provider.js';
import { LLM_PROVIDER } from './llm.provider.js';
import type { LlmProvider } from './llm.provider.js';

/**
 * انتخاب provider بر اساس env (تصمیم ۱۹ — لایه انتزاعی قابل سوئیچ).
 * پیش‌فرض: mock (dev). production: avalai.
 * هرگز کد را به یک واسط گره نزن (خط قرمز ۲۱).
 */
@Module({
  providers: [
    MockLlmProvider,
    AvalAiLlmProvider,
    {
      provide: LLM_PROVIDER,
      useFactory: (mock: MockLlmProvider, avalai: AvalAiLlmProvider): LlmProvider => {
        const choice = (process.env.LLM_PROVIDER ?? 'mock').toLowerCase();
        const logger = new Logger('LlmModule');
        if (choice === 'avalai') {
          logger.log('LLM_PROVIDER=avalai — using AvalAiLlmProvider');
          return avalai;
        }
        logger.log('LLM_PROVIDER=mock — using MockLlmProvider (dev)');
        return mock;
      },
      inject: [MockLlmProvider, AvalAiLlmProvider],
    },
  ],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}