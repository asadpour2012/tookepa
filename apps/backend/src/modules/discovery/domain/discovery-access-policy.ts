import { Injectable } from '@nestjs/common';
import type { ProfileClaimDomain } from './discovery-profile-mapper.js';

export interface DiscoveryThirdPartyAccessRequest {
  sessionId: string;
  answerId: string;
  actorAccountId: string;
  subjectId: string;
  contributorSubjectId: string;
  purpose: 'INITIAL_DISCOVERY';
  category: ProfileClaimDomain;
}

export interface DiscoveryAccessDecision {
  outcome: 'ALLOW' | 'DENY';
  decisionRef: string;
  policyVersion: string;
  evaluatedAt: string;
}

/**
 * Fail-closed policy boundary.
 *
 * No third-party access is allowed until a separately approved policy
 * adapter can evaluate relationship, authority, consent, legal basis,
 * purpose, scope, category, and current validity.
 */
@Injectable()
export class DiscoveryAccessPolicy {
  evaluateThirdParty(
    _request: DiscoveryThirdPartyAccessRequest,
  ): DiscoveryAccessDecision | null {
    return null;
  }

  isAuditableAllow(
    decision: DiscoveryAccessDecision | null,
  ): decision is DiscoveryAccessDecision {
    return Boolean(
      decision &&
      decision.outcome === 'ALLOW' &&
      decision.decisionRef.trim() &&
      decision.policyVersion.trim() &&
      decision.evaluatedAt.trim(),
    );
  }
}