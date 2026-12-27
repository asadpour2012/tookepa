import type { IdentityAnalysis, IdentityField } from './identity-semantic-analyzer.js';

export interface IdentityConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface IdentityConversationContext {
  locale?: 'fa' | 'en' | 'ar' | 'zh';
  turns: IdentityConversationTurn[];
}

export type IdentitySubjectOwner = 'account_owner' | 'third_party' | 'unknown';

export interface IdentityContextEvaluation extends IdentityAnalysis {
  subjectOwner: IdentitySubjectOwner;
  evidence: string[];
  usedContext: boolean;
  abstain: boolean;
}

export interface IdentityLocalModelRequest {
  locale: 'fa' | 'en' | 'ar' | 'zh';
  expectedField: IdentityField;
  missingFields: IdentityField[];
  answer: string;
  turns: IdentityConversationTurn[];
}

export interface IdentityLocalModelSuggestion {
  intent: 'identity_answer' | 'greeting' | 'thanks' | 'acknowledgement' | 'unrelated' | 'ambiguous';
  subjectOwner: IdentitySubjectOwner;
  fields: Partial<Record<IdentityField, string>>;
  confidence: 'high' | 'medium' | 'low';
  evidence: string[];
  abstain: boolean;
}
