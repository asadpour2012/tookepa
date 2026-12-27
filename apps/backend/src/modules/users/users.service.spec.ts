import { describe, expect, it, vi } from 'vitest';
import { UsersService } from './users.service.js';
import { IdentitySemanticAnalyzer } from './identity-semantic-analyzer.js';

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
    service: new UsersService(prisma as never, new IdentitySemanticAnalyzer()),
    first,
    update,
    where,
  };
}

describe('UsersService identity semantics', () => {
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

  it('treats null, whitespace and stored conversational sentences as incomplete', async () => {
    const { service } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: 'سلام',
      lastName: 'سلام و احوالی پرسی',
    });
    const status = await service.getIdentityStatus('account-1');
    expect(status.complete).toBe(false);
    expect(status.missingFields).toEqual(['firstName', 'lastName']);
  });

  it.each([
    ['سلام', 'firstName'],
    ['سلام و احوالی پرسی', 'firstName'],
    ['good morning', 'firstName'],
    ['صبح بخیر', 'firstName'],
    ['ممنونم', 'firstName'],
    ['خوبم، ممنون', 'firstName'],
    ['Hello', 'firstName'],
    ['Thank you', 'lastName'],
    ['مرحبا', 'firstName'],
    ['شكرا لك', 'lastName'],
    ['你好', 'firstName'],
    ['谢谢', 'lastName'],
    ['من دانش‌آموز هستم', 'firstName'],
    ['I am a student', 'firstName'],
  ] as const)('rejects conversational or unrelated input "%s" without database writes', async (answer, field) => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: field === 'lastName' ? 'ExistingFirst' : null,
      lastName: null,
    });
    await expect(
      service.submitIdentityAnswer('account-1', field, answer),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    expect(update).not.toHaveBeenCalled();
  });

  it.each([
    ['اشکان', 'firstName', 'اشکان'],
    ['اسدپور', 'lastName', 'اسدپور'],
    ['Ashkan', 'firstName', 'Ashkan'],
    ['محمدرضا', 'firstName', 'محمدرضا'],
    ['نور الهدى', 'lastName', 'نور الهدى'],
    ['علی‌اکبر', 'firstName', 'علی‌اکبر'],
    ['王小明', 'firstName', '王小明'],
  ] as const)('accepts a plain name answer in its current field: %s', async (answer, field, expected) => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: field === 'lastName' ? 'ExistingFirst' : null,
      lastName: null,
    });
    const result = await service.submitIdentityAnswer('account-1', field, answer);
    expect(result.accepted).toBe(true);
    expect(result.user[field]).toBe(expected);
    expect(update).toHaveBeenCalled();
  });

  it('extracts an explicit first and last name from one natural chat response', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: null,
    });
    const result = await service.submitIdentityAnswer(
      'account-1',
      'firstName',
      'اسمم اشکان است و فامیلیم اسدپور است',
    );
    expect(result.accepted).toBe(true);
    expect(result.user.firstName).toBe('اشکان');
    expect(result.user.lastName).toBe('اسدپور');
    expect(result.missingFields).toEqual([]);
    expect(update).toHaveBeenCalledWith({ firstName: 'اشکان', lastName: 'اسدپور' });
  });

  it('allows a greeting-looking real name when the user explicitly identifies it as a name', async () => {
    const { service } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: null,
    });
    const result = await service.submitIdentityAnswer(
      'account-1',
      'firstName',
      'اسمم سلام است',
    );
    expect(result.accepted).toBe(true);
    expect(result.user.firstName).toBe('سلام');
  });

  it('does not overwrite an existing profile field when extracting a full name', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: 'Existing',
      lastName: null,
    });
    const result = await service.submitIdentityAnswer(
      'account-1',
      'lastName',
      'my full name is Newname Newfamily',
    );
    expect(result.accepted).toBe(true);
    expect(result.user.firstName).toBe('Existing');
    expect(result.user.lastName).toBe('Newfamily');
    expect(update).toHaveBeenCalledWith({ lastName: 'Newfamily' });
  });

  it('normalizes and persists only valid profile fields', async () => {
    const { service, update } = createService();
    await service.updateProfile('account-1', { firstName: '  آشنا  ' });
    expect(update).toHaveBeenCalledWith({ firstName: 'آشنا' });
  });

  it('rejects conversational profile updates without writing to the database', async () => {
    const { service, update } = createService();
    await expect(
      service.updateProfile('account-1', { firstName: 'سلام و احوالی پرسی' }),
    ).rejects.toThrow('USER_PROFILE_INVALID_FIRSTNAME');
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

  it('does not accept an answer for a field that is not currently missing first', async () => {
    const { service, update } = createService({
      id: 'account-1',
      phone: '09120000000',
      role: 'STUDENT',
      firstName: null,
      lastName: null,
    });
    const result = await service.submitIdentityAnswer('account-1', 'lastName', 'Asadpour');
    expect(result.accepted).toBe(false);
    expect(result.missingFields).toEqual(['firstName', 'lastName']);
    expect(update).not.toHaveBeenCalled();
  });

  it('extracts a self-introduction after greetings and thanks', async () => {
    const { service, update } = createService({
      id: 'account-1', phone: '09120000000', role: 'STUDENT',
      firstName: null, lastName: null,
    });
    const result = await service.submitIdentityAnswer(
      'account-1', 'firstName', 'سلام، ممنون. اشکان هستم',
    );
    expect(result.accepted).toBe(true);
    expect(result.user.firstName).toBe('اشکان');
    expect(update).toHaveBeenCalledWith({ firstName: 'اشکان' });
  });

  it('extracts a corrected self-name without accepting the correction preamble', async () => {
    const { service } = createService({
      id: 'account-1', phone: '09120000000', role: 'STUDENT',
      firstName: null, lastName: null,
    });
    const result = await service.submitIdentityAnswer(
      'account-1', 'firstName', 'اسمم رو اشتباه نوشتی؛ اشکان هستم',
    );
    expect(result.accepted).toBe(true);
    expect(result.user.firstName).toBe('اشکان');
  });

  it('never stores a third-party name as the authenticated account owner', async () => {
    const { service, update } = createService({
      id: 'account-1', phone: '09120000000', role: 'STUDENT',
      firstName: null, lastName: null,
    });
    await expect(
      service.submitIdentityAnswer(
        'account-1', 'firstName', 'برای پسرم می‌پرسم، اسمش اشکانه',
      ),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    expect(update).not.toHaveBeenCalled();
  });

  it('does not infer a missing surname from a promise to provide it later', async () => {
    const { service, update } = createService({
      id: 'account-1', phone: '09120000000', role: 'STUDENT',
      firstName: 'Ashkan', lastName: null,
    });
    await expect(
      service.submitIdentityAnswer('account-1', 'lastName', 'فامیلیم رو بعداً می‌گم'),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    expect(update).not.toHaveBeenCalled();
  });

  it('resolves a first-person reference only against matching prior identity turns', async () => {
    const { service, update } = createService({
      id: 'account-1', phone: '09120000000', role: 'STUDENT',
      firstName: null, lastName: null,
    });
    const result = await service.submitIdentityAnswer(
      'account-1',
      'firstName',
      'من همون اشکانم که قبلاً گفتم',
      {
        locale: 'fa',
        turns: [
          { role: 'assistant', content: 'لطفاً نام کوچک‌تان را بفرمایید.' },
          { role: 'user', content: 'اسمم اشکان است' },
        ],
      },
    );
    expect(result.accepted).toBe(true);
    expect(result.user.firstName).toBe('اشکان');
    expect(update).toHaveBeenCalledWith({ firstName: 'اشکان' });
  });

  it('abstains when the user points to an unavailable profile value', async () => {
    const { service, update } = createService({
      id: 'account-1', phone: '09120000000', role: 'STUDENT',
      firstName: null, lastName: null,
    });
    await expect(
      service.submitIdentityAnswer(
        'account-1', 'firstName', 'اسم من همونیه که توی پروفایلمه',
      ),
    ).rejects.toThrow('USER_IDENTITY_ANSWER_INVALID');
    expect(update).not.toHaveBeenCalled();
  });

});
