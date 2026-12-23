export const DISCOVERY_STAGES = [
  'S0',
  'S1',
  'S2',
  'S3',
  'S4',
  'S5',
  'S6',
  'S7',
  'S8',
] as const;

export type DiscoveryStage = (typeof DISCOVERY_STAGES)[number];

export type DiscoveryConversationStatus =
  | 'ACTIVE'
  | 'CANCELLED'
  | 'COMPLETED';

export type DiscoveryQuestionStatus =
  | 'NOT_EVALUATED'
  | 'ASKED'
  | 'ANSWERED'
  | 'SKIPPED'
  | 'UNKNOWN'
  | 'OMITTED'
  | 'NEEDS_CLARIFICATION';

export type DiscoveryDataSource =
  | 'SELF_REPORTED'
  | 'PROXY_REPORTED'
  | 'OBSERVED'
  | 'ASSESSED'
  | 'AI_HYPOTHESIS'
  | 'UNKNOWN';

export type DiscoveryAuthorizationStatus =
  | 'CONFIRMED'
  | 'DENIED'
  | 'UNKNOWN';

export type DiscoverySummaryReviewStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED';

export interface ThirdPartyAuthorization {
  relationship: string;
  authorityStatus: DiscoveryAuthorizationStatus;
  consentStatus: DiscoveryAuthorizationStatus;
}

export interface DiscoverySessionState {
  sessionId: string;
  stage: DiscoveryStage;
  status: DiscoveryConversationStatus;
  respondentId: string;
  subjectId: string | null;
  thirdPartyAuthorization: ThirdPartyAuthorization | null;
  summaryReview: DiscoverySummaryReviewStatus;
}

export interface CreateDiscoverySessionInput {
  sessionId: string;
  respondentId: string;
  subjectId?: string;
}

export interface AdvanceDiscoveryInput {
  subjectId?: string;
  thirdPartyAuthorization?: ThirdPartyAuthorization;
}

export type DiscoveryTransitionErrorCode =
  | 'INVALID_SESSION_INPUT'
  | 'SESSION_NOT_ACTIVE'
  | 'SESSION_ALREADY_COMPLETED'
  | 'SUBJECT_REQUIRED'
  | 'THIRD_PARTY_AUTHORIZATION_REQUIRED'
  | 'THIRD_PARTY_AUTHORIZATION_DENIED'
  | 'SUMMARY_CONFIRMATION_REQUIRED'
  | 'INVALID_SUMMARY_REVIEW_STAGE';