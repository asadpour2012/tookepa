import { Injectable } from '@nestjs/common';
import type {
  DiscoveryAnswerRecord,
  DiscoveryDataSource,
  DiscoverySessionAggregate,
} from './discovery.types.js';
import { DiscoveryAccessPolicy } from './discovery-access-policy.js';

export type ProfileClaimDomain =
  | 'CIRCUMSTANCES'
  | 'INTERESTS'
  | 'SKILLS'
  | 'GOALS';

export type ProfileClaimType =
  | 'CURRENT_SITUATION'
  | 'INTEREST'
  | 'SELF_PERCEIVED_STRENGTH'
  | 'NEAR_TERM_GOAL';

export type ProfileClaimStatus =
  | 'PROPOSED'
  | 'UNDER_REVIEW'
  | 'SUPERSEDED';

export interface DiscoveryProfileSubjectBinding {
  discoverySubjectId: string;
  profileSubjectId: string;
  verified: boolean;
  resolutionRef: string;
  verifiedAt: string;
}

export interface DiscoveryProfileClaimCandidate {
  candidateId: string;
  subjectId: string;
  domain: ProfileClaimDomain;
  claimType: ProfileClaimType;
  value: string | string[];
  status: ProfileClaimStatus;
  context: {
    type: 'INITIAL_DISCOVERY';
    sessionId: string;
  };
  contributorId: string;
  actorId: string;
  provenance: {
    sourceType: DiscoveryDataSource;
    sourceRef: {
      type: 'DISCOVERY_ANSWER';
      id: string;
    };
    method: 'INITIAL_DISCOVERY';
    recordedAt: string;
    revision: number;
    supersedesId: string | null;
    validity: DiscoveryAnswerRecord['validity'];
  };
}

export type DiscoveryProfileMappingExclusionReason =
  | 'NOT_PROFILE_CLAIM'
  | 'NOT_ANSWERED'
  | 'EMPTY_VALUE'
  | 'PROFILE_SUBJECT_NOT_RESOLVED'
  | 'SUBJECT_BINDING_MISMATCH'
  | 'THIRD_PARTY_AUTHORIZATION_NOT_ESTABLISHED'
  | 'UNSUPPORTED_SOURCE'
  | 'CONTRIBUTOR_SUBJECT_MISMATCH'
  | 'ATTRIBUTION_NOT_VERIFIED'
  | 'ATTRIBUTION_BINDING_MISMATCH';

export interface DiscoveryProfileMappingExclusion {
  answerId: string;
  questionId: string;
  reason: DiscoveryProfileMappingExclusionReason;
}

export interface DiscoveryProfileMappingResult {
  claims: DiscoveryProfileClaimCandidate[];
  exclusions: DiscoveryProfileMappingExclusion[];
}

const QUESTION_MAPPING: Record<
  string,
  { domain: ProfileClaimDomain; claimType: ProfileClaimType }
> = {
  'Q-CONTEXT-01': {
    domain: 'CIRCUMSTANCES',
    claimType: 'CURRENT_SITUATION',
  },
  'Q-INTEREST-01': {
    domain: 'INTERESTS',
    claimType: 'INTEREST',
  },
  'Q-STRENGTH-01': {
    domain: 'SKILLS',
    claimType: 'SELF_PERCEIVED_STRENGTH',
  },
  'Q-GOAL-01': {
    domain: 'GOALS',
    claimType: 'NEAR_TERM_GOAL',
  },
};

function claimStatus(
  validity: DiscoveryAnswerRecord['validity'],
): ProfileClaimStatus {
  switch (validity) {
    case 'CURRENT':
      return 'PROPOSED';
    case 'REVIEW_REQUIRED':
      return 'UNDER_REVIEW';
    case 'SUPERSEDED':
      return 'SUPERSEDED';
  }
}

function hasValue(
  value: string | string[] | undefined,
): value is string | string[] {
  if (typeof value === 'string') return value.trim().length > 0;

  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0)
  );
}

@Injectable()
export class DiscoveryProfileMapper {
  constructor(
    private readonly accessPolicy: DiscoveryAccessPolicy =
      new DiscoveryAccessPolicy(),
  ) {}

