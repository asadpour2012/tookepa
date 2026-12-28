import { describe, expect, it, vi } from 'vitest';
import { TookepaAiRuntime } from './tookepa-ai.runtime.js';
import { DiscoveryConversationEngine } from './discovery-conversation.engine.js';
import { DiscoveryOrchestrator } from './discovery-orchestrator.js';
import { DiscoverySessionStore } from './discovery-session.store.js';

describe('DiscoveryConversationEngine', () => {
  it('combines the authoritative orchestration result with the internal Tookepa message', async () => {
    const orchestration = {
      state: {
        sessionId: 'session-1',
        stage: 'S1',
        status: 'ACTIVE',
        respondentId: 'user-1',
        subjectId: 'user-1',
        thirdPartyAuthorization: null,
        summaryReview: 'PENDING',
      },
      answers: [],
      summary: null,
      outcome: 'STATE_ADVANCED',
      nextAction: 'ASK_INTENT',
      currentQuestionId: 'Q-INTENT-01',
    };

    const execute = vi.fn().mockReturnValue(orchestration);
    const generate = vi.fn().mockImplementation(
      (value) => new TookepaAiRuntime().generate(value),
    );
    const withTransaction = vi.fn(async (_sessionId: string, operation: () => Promise<unknown>) => operation());

    const engine = new DiscoveryConversationEngine(
      { execute } as unknown as DiscoveryOrchestrator,
      { generate } as unknown as TookepaAiRuntime,
      { withTransaction } as unknown as DiscoverySessionStore,
    );

    const result = await engine.execute({
      type: 'EVENT',
      commandId: 'command-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' },
    });

    expect(withTransaction).toHaveBeenCalledWith('session-1', expect.any(Function), 'fa');
    expect(execute).toHaveBeenCalledOnce();
    expect(generate).toHaveBeenCalledOnce();
    expect(result.state).toEqual(orchestration.state);
    expect(result.assistantMessage).toContain('خودت');
    expect(result.aiEngine).toBe('tookepa');
  });
});