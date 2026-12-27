import { describe, expect, it, vi } from 'vitest';
import { UsersController } from './users.controller.js';

describe('UsersController conversational identity endpoint', () => {
  it('returns semantic identity completeness for chat startup', async () => {
    const findOne = vi.fn().mockResolvedValue({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: 'سلام',
      lastName: 'سلام و احوالی پرسی',
    });
    const getIdentityStatus = vi.fn().mockResolvedValue({
      complete: false,
      missingFields: ['firstName', 'lastName'],
      firstName: 'سلام',
      lastName: 'سلام و احوالی پرسی',
    });
    const controller = new UsersController({
      findOne,
      getIdentityStatus,
    } as never);

    const result = await controller.getMe({
      user: { userId: 'account-1' },
    } as never);

    expect(getIdentityStatus).toHaveBeenCalledWith('account-1');
    expect(result.identityStatus.missingFields).toEqual(['firstName', 'lastName']);
  });

  it('uses the authenticated account and forwards bounded conversation context', async () => {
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
      {
        field: 'firstName',
        answer: 'Ashkan',
        context: { locale: 'fa', turns: [{ role: 'assistant', content: 'نام کوچک‌تان؟' }] },
      },
    );

    expect(submitIdentityAnswer).toHaveBeenCalledWith(
      'account-1',
      'firstName',
      'Ashkan',
      { locale: 'fa', turns: [{ role: 'assistant', content: 'نام کوچک‌تان؟' }] },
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
