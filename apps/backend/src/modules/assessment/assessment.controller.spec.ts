import { describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { AssessmentController } from './assessment.controller.js';
import { AssessmentService } from './assessment.service.js';
import type { StartAssessmentDto } from './dto/start-assessment.dto.js';
import type { SubmitAnswerDto } from './dto/submit-answer.dto.js';

function createHarness() {
  const assessment = {
    start: vi.fn().mockResolvedValue({ id: 'assessment-1', items: [] }),
    getHistoryForUser: vi.fn().mockResolvedValue([{ id: 'assessment-1', userId: 'jwt-user-1' }]),\n    getLatestForUser: vi.fn().mockResolvedValue({
      id: 'assessment-1',
      userId: 'jwt-user-1',
      answers: [],
    }),
    get: vi.fn().mockResolvedValue({
      id: 'assessment-1',
      userId: 'jwt-user-1',
      answers: [{ itemId: 'riasec-r-1', valueNum: 4 }],
    }),
    submitAnswer: vi.fn().mockResolvedValue({ ok: true, answered: 1, total: 60 }),
    complete: vi.fn().mockResolvedValue({ id: 'assessment-1', status: 'COMPLETED' }),
  };

  const controller = new AssessmentController(assessment as unknown as AssessmentService);
  const request = {
    user: { userId: 'jwt-user-1', phone: '+10000000000', role: 'USER' },
  } as unknown as Request & { user: { userId: string; phone: string; role: string } };

  return { controller, assessment, request };
}

describe('AssessmentController authenticated actor provenance', () => {
  it('starts an assessment for the JWT user, not a request-body user id', async () => {
    const { controller, assessment, request } = createHarness();
    const dto = { band: 'BAND_15_18' } as StartAssessmentDto;

    await controller.start(request, dto);

    expect(assessment.start).toHaveBeenCalledWith('jwt-user-1', 'BAND_15_18');
  });

  it('loads the current user assessment using the JWT user id', async () => {
    const { controller, assessment, request } = createHarness();

    await controller.me(request);

    expect(assessment.getLatestForUser).toHaveBeenCalledWith('jwt-user-1');
  });

  it('lists only the authenticated user assessment history', async () => {
    const { controller, assessment, request } = createHarness();

    await controller.history(request);

    expect(assessment.getHistoryForUser).toHaveBeenCalledWith('jwt-user-1');
  });

  it('scopes assessment reads to the JWT user id', async () => {
    const { controller, assessment, request } = createHarness();

    await controller.get(request, 'assessment-1');

    expect(assessment.get).toHaveBeenCalledWith('assessment-1', 'jwt-user-1');
  });

  it('scopes item reads to the JWT user id', async () => {
    const { controller, assessment, request } = createHarness();

    await controller.items(request, 'assessment-1');

    expect(assessment.get).toHaveBeenCalledWith('assessment-1', 'jwt-user-1');
  });

  it('submits answers on behalf of the JWT user', async () => {
    const { controller, assessment, request } = createHarness();
    const dto = { itemId: 'riasec-r-1', valueNum: 5 } as SubmitAnswerDto;

    await controller.submitAnswer(request, 'assessment-1', dto);

    expect(assessment.submitAnswer).toHaveBeenCalledWith(
      'assessment-1',
      'jwt-user-1',
      'riasec-r-1',
      5,
    );
  });

  it('completes an assessment on behalf of the JWT user', async () => {
    const { controller, assessment, request } = createHarness();

    await controller.complete(request, 'assessment-1');

    expect(assessment.complete).toHaveBeenCalledWith('assessment-1', 'jwt-user-1');
  });
});
