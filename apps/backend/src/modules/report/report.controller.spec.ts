import { GUARDS_METADATA } from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import { ReportController } from './report.controller.js';

describe('ReportController authentication boundary', () => {
  it('requires the JWT guard for every report route', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      ReportController,
    ) as unknown[];

    expect(guards).toHaveLength(1);
    expect(typeof guards[0]).toBe('function');
  });

  it('uses the authenticated actor when generating a report', async () => {
    const generate = vi.fn().mockResolvedValue({ id: 'report-1' });
    const findOne = vi.fn();
    const controller = new ReportController({ generate, findOne } as never);

    await controller.generate(
      {
        user: { userId: 'user-1', phone: '491700000000', role: 'STUDENT' },
        headers: {},
      } as never,
      { assessmentId: 'assessment-1' },
    );

    expect(generate).toHaveBeenCalledWith('assessment-1', 'user-1', 'fa');
  });

  it('uses the Accept-Language header to select a supported report locale', async () => {
    const generate = vi.fn().mockResolvedValue({ id: 'report-2' });
    const controller = new ReportController({ generate, findOne: vi.fn() } as never);

    await controller.generate(
      {
        user: { userId: 'user-4', phone: 'private', role: 'STUDENT' },
        headers: { 'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8' },
      } as never,
      { assessmentId: 'assessment-2' },
    );

    expect(generate).toHaveBeenCalledWith('assessment-2', 'user-4', 'zh');
  });

  it('uses the authenticated actor when reading the latest report', async () => {
    const findLatestForUser = vi.fn().mockResolvedValue({ id: 'report-1' });
    const controller = new ReportController({ generate: vi.fn(), findLatestForUser, findOne: vi.fn() } as never);

    await controller.findLatestForUser(
      { user: { userId: 'user-3', phone: '491700000002', role: 'STUDENT' } } as never,
    );

    expect(findLatestForUser).toHaveBeenCalledWith('user-3');
  });

  it('uses the authenticated actor when reading a report', async () => {
    const generate = vi.fn();
    const findOne = vi.fn().mockResolvedValue({ id: 'report-1' });
    const controller = new ReportController({ generate, findOne } as never);

    await controller.findOne(
      { user: { userId: 'user-2', phone: '491700000001', role: 'STUDENT' } } as never,
      'report-1',
    );

    expect(findOne).toHaveBeenCalledWith('report-1', 'user-2');
  });
});
