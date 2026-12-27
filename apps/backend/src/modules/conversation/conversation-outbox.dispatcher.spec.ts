import { describe, expect, it, vi } from 'vitest';
import { ConversationOutboxDispatcher } from './conversation-outbox.dispatcher.js';

function setup() {
  const events = [
    {
      id: 'event-1',
      conversationId: 'conversation-1',
      commandId: 'command-1',
      eventType: 'conversation.turn.committed.v1',
      payload: { conversationVersion: 1, commandId: 'command-1' },
      token: 'token-1',
      attempts: 1,
    },
    {
      id: 'event-2',
      conversationId: 'conversation-2',
      commandId: 'command-2',
      eventType: 'conversation.turn.committed.v1',
      payload: { conversationVersion: 2, commandId: 'command-2' },
      token: 'token-2',
      attempts: 2,
    },
  ];
  const store = {
    claimCommittedOutboxEvents: vi.fn().mockResolvedValue(events),
    completeCommittedOutboxEvent: vi.fn().mockResolvedValue(undefined),
    failCommittedOutboxEvent: vi.fn().mockResolvedValue('PENDING'),
  };
  return { dispatcher: new ConversationOutboxDispatcher(store as never), store, events };
}

describe('ConversationOutboxDispatcher', () => {
  it('publishes claimed events and acknowledges only successful deliveries', async () => {
    const { dispatcher, store, events } = setup();
    const publish = vi.fn().mockResolvedValue(undefined);

    await expect(dispatcher.dispatchBatch(publish, 5)).resolves.toEqual({
      claimed: 2,
      completed: 2,
      retried: 0,
      deadLettered: 0,
      leaseLost: 0,
    });
    expect(store.claimCommittedOutboxEvents).toHaveBeenCalledWith(5);
    expect(publish).toHaveBeenNthCalledWith(1, expect.objectContaining({
      id: 'event-1',
      eventType: 'conversation.turn.committed.v1',
      payload: events[0].payload,
    }));
    expect(store.completeCommittedOutboxEvent).toHaveBeenNthCalledWith(1, 'event-1', 'token-1');
    expect(store.completeCommittedOutboxEvent).toHaveBeenNthCalledWith(2, 'event-2', 'token-2');
    expect(store.failCommittedOutboxEvent).not.toHaveBeenCalled();
  });

  it('schedules retry after publisher failure and continues with later events', async () => {
    const { dispatcher, store } = setup();
    const publish = vi.fn()
      .mockRejectedValueOnce(new Error('QUEUE_UNAVAILABLE'))
      .mockResolvedValueOnce(undefined);

    await expect(dispatcher.dispatchBatch(publish)).resolves.toEqual({
      claimed: 2,
      completed: 1,
      retried: 1,
      deadLettered: 0,
      leaseLost: 0,
    });
    expect(store.failCommittedOutboxEvent).toHaveBeenCalledWith(
      'event-1',
      'token-1',
      'QUEUE_UNAVAILABLE',
    );
    expect(store.completeCommittedOutboxEvent).toHaveBeenCalledWith('event-2', 'token-2');
  });

  it('reports dead-letter and lost-lease outcomes without overwriting another worker', async () => {
    const { dispatcher, store } = setup();
    store.failCommittedOutboxEvent
      .mockResolvedValueOnce('FAILED')
      .mockRejectedValueOnce(new Error('CONVERSATION_OUTBOX_LEASE_LOST'));
    const publish = vi.fn().mockRejectedValue(new Error('PUBLISH_FAILED'));

    await expect(dispatcher.dispatchBatch(publish)).resolves.toEqual({
      claimed: 2,
      completed: 0,
      retried: 0,
      deadLettered: 1,
      leaseLost: 1,
    });
  });

  it('does not expose the internal lease token to the publisher', async () => {
    const { dispatcher, events } = setup();
    const publish = vi.fn().mockResolvedValue(undefined);
    await dispatcher.dispatchBatch(publish);
    expect(publish.mock.calls[0][0]).not.toHaveProperty('token');
    expect(JSON.stringify(publish.mock.calls[0][0])).not.toContain(events[0].token);
  });
});
