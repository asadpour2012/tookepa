import { describe, expect, it } from 'vitest';
import { DiscoverySessionRepository } from './discovery-session.repository.js';
import { DiscoveryStateMachine } from './discovery-state-machine.js';
import type { DiscoverySessionAggregate } from './discovery.types.js';

function aggregate(sessionId: string): DiscoverySessionAggregate {
  return {
    state: new DiscoveryStateMachine().createInitialState({
      sessionId,
      respondentId: 'actor-1',
    }),
    answers: [],
    clarificationCount: 0,
    summary: null,
  };
}

describe('DiscoverySessionRepository transactions', () => {
  it('discards the aggregate and receipts when a transaction fails', async () => {
    const repository = new DiscoverySessionRepository();

    await expect(repository.withTransaction('session-1', async () => {
      repository.create(aggregate('session-1'));
      repository.saveReceipt('session-1', {
        commandId: 'command-1',
        fingerprint: 'fingerprint-1',
        result: { ok: true },
      });
      throw new Error('TRANSACTION_ABORTED');
    })).rejects.toThrow('TRANSACTION_ABORTED');

    expect(repository.get('session-1')).toBeNull();
    expect(repository.getReceipt('session-1', 'command-1')).toBeNull();
  });

  it('keeps uncommitted changes invisible and serializes same-session transactions', async () => {
    const repository = new DiscoverySessionRepository();
    repository.create(aggregate('session-1'));

    let releaseFirst!: () => void;
    let markFirstEntered!: () => void;
    const firstEntered = new Promise<void>((resolve) => {
      markFirstEntered = resolve;
    });
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const first = repository.withTransaction('session-1', async () => {
      const current = repository.get('session-1');
      if (!current) throw new Error('SESSION_SNAPSHOT_MISSING');
      repository.save({
        ...current,
        state: { ...current.state, stage: 'S1' },
      });
      repository.saveReceipt('session-1', {
        commandId: 'command-1',
        fingerprint: 'fingerprint-1',
        result: { stage: 'S1' },
      });
      markFirstEntered();
      await firstGate;
    });

    await firstEntered;

    expect(repository.get('session-1')?.state.stage).toBe('S0');
    expect(repository.getReceipt('session-1', 'command-1')).toBeNull();

    let secondEntered = false;
    const second = repository.withTransaction('session-1', async () => {
      secondEntered = true;
      const current = repository.get('session-1');
      if (!current) throw new Error('SESSION_SNAPSHOT_MISSING');
      repository.save({
        ...current,
        state: { ...current.state, stage: 'S2' },
      });
    });

    await Promise.resolve();
    expect(secondEntered).toBe(false);

    releaseFirst();
    await Promise.all([first, second]);

    expect(secondEntered).toBe(true);
    expect(repository.get('session-1')?.state.stage).toBe('S2');
    expect(repository.getReceipt('session-1', 'command-1')?.result).toEqual({ stage: 'S1' });
  });
});