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
  return { orchestrator, repository, context, dialogue };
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

  it('enforces respondent ownership at the command boundary', () => {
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
    ).toThrowError('DISCOVERY_ACTOR_NOT_AUTHORIZED');
  });

  it('checks respondent ownership before replaying a stored command receipt', () => {
    const { orchestrator } = setup();
    start(orchestrator);
    const command = {
      type: 'EVENT' as const,
      commandId: 'private-command',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' as const },
    };
    orchestrator.execute(command);

    expect(() => orchestrator.execute({
      ...command,
      actorId: 'intruder',
    })).toThrowError('DISCOVERY_ACTOR_NOT_AUTHORIZED');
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
    ).toThrowError('DISCOVERY_COMMAND_ID_CONFLICT');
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
      validity: 'CURRENT',
    });
    expect(result.state.stage).toBe('S3');
  });

  it('does not infer profile self-reporting from equal Account and Subject identifiers', () => {
    const { orchestrator } = setup();
    start(orchestrator);

    orchestrator.execute({
      type: 'EVENT',
      commandId: 'continue-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' },
    });

    orchestrator.execute({
      type: 'EVENT',
      commandId: 'intent-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'ANSWER', value: 'شناخت مسیر' },
    });

    const result = orchestrator.execute({
      type: 'EVENT',
      commandId: 'context-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'ANSWER', value: 'شرایط فعلی' },
    });

    expect(result.answers[1]).toMatchObject({
      questionId: 'Q-CONTEXT-01',
      subjectId: 'user-1',
      actorId: 'user-1',
      contributorId: null,
      sourceType: 'UNKNOWN',
    });
  });

  it('does not infer proxy attribution merely because Actor and Subject IDs differ', () => {
    const { context, dialogue } = setup();

    const aggregate = {
      state: {
        sessionId: 'proxy-session',
        stage: 'S3',
        status: 'ACTIVE',
        respondentId: 'parent-1',
        subjectId: 'child-1',
        thirdPartyAuthorization: null,
        summaryReview: 'PENDING',
      },
      answers: [],
      clarificationCount: 0,
      summary: null,
    } as const;

    const result = context.record(
      aggregate,
      {
        commandId: 'context-proxy',
        actorId: 'parent-1',
        status: 'ANSWERED',
        value: 'شرایط فعلی',
      },
    );

    expect(result.answers[0]).toMatchObject({
      questionId: 'Q-CONTEXT-01',
      subjectId: 'child-1',
      actorId: 'parent-1',
      contributorId: null,
      sourceType: 'UNKNOWN',
    });
  });

  it('keeps respondent intent self-reported while blocking third-party discovery', () => {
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
      event: { type: 'ANSWER', value: 'شناخت مسیر تحصیلی فرزندم' },
    });

    expect(result.answers[0]).toMatchObject({
      questionId: 'Q-INTENT-01',
      sourceType: 'SELF_REPORTED',
      respondentId: 'parent-1',
      subjectId: 'parent-1',
    });
    expect(result.state.stage).toBe('S2');
    expect(result.nextAction).toBe('NONE');

    expect(() =>
      orchestrator.execute({
        type: 'EVENT',
        commandId: 'blocked-subject',
        actorId: 'parent-1',
        sessionId: 'proxy-session',
        event: { type: 'SET_SUBJECT', subjectId: 'child-1' },
      }),
    ).toThrowError('DISCOVERY_THIRD_PARTY_GATE_CLOSED');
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

  it('limits clarification requests to two per session', () => {
    const { orchestrator } = setup();
    start(orchestrator);

    orchestrator.execute({
      type: 'EVENT',
      commandId: 'continue-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' },
    });

    orchestrator.execute({
      type: 'EVENT',
      commandId: 'clarify-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'NEEDS_CLARIFICATION' },
    });

    orchestrator.execute({
      type: 'EVENT',
      commandId: 'clarify-2',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'NEEDS_CLARIFICATION' },
    });

    expect(() =>
      orchestrator.execute({
        type: 'EVENT',
        commandId: 'clarify-3',
        actorId: 'user-1',
        sessionId: 'session-1',
        event: { type: 'NEEDS_CLARIFICATION' },
      }),
    ).toThrowError('DISCOVERY_CLARIFICATION_LIMIT_REACHED');
  });

  it('requires all five summary sections to be confirmed before moving to S8', () => {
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

    const sections = [
      'OVERVIEW',
      'INTERESTS',
      'STRENGTHS',
      'GOAL',
      'NEXT_STEP',
    ] as const;

    const submitted = orchestrator.execute({
      type: 'EVENT',
      commandId: 'summary-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: {
        type: 'SUBMIT_SUMMARY_REVISION',
        revisionId: 'summary-rev-1',
      },
    });

    expect(submitted.state.stage).toBe('S7');
    expect(submitted.summary?.revisionId).toBe('summary-rev-1');

    for (const [index, sectionId] of sections.entries()) {
      const reviewed = orchestrator.execute({
        type: 'EVENT',
        commandId: `section-${index + 1}`,
        actorId: 'user-1',
        sessionId: 'session-1',
        event: {
          type: 'REVIEW_SUMMARY_SECTION',
          revisionId: 'summary-rev-1',
          sectionId,
          decision: 'CONFIRMED',
        },
      });

      expect(reviewed.state.stage).toBe('S7');
    }

    const ready = orchestrator.execute({
      type: 'EVENT',
      commandId: 'continue-final',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: { type: 'CONTINUE' },
    });

    expect(ready.state.stage).toBe('S8');
    expect(ready.state.summaryReview).toBe('CONFIRMED');
    expect(ready.nextAction).toBe('PRESENT_INITIAL_OUTPUT');
  });

  it('requires a new summary revision after any section is rejected', () => {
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

    orchestrator.execute({
      type: 'EVENT',
      commandId: 'summary-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: {
        type: 'SUBMIT_SUMMARY_REVISION',
        revisionId: 'summary-rev-1',
      },
    });

    const rejected = orchestrator.execute({
      type: 'EVENT',
      commandId: 'reject-1',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: {
        type: 'REVIEW_SUMMARY_SECTION',
        revisionId: 'summary-rev-1',
        sectionId: 'GOAL',
        decision: 'REJECTED',
      },
    });

    expect(rejected.summary?.requiresRevision).toBe(true);
    expect(rejected.state.summaryReview).toBe('REJECTED');

    const revised = orchestrator.execute({
      type: 'EVENT',
      commandId: 'summary-2',
      actorId: 'user-1',
      sessionId: 'session-1',
      event: {
        type: 'SUBMIT_SUMMARY_REVISION',
        revisionId: 'summary-rev-2',
      },
    });

    expect(revised.summary?.revisionId).toBe('summary-rev-2');
    expect(revised.summary?.requiresRevision).toBe(false);
    expect(revised.summary?.sections.GOAL).toBe('PENDING');
  });
});