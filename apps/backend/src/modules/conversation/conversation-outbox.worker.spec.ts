import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type ConversationOutboxDispatchResult,
  type ConversationOutboxPublisher,
} from './conversation-outbox.dispatcher.js';
import { ConversationOutboxWorker } from './conversation-outbox.worker.js';

const emptyResult: ConversationOutboxDispatchResult = {
  claimed: 0,
  completed: 0,
  retried: 0,
  deadLettered: 0,
  leaseLost: 0,
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('ConversationOutboxWorker', () => {
  it('remains stopped unless explicitly enabled', () => {
    vi.stubEnv('CONVERSATION_OUTBOX_WORKER_ENABLED', 'false');
    const dispatcher = { dispatchBatch: vi.fn().mockResolvedValue(emptyResult) };
    const worker = new ConversationOutboxWorker(
      dispatcher as never,
      vi.fn() as ConversationOutboxPublisher,
    );

    worker.onModuleInit();

    expect(dispatcher.dispatchBatch).not.toHaveBeenCalled();
    expect(worker.snapshot()).toMatchObject({ enabled: false, running: false, batches: 0 });
  });

  it('requires an explicitly registered publisher before starting', () => {
    vi.stubEnv('CONVERSATION_OUTBOX_WORKER_ENABLED', 'true');
    const worker = new ConversationOutboxWorker(
      { dispatchBatch: vi.fn() } as never,
    );

    expect(() => worker.onModuleInit()).toThrow('CONVERSATION_OUTBOX_PUBLISHER_REQUIRED');
  });

  it('dispatches one bounded batch and records aggregate operational counters', async () => {
    vi.stubEnv('CONVERSATION_OUTBOX_BATCH_SIZE', '7');
    const result = {
      claimed: 5,
      completed: 3,
      retried: 1,
      deadLettered: 1,
      leaseLost: 0,
    };
    const publisher = vi.fn().mockResolvedValue(undefined);
    const dispatcher = { dispatchBatch: vi.fn().mockResolvedValue(result) };
    const worker = new ConversationOutboxWorker(
      dispatcher as never,
      publisher as ConversationOutboxPublisher,
    );

    await expect(worker.dispatchOnce()).resolves.toEqual(result);

    expect(dispatcher.dispatchBatch).toHaveBeenCalledWith(publisher, 7);
    expect(worker.snapshot()).toMatchObject({
      batches: 1,
      claimed: 5,
      completed: 3,
      retried: 1,
      deadLettered: 1,
      leaseLost: 0,
      lastErrorCode: null,
    });
    expect(worker.snapshot().lastRunAt).toBeTruthy();
  });

  it('records a sanitized failure code without exposing exception content', async () => {
    const dispatcher = { dispatchBatch: vi.fn().mockRejectedValue(new Error('database password leaked')) };
    const worker = new ConversationOutboxWorker(
      dispatcher as never,
      vi.fn() as ConversationOutboxPublisher,
    );

    await expect(worker.dispatchOnce()).rejects.toThrow('database password leaked');
    expect(worker.snapshot().lastErrorCode).toBe('OUTBOX_DISPATCH_FAILED');
  });
});
