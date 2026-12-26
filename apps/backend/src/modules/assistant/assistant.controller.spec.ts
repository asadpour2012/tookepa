import { describe, expect, it, vi } from 'vitest';
import { AssistantController } from './assistant.controller.js';
import type { AssistantRoutingService } from './assistant-routing.service.js';
import type { AssistantMediaStore } from './assistant-media.store.js';
import type { ConversationCore } from '../conversation/conversation.core.js';

describe('AssistantController conversation integration', () => {
  function createController() {
    const turn = {
      conversationId: 'conversation-123',
      conversationKind: 'EXPERT' as const,
      route: 'GENERAL' as const,
      expertId: 'general' as const,
      expert: 'General Expert',
      assistantMessage: 'Test response',
      sender: { type: 'USER' as const, id: null },
      recipient: { type: 'EXPERT' as const, id: 'general' as const },
      attachments: [],
      engine: 'tookepa' as const,
      generationMode: 'controlled-template' as const,
    };

    const route = vi.fn(() => turn);
    const executeTurn = vi.fn(
      async (
        _input: unknown,
        execute: () => unknown | Promise<unknown>,
      ) => execute(),
    );

    const controller = new AssistantController(
      { route } as unknown as AssistantRoutingService,
      {} as AssistantMediaStore,
      { executeTurn } as unknown as ConversationCore,
    );

    return { controller, route, executeTurn, turn };
  }

  it('uses the authenticated JWT identity as the conversation actor', async () => {
    const { controller, executeTurn, turn } = createController();

    const result = await controller.chat(
      { message: 'Hello', conversationId: 'conversation-123' },
      { user: { userId: 'trusted-user-1' } },
      'request-001',
    );

    expect(result).toEqual(turn);
    expect(executeTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        conversationId: 'conversation-123',
        commandId: 'request-001',
        actorId: 'trusted-user-1',
        userMessage: 'Hello',
        messageRole: 'USER',
      }),
      expect.any(Function),
    );
  });

  it('uses a conversation-scoped guest actor when no JWT identity exists', async () => {
    const { controller, executeTurn } = createController();

    await controller.chat(
      { message: 'Hello', conversationId: 'guest-conversation-1' },
      {},
    );

    expect(executeTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        conversationId: 'guest-conversation-1',
        actorId: 'guest:guest-conversation-1',
      }),
      expect.any(Function),
    );
  });

  it('rejects an actor identity supplied in the request body', async () => {
    const { controller, executeTurn } = createController();

    await expect(
      controller.chat(
        {
          message: 'Hello',
          conversationId: 'guest-conversation-2',
          actorId: 'forged-user',
        },
        {},
      ),
    ).rejects.toThrow('ASSISTANT_UNKNOWN_REQUEST_FIELD');

    expect(executeTurn).not.toHaveBeenCalled();
  });

  it('rejects an invalid idempotency key', async () => {
    const { controller, executeTurn } = createController();

    await expect(
      controller.chat(
        { message: 'Hello', conversationId: 'conversation-123' },
        {},
        ' ',
      ),
    ).rejects.toThrow('ASSISTANT_INVALID_IDEMPOTENCY_KEY');

    expect(executeTurn).not.toHaveBeenCalled();
  });
});