import { describe, expect, it, vi } from 'vitest';
import { UsersController } from './users.controller.js';

describe('UsersController conversational identity endpoint', () => {
  it('uses the authenticated account and forwards only the conversational answer', async () => {
    const submitIdentityAnswer = vi.fn().mockResolvedValue({
      user: {
        id: 'account-1',
        phone: '09120000000',
        role: 'STUDENT',
        firstName: 'Ashkan',
        lastName: null,
      },
      accepted: true,
      missingFields: ['lastName'],
    });
    const controller = new UsersController({
      submitIdentityAnswer,
    } as never);

    const result = await controller.submitIdentityAnswer(
      { user: { userId: 'account-1' } } as never,
      { field: 'firstName', answer: 'Ashkan' },
    );

    expect(submitIdentityAnswer).toHaveBeenCalledWith(
      'account-1',
      'firstName',
      'Ashkan',
    );
    expect(result.accepted).toBe(true);
    expect(result.missingFields).toEqual(['lastName']);
  });

  it('rejects unexpected client fields before calling the service', async () => {
    const submitIdentityAnswer = vi.fn();
    const controller = new UsersController({
      submitIdentityAnswer,
    } as never);

    await expect(
      controller.submitIdentityAnswer(
        { user: { userId: 'account-1' } } as never,
        {
          field: 'firstName',
          answer: 'Ashkan',
          userId: 'another-account',
        },
      ),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID_REQUEST');

    expect(submitIdentityAnswer).not.toHaveBeenCalled();
  });
});
