import { describe, expect, it, vi } from 'vitest';
import { AssistantController } from './assistant.controller.js';

function createController() {
  const route = vi.fn((_message, _locale, conversationId, expertId, attachments) => ({
    conversationId,
    conversationKind: 'EXPERT',
    route: 'GENERAL',
    expertId,
    expert: 'کارشناس عمومی توکپا',
    assistantMessage: 'سلام',
    sender: { type: 'USER', id: null },
    recipient: { type: 'EXPERT', id: expertId },
    attachments,
    engine: 'tookepa',
    generationMode: 'controlled-template',
  }));
  const executeTurn = vi.fn(async (_input, handler) => handler());
  const controller = new AssistantController(
    { route } as never,
    { get: vi.fn(), save: vi.fn() } as never,
    { executeTurn } as never,
    { execute: vi.fn() } as never,
  );
  return { controller, route, executeTurn };
}

describe('AssistantController', () => {
  it('uses the authenticated JWT identity as the conversation actor', async () => {
    const { controller, executeTurn } = createController();
    await controller.chat(
      { message: 'Hello', conversationId: 'conversation-auth' },
      { user: { userId: 'account-1' } },
    );
    expect(executeTurn.mock.calls[0][0].actorId).toBe('account-1');
  });

  it('scopes guest identity to the conversation capability', async () => {
    const { controller, executeTurn } = createController();
    await controller.chat({ message: 'Hello', conversationId: 'guest-1' }, {});
    expect(executeTurn.mock.calls[0][0].actorId).toBe('guest:guest-1');
  });

  it('rejects an actor identity supplied in the request body', async () => {
    const { controller, executeTurn } = createController();
    await expect(controller.chat({
      message: 'Hello',
      conversationId: 'guest-conversation-2',
      actorId: 'forged-user',
    }, {})).rejects.toThrow('ASSISTANT_UNKNOWN_REQUEST_FIELD');
    expect(executeTurn).not.toHaveBeenCalled();
  });

  it('rejects an invalid idempotency key', async () => {
    const { controller, executeTurn } = createController();
    await expect(controller.chat(
      { message: 'Hello', conversationId: 'conversation-1' },
      {},
      '   ',
    )).rejects.toThrow('ASSISTANT_INVALID_IDEMPOTENCY_KEY');
    expect(executeTurn).not.toHaveBeenCalled();
  });
});
