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
  const first = vi.fn().mockResolvedValue(user);
  const update = vi.fn().mockResolvedValue(undefined);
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
});
