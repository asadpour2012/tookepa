import { describe, expect, it } from 'vitest';
import { UsersService } from './users.service.js';
import { IdentitySemanticAnalyzer } from './identity-semantic-analyzer.js';

function createService() {
  const prisma = {} as never;
  return new UsersService(prisma, new IdentitySemanticAnalyzer());
}

describe('UsersService account onboarding validation', () => {
  it('rejects an empty goals list', async () => {
    await expect(createService().saveOnboardingGoals('account-1', []))
      .rejects.toThrow('USER_ONBOARDING_GOALS_INVALID');
  });

  it('rejects more than twenty goals', async () => {
    const goals = Array.from({ length: 21 }, (_, index) => ({
      title: `Goal ${index + 1}`,
      targetMonths: 6,
    }));
    await expect(createService().saveOnboardingGoals('account-1', goals))
      .rejects.toThrow('USER_ONBOARDING_GOALS_INVALID');
  });

  it('rejects non-integer or out-of-range target durations', async () => {
    await expect(createService().saveOnboardingGoals('account-1', [
      { title: 'Learn a language', targetMonths: 1.5 },
    ])).rejects.toThrow('USER_ONBOARDING_GOAL_INVALID');
    await expect(createService().saveOnboardingGoals('account-1', [
      { title: 'Learn a language', targetMonths: 601 },
    ])).rejects.toThrow('USER_ONBOARDING_GOAL_INVALID');
  });

  it('rejects descriptions longer than 1000 characters', async () => {
    await expect(createService().saveOnboardingGoals('account-1', [
      { title: 'Learn a language', targetMonths: 6, description: 'x'.repeat(1001) },
    ])).rejects.toThrow('USER_ONBOARDING_GOAL_DESCRIPTION_INVALID');
  });

  it('rejects blank and oversized goal titles', async () => {
    await expect(createService().saveOnboardingGoals('account-1', [
      { title: ' ', targetMonths: 6 },
    ])).rejects.toThrow('USER_ONBOARDING_GOAL_TITLE_INVALID');
    await expect(createService().saveOnboardingGoals('account-1', [
      { title: 'x'.repeat(201), targetMonths: 6 },
    ])).rejects.toThrow('USER_ONBOARDING_GOAL_TITLE_INVALID');
  });

  it('rejects invalid birth dates before opening a database connection', async () => {
    await expect(createService().saveOnboardingProfile('account-1', {
      firstName: 'Ashkan',
      lastName: 'Asadpour',
      birthDate: '2026-02-31',
      province: 'Mazandaran',
      city: 'Babol',
    })).rejects.toThrow('USER_ONBOARDING_BIRTH_DATE_INVALID');
  });

  it('rejects future birth dates', async () => {
    const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    await expect(createService().saveOnboardingProfile('account-1', {
      firstName: 'Ashkan', lastName: 'Asadpour', birthDate: future,
      province: 'Mazandaran', city: 'Babol',
    })).rejects.toThrow('USER_ONBOARDING_BIRTH_DATE_INVALID');
  });

  it('rejects extra profile fields instead of accepting client-supplied ownership data', async () => {
    await expect(createService().saveOnboardingProfile('account-1', {
      firstName: 'Ashkan',
      lastName: 'Asadpour',
      birthDate: '1991-01-01',
      province: 'Mazandaran',
      city: 'Babol',
      userId: 'another-account',
    })).rejects.toThrow('USER_ONBOARDING_PROFILE_INVALID_FIELDS');
  });
});
