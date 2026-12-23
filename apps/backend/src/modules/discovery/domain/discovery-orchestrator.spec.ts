import { describe, expect, it } from 'vitest';
import { DiscoveryContextManager } from './discovery-context-manager.js';
import { DiscoveryDialogueManager } from './discovery-dialogue-manager.js';
import { DiscoveryOrchestrator } from './discovery-orchestrator.js';
import { DiscoverySessionRepository } from './discovery-session.repository.js';
import { DiscoveryStateMachine } from './discovery-state-machine.js';
import type { DiscoveryOrchestratorCommand } from './discovery-orchestrator.js';

function setup() {
  const stateMachine = new DiscoveryStateMachine();
  const repository = new DiscoverySessionRepository();
  const dialogue = new DiscoveryDialogueManager();
  const context = new DiscoveryContextManager(dialogue);
  const orchestrator = new DiscoveryOrchestrator(
    stateMachine,
    repository,
    dialogue,
    context,
  );
  return { orchestrator, repository };
}

function start(
  orchestrator: DiscoveryOrchestrator,
  sessionId = 'session-1',
  actorId = 'user-1',
  subjectId = actorId,
) {
  return orchestrator.execute({
    type: 'START',
    commandId: 'start-1',
    actorId,
    input: { sessionId, respondentId: actorId, subjectId },
  });
}

function event(
  orchestrator: DiscoveryOrchestrator,
  payload: Extract<DiscoveryOrchestratorCommand, { type: 'EVENT' }>,
) {
  return orchestrator.execute(payload);
}

describe('DiscoveryOrchestrator behavioral command boundary', () => {
  it('creates server state and returns the first dialogue action', () => {
    const { orchestrator } = setup();
    const result = start(orchestrator);

    expect(result.state.stage).toBe('S0');
    expect(result.nextAction).toBe('INTRODUCE');
    expect(result.currentQuestionId).toBeNull();
  });

  it('does not accept caller-supplied session state and enforces respondent ownership', () => {
    const { orchestrator } = setup();
    start(orchestrator);

    expect(() =>
      event(orchestrator, {
        type: 'EVENT',
        commandId: 'cmd-1',
        actorId: 'intruder',
        sessionId: 'session-1',
        event: { type: 'CONTINUE' },
      }),
    ).toThrowError('عامل درخواست‌کننده پاسخ‌دهنده این جلسه نیست.');
  });

  it('replays an idempotent command without applying it twice', () => {
    const { orchestrator, repository } = setup();
    start(orchestrator);

    const command = {
      type: 'EVENT' as const,
      commandId: 'continue-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' as const },
    };

    const first = orchestrator.execute(command);
    const second = orchestrator.execute(command);

    expect(first.state.stage).toBe('S1');
    expect(second.state.stage).toBe('S1');
    expect(repository.get('session-1')?.state.stage).toBe('S1');
  });

  it('rejects reuse of a command id with a different payload', () => {
    const { orchestrator } = setup();
    start(orchestrator);
    orchestrator.execute({
      type: 'EVENT',
      commandId: 'same-id',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' },
    });

    expect(() =>
      orchestrator.execute({
        type: 'EVENT',
        commandId: 'same-id',
        actorId: 'user-1',
        sessionId: 'session-1',
        event: { type: 'PAUSE' },
      }),
    ).toThrowError('شناسه فرمان قبلاً با محتوای متفاوت استفاده شده است.');
  });

  it('records self-reported answers with revision provenance', () => {
    const { orchestrator } = setup();
    start(orchestrator);
    orchestrator.execute({
      type: 'EVENT',
      commandId: 'continue-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' },
    });

    const result = orchestrator.execute({
      type: 'EVENT',
      commandId: 'intent-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'ANSWER', value: 'شناخت علاقه‌ها' },
    });

    expect(result.answers).toHaveLength(1);
    expect(result.answers[0]).toMatchObject({
      questionId: 'Q-INTENT-01',
      status: 'ANSWERED',
      sourceType: 'SELF_REPORTED',
      respondentId: 'user-1',
      subjectId: 'user-1',
      revision: 1,
      supersedesId: null,
    });
    expect(result.state.stage).toBe('S3');
  });

  it('preserves proxy provenance and keeps the third-party gate closed', () => {
    const { orchestrator } = setup();
    start(orchestrator, 'proxy-session', 'parent-1', 'child-1');
    orchestrator.execute({
      type: 'EVENT',
      commandId: 'continue-proxy',
      actorId: 'parent-1',
      sessionId: 'proxy-session',
      event: { type: 'CONTINUE' },
    });

    const result = orchestrator.execute({
      type: 'EVENT',
      commandId: 'intent-proxy',
      actorId: 'parent-1',
      sessionId: 'proxy-session',
      event: { type: 'ANSWER', value: 'شناخت مسیر تحصیلی' },
    });

    expect(result.answers[0].sourceType).toBe('PROXY_REPORTED');
    expect(result.state.stage).toBe('S2');
    expect(result.nextAction).toBe('IDENTIFY_SUBJECT_AND_RESPONDENT');
  });

  it('supports pause and resume without confusing them with question skip', () => {
    const { orchestrator } = setup();
    start(orchestrator);

    const paused = orchestrator.execute({
      type: 'EVENT',
      commandId: 'pause-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'PAUSE' },
    });
    expect(paused.state.status).toBe('PAUSED');
    expect(paused.nextAction).toBe('RESUME');

    const resumed = orchestrator.execute({
      type: 'EVENT',
      commandId: 'resume-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'RESUME' },
    });
    expect(resumed.state.status).toBe('ACTIVE');
    expect(resumed.nextAction).toBe('INTRODUCE');
    expect(resumed.answers).toHaveLength(0);
  });

  it('requires explicit summary confirmation before moving to S8', () => {
    const { orchestrator } = setup();
    start(orchestrator);
    const steps = [
      { commandId: 'c1', event: { type: 'CONTINUE' } },
      { commandId: 'a1', event: { type: 'ANSWER', value: 'هدف' } },
      { commandId: 'a2', event: { type: 'ANSWER', value: 'وضعیت' } },
      { commandId: 'a3', event: { type: 'ANSWER', value: ['مطالعه'] } },
      { commandId: 'a4', event: { type: 'ANSWER', value: 'حل مسئله' } },
      { commandId: 'a5', event: { type: 'ANSWER', value: 'پیشرفت' } },
    ];

    for (const step of steps) {
      orchestrator.execute({
        type: 'EVENT',
        commandId: step.commandId,
        actorId: 'user-1',
        sessionId: 'session-1',
        event: step.event as any,
      });
    }

    const reviewed = orchestrator.execute({
      type: 'EVENT',
      commandId: 'review-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'REVIEW_SUMMARY', review: 'CONFIRMED' },
    });

    expect(reviewed.state.stage).toBe('S8');
    expect(reviewed.nextAction).toBe('PRESENT_INITIAL_OUTPUT');
  });
});