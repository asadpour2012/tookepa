import { Injectable } from '@nestjs/common';
import {
  DiscoveryOrchestrator,
  type DiscoveryOrchestratorCommand,
  type DiscoveryOrchestrationResult,
} from './discovery-orchestrator.js';
import {
  TookepaAiRuntime,
  type DiscoveryLocale,
} from './tookepa-ai.runtime.js';

export interface DiscoveryConversationTurn
  extends DiscoveryOrchestrationResult {
  assistantMessage: string;
  aiEngine: 'tookepa';
  generationMode: 'controlled-template';
}

@Injectable()
export class DiscoveryConversationEngine {
  constructor(
    private readonly orchestrator: DiscoveryOrchestrator,
    private readonly runtime: TookepaAiRuntime,
  ) {}

  async execute(
    command: DiscoveryOrchestratorCommand,
    locale: DiscoveryLocale = 'fa',
  ): Promise<DiscoveryConversationTurn> {
    // The Orchestrator owns state transitions.
    // Tookepa's internal runtime only generates the assistant message.
    const orchestration = this.orchestrator.execute(command);
    const turn = this.runtime.generate(orchestration, locale);

    return {
      ...orchestration,
      assistantMessage: turn.message,
      aiEngine: turn.engine,
      generationMode: turn.generationMode,
    };
  }
}