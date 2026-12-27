import { describe, expect, it, vi } from 'vitest';
import { UsersService } from './users.service.js';

function createService(user: {
  id: string;
  phone: string;
  role: string;
  firstName: string | null;
  lastName: string | null;
} = {
  id: 'account-1',
  phone: '09120000000',
  role: 'STUDENT',
  firstName: 'Ashkan',
  lastName: 'Asadpour',
}) {
  let currentUser = { ...user };
  const first = vi.fn().mockImplementation(async () => ({ ...currentUser }));
  const update = vi.fn().mockImplementation(async (patch: Partial<typeof user>) => {
    currentUser = { ...currentUser, ...patch };
  });
  const where = vi.fn(() => ({ first, update }));
  const prisma = {
    client: {
      orm: {
        public: {
          User: { where },
        },
      },
    },
  };
  return {
    service: new UsersService(prisma as never),
    first,
    update,
    where,
  };
}

describe('UsersService', () => {
  it('reads the persisted account profile from the database', async () => {
    const { service } = createService();

    await expect(service.findOne('account-1')).resolves.toEqual({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: 'Ashkan',
      lastName: 'Asadpour',
    });
  });

  it('treats null and whitespace-only names as incomplete', async () => {
    const { service } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: '   ',
      lastName: null,
    });

    await expect(service.getIdentityStatus('account-1')).resolves.toEqual({
      complete: false,
      missingFields: ['firstName', 'lastName'],
      firstName: '   ',
      lastName: null,
    });
  });

  it.each([
    ['سلام', null],
    [null, 'سلام و احوالی پرسی'],
    ['Hello', 'Asadpour'],
    ['Ashkan', 'ممنونم'],
  ])('treats conversational text in stored identity fields as incomplete (%s, %s)', async (firstName, lastName) => {
    const { service } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName,
      lastName,
    });

    const status = await service.getIdentityStatus('account-1');
    expect(status.complete).toBe(false);
    expect(status.missingFields.length).toBeGreaterThan(0);
  });

  it('normalizes and persists only the fields submitted for the authenticated account', async () => {
    const { service, update } = createService();

    await service.updateProfile('account-1', { firstName: '  آشنـا  ' });

    expect(update).toHaveBeenCalledWith({ firstName: 'آشنـا' });
  });

  it('rejects whitespace-only names without writing to the database', async () => {
    const { service, update } = createService();

    await expect(
      service.updateProfile('account-1', { lastName: '   ' }),
    ).rejects.toThrow('USER_PROFILE_INVALID_LASTNAME');
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects conversational text in profile updates without writing to the database', async () => {
    const { service, update } = createService();

    await expect(
      service.updateProfile('account-1', { firstName: 'سلام' }),
    ).rejects.toThrow('USER_PROFILE_INVALID_FIRSTNAME');
    await expect(
      service.updateProfile('account-1', { lastName: 'سلام و احوالی پرسی' }),
    ).rejects.toThrow('USER_PROFILE_INVALID_LASTNAME');
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects fields outside the account identity contract', async () => {
    const { service, update } = createService();

    await expect(
      service.updateProfile('account-1', {
        firstName: 'Ashkan',
        userId: 'another-account',
      }),
    ).rejects.toThrow('USER_PROFILE_INVALID_FIELDS');
    expect(update).not.toHaveBeenCalled();
  });

  it('saves each conversational name answer immediately and asks only for the remaining field', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: null,
    });

    const firstAnswer = await service.submitIdentityAnswer(
      'account-1',
      'firstName',
      '  اشکان  ',
    );

    expect(firstAnswer.accepted).toBe(true);
    expect(firstAnswer.user.firstName).toBe('اشکان');
    expect(firstAnswer.missingFields).toEqual(['lastName']);
    expect(update).toHaveBeenLastCalledWith({ firstName: 'اشکان' });

    const lastAnswer = await service.submitIdentityAnswer(
      'account-1',
      'lastName',
      'اسدپور',
    );

    expect(lastAnswer.accepted).toBe(true);
    expect(lastAnswer.user.lastName).toBe('اسدپور');
    expect(lastAnswer.missingFields).toEqual([]);
    expect(update).toHaveBeenLastCalledWith({ lastName: 'اسدپور' });
  });

  it('does not accept an answer for a field that is not currently missing first', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: null,
    });

    const result = await service.submitIdentityAnswer(
      'account-1',
      'lastName',
      'Asadpour',
    );

    expect(result.accepted).toBe(false);
    expect(result.missingFields).toEqual(['firstName', 'lastName']);
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects greetings and conversational phrases as identity answers without writing them', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: null,
    });

    await expect(
      service.submitIdentityAnswer('account-1', 'firstName', 'سلام'),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    await expect(
      service.submitIdentityAnswer('account-1', 'firstName', 'سلام و احوالی پرسی'),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects invalid conversational name text without writing it', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: 'Asadpour',
    });

    await expect(
      service.submitIdentityAnswer('account-1', 'firstName', 'Ashkan123'),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    expect(update).not.toHaveBeenCalled();
  });

  it('accepts only the one missing field when the other name is already present', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: 'Ashkan',
      lastName: null,
    });

    const result = await service.submitIdentityAnswer(
      'account-1',
      'lastName',
      'Asadpour',
    );

    expect(result.accepted).toBe(true);
    expect(result.missingFields).toEqual([]);
    expect(update).toHaveBeenCalledWith({ lastName: 'Asadpour' });
  });
});
