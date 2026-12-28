import { GUARDS_METADATA } from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import { DashboardController } from './dashboard.controller.js';

describe('DashboardController authentication boundary', () => {
  it('requires the JWT guard for dashboard routes', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      DashboardController,
    ) as unknown[];

    expect(guards).toHaveLength(1);
    expect(typeof guards[0]).toBe('function');
  });

  it('loads progress only for the authenticated actor', async () => {
    const getProgress = vi.fn().mockResolvedValue({
      userId: 'user-1',
      progress: 0,
      steps: [],
    });
    const controller = new DashboardController({ getProgress } as never);

    await controller.getProgress({
      user: { userId: 'user-1', phone: '491700000000', role: 'STUDENT' },
    } as never);

    expect(getProgress).toHaveBeenCalledOnce();
    expect(getProgress).toHaveBeenCalledWith('user-1');
  });
});
