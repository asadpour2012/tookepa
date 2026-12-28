import { describe, expect, it, vi } from 'vitest';
import { DiscoveryController } from './discovery.controller.js';
import { DiscoveryConversationEngine } from './domain/discovery-conversation.engine.js';
import { DiscoverySessionStore } from './domain/discovery-session.store.js';

function setup() {
  const execute = vi.fn().mockResolvedValue({
    state: {
      sessionId: 'session-from-engine',
      stage: 'S1',
      status: 'ACTIVE',
      respondentId: 'account-1',
      subjectId: null,
      thirdPartyAuthorization: null,
      summaryReview: 'PENDING',
    },
    answers: [],
    summary: null,
    outcome: 'SESSION_STARTED',
    nextAction: 'INTRODUCE',
    currentQuestionId: null,
    assistantMessage: 'سلام',
    aiEngine: 'tookepa',
    generationMode: 'controlled-template',
  });

  const load = vi.fn().mockResolvedValue(null);

  const controller = new DiscoveryController(
    { execute } as unknown as DiscoveryConversationEngine,
    { load } as unknown as DiscoverySessionStore,
  );

  const request = {
    user: {
      userId: 'account-1',
      phone: '0000000000',
      role: 'USER',
    },
  };

  return { controller, execute, load, request };
}

describe('DiscoveryController', () => {
  it('creates a session using the authenticated actor, not a body identity', async () => {
    const { controller, execute, request } = setup();

    const result = await controller.start(request as never, {
      commandId: 'command-start-1',
      locale: 'fa',
    });

    expect(execute).toHaveBeenCalledOnce();
    const command = execute.mock.calls[0][0];

    expect(command.type).toBe('START');
    expect(command.actorId).toBe('account-1');
    expect(command.input.respondentId).toBe('account-1');
    expect(command.input.sessionId).toEqual(expect.any(String));
    expect(result.sessionId).toEqual(command.input.sessionId);
  });

  it('rejects attempts to provide actor identity in the request body', async () => {
    const { controller, request } = setup();

    await expect(
      controller.start(request as never, {
        commandId: 'command-start-2',
        actorId: 'another-account',
      }),
    ).rejects.toThrow('DISCOVERY_UNEXPECTED_INPUT_FIELD');
  });

  it('routes events with the authenticated actor and validated event payload', async () => {
    const { controller, execute, request } = setup();

    await controller.sendEvent(request as never, 'session-1', {
      commandId: 'command-event-1',
      locale: 'en',
      event: { type: 'ANSWER', value: 'I enjoy science' },
    });

    const command = execute.mock.calls[0][0];
    expect(command.type).toBe('EVENT');
    expect(command.actorId).toBe('account-1');
    expect(command.sessionId).toBe('session-1');
    expect(command.event).toEqual({
      type: 'ANSWER',
      value: 'I enjoy science',
    });
    expect(execute.mock.calls[0][1]).toBe('en');
  });

  it('rejects unsupported event types before reaching the engine', async () => {
    const { controller, execute, request } = setup();

    await expect(
      controller.sendEvent(request as never, 'session-1', {
        commandId: 'command-event-2',
        event: { type: 'EXECUTE_ARBITRARY_ACTION' },
      }),
    ).rejects.toThrow('DISCOVERY_EVENT_NOT_SUPPORTED');

    expect(execute).not.toHaveBeenCalled();
  });

  it('returns a session only to its authenticated respondent', async () => {
    const { controller, load, request } = setup();
    load.mockResolvedValue({
      state: {
        sessionId: 'session-1',
        respondentId: 'account-1',
      },
      answers: [],
    });

    await expect(controller.getSession(request as never, 'session-1'))
      .resolves.toMatchObject({ state: { sessionId: 'session-1' } });
  });

  it('denies access to another respondent session', async () => {
    const { controller, load, request } = setup();
    load.mockResolvedValue({
      state: {
        sessionId: 'session-2',
        respondentId: 'another-account',
      },
      answers: [],
    });

    await expect(controller.getSession(request as never, 'session-2'))
      .rejects.toThrow('DISCOVERY_ACTOR_NOT_AUTHORIZED');
  });
});