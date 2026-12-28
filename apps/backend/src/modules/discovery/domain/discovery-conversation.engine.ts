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
import { DiscoverySessionStore } from './discovery-session.store.js';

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
    private readonly sessions: DiscoverySessionStore,
  ) {}

  async execute(
    command: DiscoveryOrchestratorCommand,
    locale: DiscoveryLocale = 'fa',
  ): Promise<DiscoveryConversationTurn> {
    const sessionId =
      command.type === 'START' ? command.input.sessionId : command.sessionId;

    return this.sessions.withTransaction(sessionId, async () => {
      // The Orchestrator owns state transitions. The store transaction keeps
      // the state update and its command receipt in one isolated unit of work.
      const orchestration = this.orchestrator.execute(command);
      const turn = this.runtime.generate(orchestration, locale);
      return {
        ...orchestration,
        assistantMessage: turn.message,
        aiEngine: turn.engine,
        generationMode: turn.generationMode,
      };
    }, locale);
  }
}