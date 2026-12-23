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
  | 'PAUSED'
  | 'CANCELLED'
  | 'COMPLETED';

export type DiscoveryAnswerStatus =
  | 'ANSWERED'
  | 'SKIPPED'
  | 'UNKNOWN'
  | 'OMITTED'
  | 'NEEDS_CLARIFICATION';

export interface DiscoveryVerifiedAttribution {
  actorAccountId: string;
  discoverySubjectId: string;
  profileSubjectId: string;
  contributorSubjectId: string;
  sourceType: Exclude<DiscoveryDataSource, 'UNKNOWN'>;
  resolutionRef: string;
  resolvedAt: string;
}

export interface DiscoveryAnswerRecord {
  id: string;
  sessionId: string;
  questionId: string;
  subjectId: string | null;
  respondentId: string;
  actorId: string;
  contributorId: string | null;
  attribution?: DiscoveryVerifiedAttribution | null;
  status: DiscoveryAnswerStatus;
  value?: string | string[];
  sourceType: DiscoveryDataSource;
  recordedAt: string;
  revision: number;
  supersedesId: string | null;
  validity: 'CURRENT' | 'SUPERSEDED' | 'REVIEW_REQUIRED';
}

export type DiscoverySummarySectionId =
  | 'OVERVIEW'
  | 'INTERESTS'
  | 'STRENGTHS'
  | 'GOAL'
  | 'NEXT_STEP';

export type DiscoverySummarySectionStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED';

export interface DiscoverySummaryReviewAggregate {
  revisionId: string;
  sections: Record<
    DiscoverySummarySectionId,
    DiscoverySummarySectionStatus
  >;
  requiresRevision: boolean;
}

export interface DiscoverySessionAggregate {
  state: DiscoverySessionState;
  answers: DiscoveryAnswerRecord[];
  clarificationCount: number;
  summary: DiscoverySummaryReviewAggregate | null;
}

export interface DiscoveryCommandReceipt<T = unknown> {
  commandId: string;
  fingerprint: string;
  result: T;
}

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