import { describe, expect, it } from 'vitest';
import { DiscoveryProfileMapper } from './discovery-profile-mapper.js';
import type {
  DiscoveryAnswerRecord,
  DiscoverySessionAggregate,
} from './discovery.types.js';

function answer(
  overrides: Partial<DiscoveryAnswerRecord> = {},
): DiscoveryAnswerRecord {
  return {
    id: 'answer-1',
    sessionId: 'session-1',
    questionId: 'Q-INTEREST-01',
    subjectId: 'discovery-subject-1',
    respondentId: 'account-1',
    actorId: 'account-1',
    contributorId: 'discovery-subject-1',
    attribution: {
      actorAccountId: 'account-1',
      discoverySubjectId: 'discovery-subject-1',
      profileSubjectId: 'profile-subject-42',
      contributorSubjectId: 'discovery-subject-1',
      sourceType: 'SELF_REPORTED',
      resolutionRef: 'identity-resolution-1',
      resolvedAt: '2026-12-23T10:00:00.000Z',
    },
    status: 'ANSWERED',
    value: ['design', 'technology'],
    sourceType: 'SELF_REPORTED',
    recordedAt: '2026-12-23T10:00:00.000Z',
    revision: 1,
    supersedesId: null,
    validity: 'CURRENT',
    ...overrides,
  };
}

function aggregate(
  answers: DiscoveryAnswerRecord[],
): DiscoverySessionAggregate {
  return {
    state: {
      sessionId: 'session-1',
      stage: 'S7',
      status: 'ACTIVE',
      respondentId: 'account-1',
      subjectId: 'discovery-subject-1',
      thirdPartyAuthorization: null,
      summaryReview: 'PENDING',
    },
    answers,
    clarificationCount: 0,
    summary: null,
  };
}

const verifiedBinding = {
  discoverySubjectId: 'discovery-subject-1',
  profileSubjectId: 'profile-subject-42',
  verified: true,
  resolutionRef: 'subject-binding-1',
  verifiedAt: '2026-12-23T10:00:00.000Z',
};

describe('DiscoveryProfileMapper', () => {
  it('maps a self-reported interest to a proposed Profile Claim', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([answer()]),
      verifiedBinding,
    );

    expect(result.exclusions).toHaveLength(0);
    expect(result.claims).toHaveLength(1);
    expect(result.claims[0]).toMatchObject({
      candidateId: 'discovery:answer-1',
      subjectId: 'profile-subject-42',
      domain: 'INTERESTS',
      claimType: 'INTEREST',
      value: ['design', 'technology'],
      status: 'PROPOSED',
      contributorId: 'discovery-subject-1',
      actorId: 'account-1',
      provenance: {
        sourceType: 'SELF_REPORTED',
        sourceRef: {
          type: 'DISCOVERY_ANSWER',
          id: 'answer-1',
        },
        method: 'INITIAL_DISCOVERY',
        revision: 1,
        supersedesId: null,
        validity: 'CURRENT',
      },
    });
  });

  it('does not turn session intent into a Profile Claim', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([
        answer({ questionId: 'Q-INTENT-01' }),
      ]),
      verifiedBinding,
    );

    expect(result.claims).toHaveLength(0);
    expect(result.exclusions[0].reason).toBe('NOT_PROFILE_CLAIM');
  });

  it('does not map answers without a trusted attribution resolution', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([answer({ attribution: null })]),
      verifiedBinding,
    );

    expect(result.claims).toHaveLength(0);
    expect(result.exclusions[0].reason).toBe(
      'ATTRIBUTION_NOT_VERIFIED',
    );
  });

  it('does not map answers without a verified Profile Subject binding', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([answer()]),
      { ...verifiedBinding, verified: false },
    );

    expect(result.claims).toHaveLength(0);
    expect(result.exclusions[0].reason).toBe(
      'PROFILE_SUBJECT_NOT_RESOLVED',
    );
  });

  it('keeps proxy-reported data out while third-party authorization is unresolved', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([
        answer({
          sourceType: 'PROXY_REPORTED',
          contributorId: 'parent-subject',
          actorId: 'parent-account',
          attribution: {
            actorAccountId: 'parent-account',
            discoverySubjectId: 'discovery-subject-1',
            profileSubjectId: 'profile-subject-42',
            contributorSubjectId: 'parent-subject',
            sourceType: 'PROXY_REPORTED',
            resolutionRef: 'proxy-resolution-1',
            resolvedAt: '2026-12-23T10:00:00.000Z',
          },
        }),
      ]),
      verifiedBinding,
    );

    expect(result.claims).toHaveLength(0);
    expect(result.exclusions[0].reason).toBe(
      'THIRD_PARTY_AUTHORIZATION_NOT_ESTABLISHED',
    );
  });

  it('preserves revision status instead of treating every answer as verified', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([
        answer({
          id: 'answer-current',
          validity: 'CURRENT',
        }),
        answer({
          id: 'answer-review',
          validity: 'REVIEW_REQUIRED',
          revision: 1,
        }),
        answer({
          id: 'answer-old',
          validity: 'SUPERSEDED',
          revision: 1,
        }),
      ]),
      verifiedBinding,
    );

    expect(result.claims.map((claim) => claim.status)).toEqual([
      'PROPOSED',
      'UNDER_REVIEW',
      'SUPERSEDED',
    ]);
  });

  it('does not map skipped, unknown, or empty answers as claims', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([
        answer({ id: 'skipped', status: 'SKIPPED', value: undefined }),
        answer({ id: 'unknown', status: 'UNKNOWN', value: undefined }),
        answer({ id: 'empty', value: '   ' }),
      ]),
      verifiedBinding,
    );

    expect(result.claims).toHaveLength(0);
    expect(result.exclusions.map((item) => item.reason)).toEqual([
      'NOT_ANSWERED',
      'NOT_ANSWERED',
      'EMPTY_VALUE',
    ]);
  });

  it('rejects a Discovery subject that does not match the verified binding', () => {
    const mapper = new DiscoveryProfileMapper();

    const result = mapper.map(
      aggregate([
        answer({ subjectId: 'another-subject' }),
      ]),
      verifiedBinding,
    );

    expect(result.claims).toHaveLength(0);
    expect(result.exclusions[0].reason).toBe(
      'SUBJECT_BINDING_MISMATCH',
    );
  });
});