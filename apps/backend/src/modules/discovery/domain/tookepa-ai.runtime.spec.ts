import { describe, expect, it, vi } from 'vitest';
import { TookepaAiRuntime } from './tookepa-ai.runtime.js';
import type { DiscoveryOrchestrationResult } from './discovery-orchestrator.js';

function result(
  nextAction: string,
): DiscoveryOrchestrationResult {
  return {
    state: {
      sessionId: 'session-1',
      stage: 'S1',
      status: 'ACTIVE',
      respondentId: 'account-1',
      subjectId: 'subject-1',
      thirdPartyAuthorization: null,
      summaryReview: 'PENDING',
    },
    answers: [],
    summary: null,
    outcome: 'STATE_ADVANCED',
    nextAction: nextAction as DiscoveryOrchestrationResult['nextAction'],
    currentQuestionId: null,
  };
}

describe('TookepaAiRuntime', () => {
  it('generates the initial greeting internally', () => {
    const runtime = new TookepaAiRuntime();
    const turn = runtime.generate(result('INTRODUCE'));

    expect(turn.engine).toBe('tookepa');
    expect(turn.generationMode).toBe('controlled-template');
    expect(turn.message).toContain('توکپا');
  });

  it.each(['fa', 'en', 'ar', 'zh'] as const)(
    'supports the %s locale without an external provider',
    (locale) => {
      const runtime = new TookepaAiRuntime();
      const turn = runtime.generate(result('ASK_INTENT'), locale);

      expect(turn.message.length).toBeGreaterThan(10);
      expect(turn.engine).toBe('tookepa');
    },
  );

  it('maps supported actions to controlled messages', () => {
    const runtime = new TookepaAiRuntime();

    for (const action of [
      'ASK_INTENT',
      'IDENTIFY_SUBJECT_AND_RESPONDENT',
      'ASK_CURRENT_SITUATION',
      'ASK_INTERESTS',
      'ASK_STRENGTHS',
      'ASK_GOAL_OR_PRIORITY',
    ]) {
      expect(runtime.generate(result(action)).message.length).toBeGreaterThan(10);
    }
  });

  it('rejects actions that are not owned by the dialogue runtime', () => {
    const runtime = new TookepaAiRuntime();

    expect(() =>
      runtime.generate(result('NOT_A_REAL_ACTION')),
    ).toThrow('DISCOVERY_AI_ACTION_NOT_SUPPORTED');
  });

  it('does not make network requests', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const runtime = new TookepaAiRuntime();
    runtime.generate(result('ASK_INTENT'));

    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});