  map(
    aggregate: DiscoverySessionAggregate,
    binding: DiscoveryProfileSubjectBinding,
  ): DiscoveryProfileMappingResult {
    const claims: DiscoveryProfileClaimCandidate[] = [];
    const exclusions: DiscoveryProfileMappingExclusion[] = [];

    const exclude = (
      answer: DiscoveryAnswerRecord,
      reason: DiscoveryProfileMappingExclusionReason,
    ) => {
      exclusions.push({
        answerId: answer.id,
        questionId: answer.questionId,
        reason,
      });
    };

    for (const answer of aggregate.answers) {
      const mapping = QUESTION_MAPPING[answer.questionId];

      // Intent and respondent/subject selection are session metadata,
      // not personal profile claims.
      if (!mapping) {
        exclude(answer, 'NOT_PROFILE_CLAIM');
        continue;
      }

      if (answer.status !== 'ANSWERED') {
        exclude(answer, 'NOT_ANSWERED');
        continue;
      }

      if (!hasValue(answer.value)) {
        exclude(answer, 'EMPTY_VALUE');
        continue;
      }

      // Account IDs and Discovery subject references must never be
      // assumed to be canonical Profile Subject IDs.
      if (
        !binding.verified ||
        !binding.discoverySubjectId.trim() ||
        !binding.profileSubjectId.trim() ||
        !binding.resolutionRef.trim() ||
        !binding.verifiedAt.trim()
      ) {
        exclude(answer, 'PROFILE_SUBJECT_NOT_RESOLVED');
        continue;
      }

      if (answer.subjectId !== binding.discoverySubjectId) {
        exclude(answer, 'SUBJECT_BINDING_MISMATCH');
        continue;
      }

      const attribution = answer.attribution;

      if (!attribution) {
        exclude(answer, 'ATTRIBUTION_NOT_VERIFIED');
        continue;
      }

      if (
        attribution.actorAccountId !== answer.actorId ||
        attribution.discoverySubjectId !== answer.subjectId ||
        attribution.profileSubjectId !== binding.profileSubjectId ||
        attribution.contributorSubjectId !== answer.contributorId ||
        attribution.sourceType !== answer.sourceType ||
        !attribution.resolutionRef.trim() ||
        !attribution.resolvedAt.trim()
      ) {
        exclude(answer, 'ATTRIBUTION_BINDING_MISMATCH');
        continue;
      }

      // Third-party data requires an independently evaluated and auditable
      // access decision. The default policy denies it.
      if (answer.sourceType === 'PROXY_REPORTED') {
        const decision = this.accessPolicy.evaluateThirdParty({
          sessionId: answer.sessionId,
          answerId: answer.id,
          actorAccountId: answer.actorId,
          subjectId: attribution.profileSubjectId,
          contributorSubjectId: attribution.contributorSubjectId,
          purpose: 'INITIAL_DISCOVERY',
          category: mapping.domain,
        });

        if (!this.accessPolicy.isAuditableAllow(decision)) {
          exclude(
            answer,
            'THIRD_PARTY_AUTHORIZATION_NOT_ESTABLISHED',
          );
          continue;
        }
      } else if (answer.sourceType !== 'SELF_REPORTED') {
        exclude(answer, 'UNSUPPORTED_SOURCE');
        continue;
      }
      claims.push({
        candidateId: `discovery:${answer.id}`,
        subjectId: binding.profileSubjectId,
        domain: mapping.domain,
        claimType: mapping.claimType,
        value: structuredClone(answer.value),
        status: claimStatus(answer.validity),
        context: {
          type: 'INITIAL_DISCOVERY',
          sessionId: answer.sessionId,
        },
        contributorId: attribution.contributorSubjectId,
        actorId: answer.actorId,
        provenance: {
          sourceType: answer.sourceType,
          sourceRef: {
            type: 'DISCOVERY_ANSWER',
            id: answer.id,
          },
          method: 'INITIAL_DISCOVERY',
          recordedAt: answer.recordedAt,
          revision: answer.revision,
          supersedesId: answer.supersedesId,
          validity: answer.validity,
        },
      });
    }

    return { claims, exclusions };
  }
}