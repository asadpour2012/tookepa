import { describe, expect, it, vi } from 'vitest';
import { HttpException } from '@nestjs/common';
import { IdentityFirstGuard } from './identity-first.guard.js';

function createContext(user?: { userId?: string }) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as never;
}

describe('IdentityFirstGuard', () => {
  it('rejects requests without an authenticated actor', async () => {
    const users = { getIdentityStatus: vi.fn() };
    const guard = new IdentityFirstGuard(users as never);

    await expect(guard.canActivate(createContext())).rejects.toThrow(
      'ASSISTANT_AUTHENTICATION_REQUIRED',
    );
    expect(users.getIdentityStatus).not.toHaveBeenCalled();
  });

  it('blocks dispatch and returns only the missing profile fields', async () => {
    const users = {
      getIdentityStatus: vi.fn().mockResolvedValue({
        missingFields: ['lastName'],
      }),
    };
    const guard = new IdentityFirstGuard(users as never);

    try {
      await guard.canActivate(createContext({ userId: 'account-1' }));
      throw new Error('Expected identity gate to block the request.');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(428);
      expect((error as HttpException).getResponse()).toEqual({
        code: 'IDENTITY_PROFILE_INCOMPLETE',
        missingFields: ['lastName'],
      });
    }
    expect(users.getIdentityStatus).toHaveBeenCalledWith('account-1');
  });

  it('allows dispatch only when both account name fields are complete', async () => {
    const users = {
      getIdentityStatus: vi.fn().mockResolvedValue({ missingFields: [] }),
    };
    const guard = new IdentityFirstGuard(users as never);

    await expect(
      guard.canActivate(createContext({ userId: 'account-1' })),
    ).resolves.toBe(true);
  });
});
