import { describe, expect, it, vi } from 'vitest';
import { ConversationCore } from './conversation.core.js';
import { InMemoryConversationStore } from './in-memory-conversation.store.js';
import type { ConversationTurnContext } from './conversation.types.js';

function setup() {
  const store = new InMemoryConversationStore();
  const core = new ConversationCore(store);
  const input = {
    conversationId: 'conversation-1',
    commandId: 'command-1',
    actorId: 'actor-1',
    locale: 'fa',
    userMessage: 'سلام',
    attachments: [],
    messageRole: 'USER' as const,
    specialistId: 'general',
  };
  const handler = vi.fn().mockResolvedValue({
    conversationId: 'conversation-1',
    assistantMessage: 'سلام، خوش آمدی',
    route: 'GENERAL',
  });
  return { core, store, input, handler };
}

describe('ConversationCore', () => {
  it('renews the reservation while a handler is still running', async () => {
    const { core, store, input } = setup();
    const renew = vi.spyOn(store, 'renewTurn').mockResolvedValue();
    let release!: () => void;
    let markStarted!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    vi.useFakeTimers();
    try {
      const pending = core.executeTurn(input, async () => {
        markStarted();
        await gate;
        return { conversationId: input.conversationId, assistantMessage: 'completed after heartbeat' };
      });
      await started;
      await vi.advanceTimersByTimeAsync(100_000);
      expect(renew).toHaveBeenCalledWith(
        input.conversationId,
        input.commandId,
        expect.any(String),
        300_000,
      );
      release();
      await expect(pending).resolves.toMatchObject({ assistantMessage: 'completed after heartbeat' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('fails closed if a reservation heartbeat is lost during generation', async () => {
    const { core, store, input } = setup();
    vi.spyOn(store, 'renewTurn').mockRejectedValue(new Error('DATABASE_UNAVAILABLE'));
    let release!: () => void;
    let markStarted!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    vi.useFakeTimers();
    try {
      const pending = core.executeTurn(input, async () => {
        markStarted();
        await gate;
        return { conversationId: input.conversationId, assistantMessage: 'must not commit' };
      });
      await started;
      await vi.advanceTimersByTimeAsync(100_000);
      release();
      await expect(pending).rejects.toThrow('CONVERSATION_COMMAND_RESERVATION_LOST');
      expect(await store.get(input.conversationId)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('executes a turn and commits both messages with a receipt', async () => {
    const { core, store, input, handler } = setup();
    const result = await core.executeTurn(input, handler);
    const aggregate = await store.get(input.conversationId);
    const receipt = await store.getReceipt(input.conversationId, input.commandId);

    expect(result.assistantMessage).toBe('سلام، خوش آمدی');
    expect(aggregate?.messages.map((message) => message.role)).toEqual(['USER', 'ASSISTANT']);
    expect(aggregate?.version).toBe(1);
    expect(receipt?.result).toEqual(result);
  });

  it('persists the resolved specialist instead of the stale requested specialist', async () => {
    const { core, store, input } = setup();
    await core.executeTurn(input, async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'برای این سؤال به کارشناس عمومی پاسخ می‌دهم.',
      expertId: 'general',
      route: 'GENERAL',
    }));
    const aggregate = await store.get(input.conversationId);
    expect(aggregate?.specialistId).toBe('general');
  });

  it('retains the active Discovery specialist while a side question is handled by General', async () => {
    const { core, store, input } = setup();
    await core.executeTurn(input, async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'از علایقت شروع کنیم.',
      expertId: 'discovery-female',
      route: 'DISCOVERY',
    }));
    await core.executeTurn({ ...input, commandId: 'command-2', userMessage: 'قیمت خدمات چیست؟' }, async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'اطلاعات قیمت را توضیح می‌دهم.',
      expertId: 'general',
      route: 'GENERAL',
    }));
    const aggregate = await store.get(input.conversationId);
    expect(aggregate?.specialistId).toBe('general');
    expect(aggregate?.activeDiscoverySpecialistId).toBe('discovery-female');
  });

  it('retains a newly selected Discovery specialist even when the current turn is routed to General', async () => {
    const { core, store, input } = setup();
    await core.executeTurn(input, async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'از علایقت شروع کنیم.',
      expertId: 'discovery-female',
      route: 'DISCOVERY',
    }));
    await core.executeTurn({
      ...input,
      commandId: 'command-2',
      specialistId: 'discovery-male',
      userMessage: 'What is photosynthesis?',
    }, async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'Photosynthesis is...',
      expertId: 'general',
      route: 'GENERAL',
    }));
    const aggregate = await store.get(input.conversationId);
    expect(aggregate?.specialistId).toBe('general');
    expect(aggregate?.activeDiscoverySpecialistId).toBe('discovery-male');
  });

  it('replays an identical command without executing the handler again', async () => {
    const { core, input, handler } = setup();
    const first = await core.executeTurn(input, handler);
    const second = await core.executeTurn(input, handler);
    expect(second).toEqual(first);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('passes the locked conversation snapshot to the handler', async () => {
    const { core, input, handler } = setup();
    await core.executeTurn(input, handler);
    const next = vi.fn(async ({ conversation }: ConversationTurnContext) => ({ conversationId: input.conversationId, assistantMessage: `version-${conversation?.version}` }));
    const result = await core.executeTurn({ ...input, commandId: 'command-2' }, next);
    expect(result.assistantMessage).toBe('version-1');
  });

  it('canonicalizes nested object key order for idempotency fingerprints', async () => {
    const { core, input, handler } = setup();
    await core.executeTurn({ ...input, metadata: { z: 1, a: { y: 2, b: 3 } } }, handler);
    const replay = await core.executeTurn({ ...input, metadata: { a: { b: 3, y: 2 }, z: 1 } }, handler);
    expect(replay.assistantMessage).toBe('سلام، خوش آمدی');
    expect(handler).toHaveBeenCalledOnce();
  });

  it('rejects reuse of an idempotency key with a different payload', async () => {
    const { core, input, handler } = setup();
    await core.executeTurn(input, handler);
    await expect(core.executeTurn({ ...input, userMessage: 'متن متفاوت' }, handler))
      .rejects.toThrow('CONVERSATION_COMMAND_ID_CONFLICT');
    expect(handler).toHaveBeenCalledOnce();
  });

  it('denies receipt replay when another actor does not own the conversation', async () => {
    const { core, input, handler } = setup();
    await core.executeTurn(input, handler);
    await expect(core.executeTurn({
      ...input,
      actorId: 'actor-2',
    }, handler)).rejects.toThrow('CONVERSATION_ACCESS_DENIED');
    expect(handler).toHaveBeenCalledOnce();
  });

  it('denies access when another actor tries to use the conversation', async () => {
    const { core, input, handler } = setup();
    await core.executeTurn(input, handler);
    await expect(core.executeTurn({ ...input, commandId: 'command-2', actorId: 'actor-2' }, handler))
      .rejects.toThrow('CONVERSATION_ACCESS_DENIED');
  });

  it('does not commit a turn when the handler fails', async () => {
    const { core, store, input } = setup();
    const handler = vi.fn().mockRejectedValue(new Error('DOMAIN_EXECUTION_FAILED'));
    await expect(core.executeTurn(input, handler)).rejects.toThrow('DOMAIN_EXECUTION_FAILED');
    expect(await store.get(input.conversationId)).toBeNull();
    expect(await store.getReceipt(input.conversationId, input.commandId)).toBeNull();
  });

  it('uses the store reservation to serialize different core instances', async () => {
    const store = new InMemoryConversationStore();
    const firstCore = new ConversationCore(store);
    const secondCore = new ConversationCore(store);
    const input = {
      conversationId: 'shared-conversation',
      commandId: 'command-1',
      actorId: 'actor-1',
      locale: 'fa',
      userMessage: 'سلام',
      attachments: [],
      specialistId: 'general',
    };
    let release!: () => void;
    let markStarted!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    const firstHandler = vi.fn(async () => {
      markStarted();
      await gate;
      return { conversationId: input.conversationId, assistantMessage: 'first' };
    });
    const secondHandler = vi.fn(async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'second',
    }));

    const first = firstCore.executeTurn(input, firstHandler);
    await started;
    await expect(secondCore.executeTurn({
      ...input,
      commandId: 'command-2',
      userMessage: 'پیام دوم',
    }, secondHandler)).rejects.toThrow('CONVERSATION_COMMAND_IN_PROGRESS');
    expect(secondHandler).not.toHaveBeenCalled();
    release();
    await first;
    const replay = await secondCore.executeTurn(input, firstHandler);
    expect(replay.assistantMessage).toBe('first');
    expect(firstHandler).toHaveBeenCalledOnce();
  });

  it('serializes concurrent commands for the same conversation', async () => {
    const { core, store, input } = setup();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const firstHandler = vi.fn(async () => {
      await gate;
      return { conversationId: input.conversationId, assistantMessage: 'first' };
    });
    const secondHandler = vi.fn(async () => ({
      conversationId: input.conversationId,
      assistantMessage: 'second',
    }));

    const first = core.executeTurn(input, firstHandler);
    const second = core.executeTurn({ ...input, commandId: 'command-2' }, secondHandler);
    await Promise.resolve();
    expect(secondHandler).not.toHaveBeenCalled();
    release();
    await Promise.all([first, second]);

    const aggregate = await store.get(input.conversationId);
    expect(aggregate?.version).toBe(2);
    expect(aggregate?.messages).toHaveLength(4);
  });

  it('rejects an empty actor identity before invoking the handler', async () => {
    const { core, input, handler } = setup();
    await expect(core.executeTurn({ ...input, actorId: '' }, handler))
      .rejects.toThrow('CONVERSATION_ACTOR_REQUIRED');
    expect(handler).not.toHaveBeenCalled();
  });
});
