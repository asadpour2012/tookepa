import { Inject, Injectable, Optional } from '@nestjs/common';
import { IDENTITY_SEMANTIC_CLASSIFIER } from './identity-semantic-analyzer.js';
import type { IdentitySemanticClassifier } from './identity-semantic-analyzer.js';
import {
  IDENTITY_LOCAL_MODEL,
  type IdentityLocalModel,
} from './identity-local-model.js';
import type {
  IdentityContextEvaluation,
  IdentityConversationContext,
  IdentityConversationTurn,
  IdentityLocalModelSuggestion,
  IdentitySubjectOwner,
} from './identity-context.types.js';
import type { IdentityField } from './identity-semantic-analyzer.js';

const THIRD_PARTY_PATTERNS = [
  /(?:برای|واسه)\s+(?:پسرم|دخترم|فرزندم|همسرم|دوستم|مادرم|پدرم|خواهرم|برادرم|مراجعم)/u,
  /(?:اسم|نام)\s+(?:پسرم|دخترم|فرزندم|همسرم|دوستم)\s*(?:اش|ش)?\s*(?:است|هست|ه)/u,
  /\b(?:my son|my daughter|my child|my friend|my wife|my husband|my client|my colleague|my brother|my sister|my mother|my father|my student|my parent)\b/iu,
  /\b(?:his name|her name|their name)\s+is\b/iu,
  /(?:اسم|اسمُ)\s+(?:ابني|ابنتي|صديقي|صديقتي|زوجي|زوجتي)/u,
  /(?:我|想)\s*(?:问|咨询)\s*(?:我)?(?:儿子|女儿|朋友)/u,
  /(?:我儿子|我女儿|我朋友)(?:的名字|叫)/u,
];

const DEFER_PATTERNS = [
  /(?:فامیلی|نام خانوادگی)(?:م)?\s*(?:رو|را)?\s*(?:بعداً|بعدا|بعد|بعدتر).{0,12}(?:میگم|می‌گم|می‌نویسم|میگویم)?/u,
  /\b(?:i will|i'll) (?:tell|give) (?:you )?(?:my )?(?:last name|surname) later\b/iu,
  /(?:اسم العائلة|لقبي).{0,12}(?:لاحقاً|لاحقا|بعداً)/u,
  /(?:姓氏).{0,8}(?:以后|稍后)/u,
];

const GREETING_PREFIX = /^(?:(?:سلام|درود|hi|hello|hey|مرحبا|أهلا|你好|您好)[\s،,!.؛;:：-]*)+/iu;
const THANKS_PREFIX = /^(?:(?:ممنونم?|متشکرم|مرسی|سپاس|thanks|thank you|شكرا|شكرًا|谢谢)[\s،,!.؛;:：-]*)+/iu;
const CORRECTION_PREFIX = /^(?:اسمم\s*(?:را|رو)?\s*(?:اشتباه|غلط)\s*(?:نوشتی|گفتی|ثبت کردی)|نامم\s*(?:را|رو)?\s*(?:اشتباه|غلط)\s*(?:نوشتی|گفتی|ثبت کردی)|you got my name wrong|my name was entered incorrectly|اسمي كُتب خطأ|你把我的名字写错了)[\s،,!.؛;:：-]*/iu;

@Injectable()
export class IdentityContextEvaluator {
  constructor(
    @Inject(IDENTITY_SEMANTIC_CLASSIFIER)
    private readonly analyzer: IdentitySemanticClassifier,
    @Optional() @Inject(IDENTITY_LOCAL_MODEL)
    private readonly localModel?: IdentityLocalModel,
  ) {}

  async evaluate(
    answer: string,
    expectedField: IdentityField,
    missingFields: IdentityField[],
    context?: IdentityConversationContext,
  ): Promise<IdentityContextEvaluation> {
    const turns = this.sanitizeTurns(context?.turns);
    const locale = context?.locale ?? 'fa';

    if (THIRD_PARTY_PATTERNS.some((pattern) => pattern.test(answer))) {
      return this.reject('unrelated', 'third_party', 'unrelated_statement');
    }

    if (DEFER_PATTERNS.some((pattern) => pattern.test(answer))) {
      return this.reject('ambiguous', 'account_owner', 'ambiguous_response');
    }

    // Classify the complete answer before removing polite prefixes; otherwise
    // the remainder of a greeting/thanks phrase can look like a multiword name.
    const rawIntent = this.analyzer.analyze(answer, expectedField);
    if (['greeting', 'thanks', 'acknowledgement'].includes(rawIntent.intent)) {
      return this.reject(rawIntent.intent, 'unknown', rawIntent.reason);
    }

    const modelSuggestion = this.localModel
      ? await this.localModel.suggest({
          locale,
          expectedField,
          missingFields,
          answer,
          turns,
        })
      : null;
    const modelResult = this.validateModelSuggestion(modelSuggestion, answer, expectedField, missingFields);
    if (modelResult) return { ...modelResult, usedContext: turns.length > 0 };

    const cleaned = this.cleanConversationalPrefix(answer);
    const corrected = cleaned.replace(CORRECTION_PREFIX, '').trim();
    const sourceText = corrected || cleaned;
    const direct = this.analyzer.analyze(sourceText, expectedField);
    const conversationalSelfName = this.extractConversationalSelfName(sourceText);
    if (conversationalSelfName && missingFields.includes(expectedField)) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { [expectedField]: conversationalSelfName },
        source: 'explicit',
        reason: 'explicit_name',
        subjectOwner: 'account_owner',
        evidence: [conversationalSelfName],
        usedContext: turns.length > 0,
        abstain: false,
      };
    }

    if (direct.intent === 'identity_answer' && direct.confidence === 'high') {
      return {
        ...direct,
        subjectOwner: 'account_owner',
        evidence: [sourceText],
        usedContext: turns.length > 0,
        abstain: false,
      };
    }

    const referenced = this.resolvePreviouslyProvidedFirstName(answer, turns);
    if (referenced && expectedField === 'firstName' && missingFields.includes('firstName')) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { firstName: referenced },
        source: 'explicit',
        reason: 'explicit_name',
        subjectOwner: 'account_owner',
        evidence: [referenced],
        usedContext: true,
        abstain: false,
      };
    }

    return {
      ...direct,
      subjectOwner: 'unknown',
      evidence: [],
      usedContext: turns.length > 0,
      abstain: true,
    };
  }

  private validateModelSuggestion(
    suggestion: IdentityLocalModelSuggestion | null,
    answer: string,
    expectedField: IdentityField,
    missingFields: IdentityField[],
  ): IdentityContextEvaluation | null {
    if (
      !suggestion ||
      suggestion.abstain ||
      suggestion.intent !== 'identity_answer' ||
      suggestion.subjectOwner !== 'account_owner' ||
      suggestion.confidence !== 'high'
    ) return null;

    const evidence = suggestion.evidence.filter((span) =>
      span.length > 0 && answer.includes(span),
    );
    if (!evidence.length) return null;

    const fields: Partial<Record<IdentityField, string>> = {};
    for (const field of ['firstName', 'lastName'] as const) {
      const candidate = suggestion.fields[field];
      if (!candidate || !missingFields.includes(field) || !this.analyzer.isStoredName(candidate, field)) continue;
      if (!evidence.some((span) => span.includes(candidate)) && !answer.includes(candidate)) continue;
      fields[field] = candidate;
    }

    if (!fields[expectedField]) return null;
    if (Object.keys(fields).length > 1 && !(['firstName', 'lastName'] as IdentityField[]).every((field) => missingFields.includes(field))) {
      return null;
    }
    if (!this.hasAccountOwnerEvidence(answer, fields)) return null;

    return {
      intent: 'identity_answer',
      confidence: 'high',
      fields,
      source: 'explicit',
      reason: 'explicit_name',
      subjectOwner: 'account_owner',
      evidence,
      usedContext: false,
      abstain: false,
    };
  }



  private hasAccountOwnerEvidence(
    answer: string,
    fields: Partial<Record<IdentityField, string>>,
  ): boolean {
    const normalized = answer.normalize('NFC').trim().replace(/[.!؟?،,؛;]+$/gu, '');
    const firstName = fields.firstName;
    const lastName = fields.lastName;
    const names = [firstName, lastName].filter((value): value is string => Boolean(value));
    const plainNameReplies = [
      [firstName, lastName].filter(Boolean).join(' '),
      [lastName, firstName].filter(Boolean).join(' '),
    ].filter(Boolean);
    if (plainNameReplies.includes(normalized)) return true;

    const lower = normalized.toLocaleLowerCase();
    return names.some((name) => {
      const candidate = name.toLocaleLowerCase();
      const phrases = [
        'my name is ' + candidate,
        'my first name is ' + candidate,
        'i am ' + candidate,
        "i'm " + candidate,
        'i go by ' + candidate,
        "i'm the same " + candidate,
        'اسمم ' + name,
        'نامم ' + name,
        'اسم من ' + name,
        'نام من ' + name,
        'من ' + name,
        'من همون ' + name,
        'من همان ' + name,
        name + ' هستم',
        name + ' ام',
        'اسمي ' + name,
        'أنا ' + name,
        'انا ' + name,
        '我叫' + name,
        '我是' + name,
        '我的名字是' + name,
      ];
      return phrases.some((phrase) => lower.includes(phrase.toLocaleLowerCase()));
    });
  }


  private extractConversationalSelfName(value: string): string | null {
    const match = value.match(/^([\p{L}\p{M}‌-]{2,40}?)\s+(?:هستم|ام)$/u);
    if (!match?.[1]) return null;
    const candidate = match[1];
    const nonNames = new Set([
      'خوب', 'خوبم', 'آماده', 'آمادم', 'دانشجو', 'دانش‌آموز',
      'student', 'fine', 'good', 'ready', 'okay',
      'مهندس', 'پزشک', 'معلم', 'دانشجو', 'دانش‌آموز', 'وکیل', 'کارمند', 'مدیر',
      'برنامه‌نویس', 'طراح', 'پرستار', 'هنرمند', 'راننده', 'فروشنده', 'مشاور',
      'استاد', 'کارگر', 'حسابدار', 'نویسنده', 'مترجم', 'پژوهشگر', 'توسعه‌دهنده',
    ]);
    if (nonNames.has(candidate.toLocaleLowerCase())) return null;
    return this.analyzer.isStoredName(candidate, 'firstName') ? candidate : null;
  }

  private resolvePreviouslyProvidedFirstName(
    answer: string,
    turns: IdentityConversationTurn[],
  ): string | null {
    const match = answer.match(/(?:من\s+همون|من همان|همان|همون)\s+([\p{L}\p{M}‌-]{2,40}?)(?:م|\s+هستم)?(?:\s+که\s+(?:قبلاً|قبلا|پیشتر|previously|before).*)?$/iu);
    if (!match?.[1]) return null;
    const candidate = match[1];
    if (!this.analyzer.isStoredName(candidate, 'firstName')) return null;
    const askedForFirstName = turns.some((turn) =>
      turn.role === 'assistant' && /(?:نام کوچک|اسم کوچک|first name|الاسم الأول|名字)/iu.test(turn.content),
    );
    const escapedCandidate = candidate.replace(/[.*+?^${}()|[\]\\]/gu, '\\    const previouslySaid = turns.some((turn) =>
      turn.role === 'user' && turn.content.includes(candidate),
    );');
    const selfIntroductionPatterns = [
      new RegExp(`^(?:اسمم|نامم|اسم من|نام من)\\s+${escapedCandidate}(?:\\s+(?:است|هست))?import { Inject, Injectable, Optional } from '@nestjs/common';
import { IDENTITY_SEMANTIC_CLASSIFIER } from './identity-semantic-analyzer.js';
import type { IdentitySemanticClassifier } from './identity-semantic-analyzer.js';
import {
  IDENTITY_LOCAL_MODEL,
  type IdentityLocalModel,
} from './identity-local-model.js';
import type {
  IdentityContextEvaluation,
  IdentityConversationContext,
  IdentityConversationTurn,
  IdentityLocalModelSuggestion,
  IdentitySubjectOwner,
} from './identity-context.types.js';
import type { IdentityField } from './identity-semantic-analyzer.js';

const THIRD_PARTY_PATTERNS = [
  /(?:برای|واسه)\s+(?:پسرم|دخترم|فرزندم|همسرم|دوستم|مادرم|پدرم|خواهرم|برادرم|مراجعم)/u,
  /(?:اسم|نام)\s+(?:پسرم|دخترم|فرزندم|همسرم|دوستم)\s*(?:اش|ش)?\s*(?:است|هست|ه)/u,
  /\b(?:my son|my daughter|my child|my friend|my wife|my husband|my client|my colleague|my brother|my sister|my mother|my father|my student|my parent)\b/iu,
  /\b(?:his name|her name|their name)\s+is\b/iu,
  /(?:اسم|اسمُ)\s+(?:ابني|ابنتي|صديقي|صديقتي|زوجي|زوجتي)/u,
  /(?:我|想)\s*(?:问|咨询)\s*(?:我)?(?:儿子|女儿|朋友)/u,
  /(?:我儿子|我女儿|我朋友)(?:的名字|叫)/u,
];

const DEFER_PATTERNS = [
  /(?:فامیلی|نام خانوادگی)(?:م)?\s*(?:رو|را)?\s*(?:بعداً|بعدا|بعد|بعدتر).{0,12}(?:میگم|می‌گم|می‌نویسم|میگویم)?/u,
  /\b(?:i will|i'll) (?:tell|give) (?:you )?(?:my )?(?:last name|surname) later\b/iu,
  /(?:اسم العائلة|لقبي).{0,12}(?:لاحقاً|لاحقا|بعداً)/u,
  /(?:姓氏).{0,8}(?:以后|稍后)/u,
];

const GREETING_PREFIX = /^(?:(?:سلام|درود|hi|hello|hey|مرحبا|أهلا|你好|您好)[\s،,!.؛;:：-]*)+/iu;
const THANKS_PREFIX = /^(?:(?:ممنونم?|متشکرم|مرسی|سپاس|thanks|thank you|شكرا|شكرًا|谢谢)[\s،,!.؛;:：-]*)+/iu;
const CORRECTION_PREFIX = /^(?:اسمم\s*(?:را|رو)?\s*(?:اشتباه|غلط)\s*(?:نوشتی|گفتی|ثبت کردی)|نامم\s*(?:را|رو)?\s*(?:اشتباه|غلط)\s*(?:نوشتی|گفتی|ثبت کردی)|you got my name wrong|my name was entered incorrectly|اسمي كُتب خطأ|你把我的名字写错了)[\s،,!.؛;:：-]*/iu;

@Injectable()
export class IdentityContextEvaluator {
  constructor(
    @Inject(IDENTITY_SEMANTIC_CLASSIFIER)
    private readonly analyzer: IdentitySemanticClassifier,
    @Optional() @Inject(IDENTITY_LOCAL_MODEL)
    private readonly localModel?: IdentityLocalModel,
  ) {}

  async evaluate(
    answer: string,
    expectedField: IdentityField,
    missingFields: IdentityField[],
    context?: IdentityConversationContext,
  ): Promise<IdentityContextEvaluation> {
    const turns = this.sanitizeTurns(context?.turns);
    const locale = context?.locale ?? 'fa';

    if (THIRD_PARTY_PATTERNS.some((pattern) => pattern.test(answer))) {
      return this.reject('unrelated', 'third_party', 'unrelated_statement');
    }

    if (DEFER_PATTERNS.some((pattern) => pattern.test(answer))) {
      return this.reject('ambiguous', 'account_owner', 'ambiguous_response');
    }

    // Classify the complete answer before removing polite prefixes; otherwise
    // the remainder of a greeting/thanks phrase can look like a multiword name.
    const rawIntent = this.analyzer.analyze(answer, expectedField);
    if (['greeting', 'thanks', 'acknowledgement'].includes(rawIntent.intent)) {
      return this.reject(rawIntent.intent, 'unknown', rawIntent.reason);
    }

    const modelSuggestion = this.localModel
      ? await this.localModel.suggest({
          locale,
          expectedField,
          missingFields,
          answer,
          turns,
        })
      : null;
    const modelResult = this.validateModelSuggestion(modelSuggestion, answer, expectedField, missingFields);
    if (modelResult) return { ...modelResult, usedContext: turns.length > 0 };

    const cleaned = this.cleanConversationalPrefix(answer);
    const corrected = cleaned.replace(CORRECTION_PREFIX, '').trim();
    const sourceText = corrected || cleaned;
    const direct = this.analyzer.analyze(sourceText, expectedField);
    const conversationalSelfName = this.extractConversationalSelfName(sourceText);
    if (conversationalSelfName && missingFields.includes(expectedField)) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { [expectedField]: conversationalSelfName },
        source: 'explicit',
        reason: 'explicit_name',
        subjectOwner: 'account_owner',
        evidence: [conversationalSelfName],
        usedContext: turns.length > 0,
        abstain: false,
      };
    }

    if (direct.intent === 'identity_answer' && direct.confidence === 'high') {
      return {
        ...direct,
        subjectOwner: 'account_owner',
        evidence: [sourceText],
        usedContext: turns.length > 0,
        abstain: false,
      };
    }

    const referenced = this.resolvePreviouslyProvidedFirstName(answer, turns);
    if (referenced && expectedField === 'firstName' && missingFields.includes('firstName')) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { firstName: referenced },
        source: 'explicit',
        reason: 'explicit_name',
        subjectOwner: 'account_owner',
        evidence: [referenced],
        usedContext: true,
        abstain: false,
      };
    }

    return {
      ...direct,
      subjectOwner: 'unknown',
      evidence: [],
      usedContext: turns.length > 0,
      abstain: true,
    };
  }

  private validateModelSuggestion(
    suggestion: IdentityLocalModelSuggestion | null,
    answer: string,
    expectedField: IdentityField,
    missingFields: IdentityField[],
  ): IdentityContextEvaluation | null {
    if (
      !suggestion ||
      suggestion.abstain ||
      suggestion.intent !== 'identity_answer' ||
      suggestion.subjectOwner !== 'account_owner' ||
      suggestion.confidence !== 'high'
    ) return null;

    const evidence = suggestion.evidence.filter((span) =>
      span.length > 0 && answer.includes(span),
    );
    if (!evidence.length) return null;

    const fields: Partial<Record<IdentityField, string>> = {};
    for (const field of ['firstName', 'lastName'] as const) {
      const candidate = suggestion.fields[field];
      if (!candidate || !missingFields.includes(field) || !this.analyzer.isStoredName(candidate, field)) continue;
      if (!evidence.some((span) => span.includes(candidate)) && !answer.includes(candidate)) continue;
      fields[field] = candidate;
    }

    if (!fields[expectedField]) return null;
    if (Object.keys(fields).length > 1 && !(['firstName', 'lastName'] as IdentityField[]).every((field) => missingFields.includes(field))) {
      return null;
    }
    if (!this.hasAccountOwnerEvidence(answer, fields)) return null;

    return {
      intent: 'identity_answer',
      confidence: 'high',
      fields,
      source: 'explicit',
      reason: 'explicit_name',
      subjectOwner: 'account_owner',
      evidence,
      usedContext: false,
      abstain: false,
    };
  }



  private hasAccountOwnerEvidence(
    answer: string,
    fields: Partial<Record<IdentityField, string>>,
  ): boolean {
    const normalized = answer.normalize('NFC').trim().replace(/[.!؟?،,؛;]+$/gu, '');
    const firstName = fields.firstName;
    const lastName = fields.lastName;
    const names = [firstName, lastName].filter((value): value is string => Boolean(value));
    const plainNameReplies = [
      [firstName, lastName].filter(Boolean).join(' '),
      [lastName, firstName].filter(Boolean).join(' '),
    ].filter(Boolean);
    if (plainNameReplies.includes(normalized)) return true;

    const lower = normalized.toLocaleLowerCase();
    return names.some((name) => {
      const candidate = name.toLocaleLowerCase();
      const phrases = [
        'my name is ' + candidate,
        'my first name is ' + candidate,
        'i am ' + candidate,
        "i'm " + candidate,
        'i go by ' + candidate,
        "i'm the same " + candidate,
        'اسمم ' + name,
        'نامم ' + name,
        'اسم من ' + name,
        'نام من ' + name,
        'من ' + name,
        'من همون ' + name,
        'من همان ' + name,
        name + ' هستم',
        name + ' ام',
        'اسمي ' + name,
        'أنا ' + name,
        'انا ' + name,
        '我叫' + name,
        '我是' + name,
        '我的名字是' + name,
      ];
      return phrases.some((phrase) => lower.includes(phrase.toLocaleLowerCase()));
    });
  }


  private extractConversationalSelfName(value: string): string | null {
    const match = value.match(/^([\p{L}\p{M}‌-]{2,40}?)\s+(?:هستم|ام)$/u);
    if (!match?.[1]) return null;
    const candidate = match[1];
    const nonNames = new Set([
      'خوب', 'خوبم', 'آماده', 'آمادم', 'دانشجو', 'دانش‌آموز',
      'student', 'fine', 'good', 'ready', 'okay',
      'مهندس', 'پزشک', 'معلم', 'دانشجو', 'دانش‌آموز', 'وکیل', 'کارمند', 'مدیر',
      'برنامه‌نویس', 'طراح', 'پرستار', 'هنرمند', 'راننده', 'فروشنده', 'مشاور',
      'استاد', 'کارگر', 'حسابدار', 'نویسنده', 'مترجم', 'پژوهشگر', 'توسعه‌دهنده',
    ]);
    if (nonNames.has(candidate.toLocaleLowerCase())) return null;
    return this.analyzer.isStoredName(candidate, 'firstName') ? candidate : null;
  }

  private resolvePreviouslyProvidedFirstName(
    answer: string,
    turns: IdentityConversationTurn[],
  ): string | null {
    const match = answer.match(/(?:من\s+همون|من همان|همان|همون)\s+([\p{L}\p{M}‌-]{2,40}?)(?:م|\s+هستم)?(?:\s+که\s+(?:قبلاً|قبلا|پیشتر|previously|before).*)?$/iu);
    if (!match?.[1]) return null;
    const candidate = match[1];
    if (!this.analyzer.isStoredName(candidate, 'firstName')) return null;
    const askedForFirstName = turns.some((turn) =>
      turn.role === 'assistant' && /(?:نام کوچک|اسم کوچک|first name|الاسم الأول|名字)/iu.test(turn.content),
    );
, 'u'),
      new RegExp(`^(?:من\\s+)?${escapedCandidate}\\s+(?:هستم|ام)import { Inject, Injectable, Optional } from '@nestjs/common';
import { IDENTITY_SEMANTIC_CLASSIFIER } from './identity-semantic-analyzer.js';
import type { IdentitySemanticClassifier } from './identity-semantic-analyzer.js';
import {
  IDENTITY_LOCAL_MODEL,
  type IdentityLocalModel,
} from './identity-local-model.js';
import type {
  IdentityContextEvaluation,
  IdentityConversationContext,
  IdentityConversationTurn,
  IdentityLocalModelSuggestion,
  IdentitySubjectOwner,
} from './identity-context.types.js';
import type { IdentityField } from './identity-semantic-analyzer.js';

const THIRD_PARTY_PATTERNS = [
  /(?:برای|واسه)\s+(?:پسرم|دخترم|فرزندم|همسرم|دوستم|مادرم|پدرم|خواهرم|برادرم|مراجعم)/u,
  /(?:اسم|نام)\s+(?:پسرم|دخترم|فرزندم|همسرم|دوستم)\s*(?:اش|ش)?\s*(?:است|هست|ه)/u,
  /\b(?:my son|my daughter|my child|my friend|my wife|my husband|my client|my colleague|my brother|my sister|my mother|my father|my student|my parent)\b/iu,
  /\b(?:his name|her name|their name)\s+is\b/iu,
  /(?:اسم|اسمُ)\s+(?:ابني|ابنتي|صديقي|صديقتي|زوجي|زوجتي)/u,
  /(?:我|想)\s*(?:问|咨询)\s*(?:我)?(?:儿子|女儿|朋友)/u,
  /(?:我儿子|我女儿|我朋友)(?:的名字|叫)/u,
];

const DEFER_PATTERNS = [
  /(?:فامیلی|نام خانوادگی)(?:م)?\s*(?:رو|را)?\s*(?:بعداً|بعدا|بعد|بعدتر).{0,12}(?:میگم|می‌گم|می‌نویسم|میگویم)?/u,
  /\b(?:i will|i'll) (?:tell|give) (?:you )?(?:my )?(?:last name|surname) later\b/iu,
  /(?:اسم العائلة|لقبي).{0,12}(?:لاحقاً|لاحقا|بعداً)/u,
  /(?:姓氏).{0,8}(?:以后|稍后)/u,
];

const GREETING_PREFIX = /^(?:(?:سلام|درود|hi|hello|hey|مرحبا|أهلا|你好|您好)[\s،,!.؛;:：-]*)+/iu;
const THANKS_PREFIX = /^(?:(?:ممنونم?|متشکرم|مرسی|سپاس|thanks|thank you|شكرا|شكرًا|谢谢)[\s،,!.؛;:：-]*)+/iu;
const CORRECTION_PREFIX = /^(?:اسمم\s*(?:را|رو)?\s*(?:اشتباه|غلط)\s*(?:نوشتی|گفتی|ثبت کردی)|نامم\s*(?:را|رو)?\s*(?:اشتباه|غلط)\s*(?:نوشتی|گفتی|ثبت کردی)|you got my name wrong|my name was entered incorrectly|اسمي كُتب خطأ|你把我的名字写错了)[\s،,!.؛;:：-]*/iu;

@Injectable()
export class IdentityContextEvaluator {
  constructor(
    @Inject(IDENTITY_SEMANTIC_CLASSIFIER)
    private readonly analyzer: IdentitySemanticClassifier,
    @Optional() @Inject(IDENTITY_LOCAL_MODEL)
    private readonly localModel?: IdentityLocalModel,
  ) {}

  async evaluate(
    answer: string,
    expectedField: IdentityField,
    missingFields: IdentityField[],
    context?: IdentityConversationContext,
  ): Promise<IdentityContextEvaluation> {
    const turns = this.sanitizeTurns(context?.turns);
    const locale = context?.locale ?? 'fa';

    if (THIRD_PARTY_PATTERNS.some((pattern) => pattern.test(answer))) {
      return this.reject('unrelated', 'third_party', 'unrelated_statement');
    }

    if (DEFER_PATTERNS.some((pattern) => pattern.test(answer))) {
      return this.reject('ambiguous', 'account_owner', 'ambiguous_response');
    }

    // Classify the complete answer before removing polite prefixes; otherwise
    // the remainder of a greeting/thanks phrase can look like a multiword name.
    const rawIntent = this.analyzer.analyze(answer, expectedField);
    if (['greeting', 'thanks', 'acknowledgement'].includes(rawIntent.intent)) {
      return this.reject(rawIntent.intent, 'unknown', rawIntent.reason);
    }

    const modelSuggestion = this.localModel
      ? await this.localModel.suggest({
          locale,
          expectedField,
          missingFields,
          answer,
          turns,
        })
      : null;
    const modelResult = this.validateModelSuggestion(modelSuggestion, answer, expectedField, missingFields);
    if (modelResult) return { ...modelResult, usedContext: turns.length > 0 };

    const cleaned = this.cleanConversationalPrefix(answer);
    const corrected = cleaned.replace(CORRECTION_PREFIX, '').trim();
    const sourceText = corrected || cleaned;
    const direct = this.analyzer.analyze(sourceText, expectedField);
    const conversationalSelfName = this.extractConversationalSelfName(sourceText);
    if (conversationalSelfName && missingFields.includes(expectedField)) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { [expectedField]: conversationalSelfName },
        source: 'explicit',
        reason: 'explicit_name',
        subjectOwner: 'account_owner',
        evidence: [conversationalSelfName],
        usedContext: turns.length > 0,
        abstain: false,
      };
    }

    if (direct.intent === 'identity_answer' && direct.confidence === 'high') {
      return {
        ...direct,
        subjectOwner: 'account_owner',
        evidence: [sourceText],
        usedContext: turns.length > 0,
        abstain: false,
      };
    }

    const referenced = this.resolvePreviouslyProvidedFirstName(answer, turns);
    if (referenced && expectedField === 'firstName' && missingFields.includes('firstName')) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { firstName: referenced },
        source: 'explicit',
        reason: 'explicit_name',
        subjectOwner: 'account_owner',
        evidence: [referenced],
        usedContext: true,
        abstain: false,
      };
    }

    return {
      ...direct,
      subjectOwner: 'unknown',
      evidence: [],
      usedContext: turns.length > 0,
      abstain: true,
    };
  }

  private validateModelSuggestion(
    suggestion: IdentityLocalModelSuggestion | null,
    answer: string,
    expectedField: IdentityField,
    missingFields: IdentityField[],
  ): IdentityContextEvaluation | null {
    if (
      !suggestion ||
      suggestion.abstain ||
      suggestion.intent !== 'identity_answer' ||
      suggestion.subjectOwner !== 'account_owner' ||
      suggestion.confidence !== 'high'
    ) return null;

    const evidence = suggestion.evidence.filter((span) =>
      span.length > 0 && answer.includes(span),
    );
    if (!evidence.length) return null;

    const fields: Partial<Record<IdentityField, string>> = {};
    for (const field of ['firstName', 'lastName'] as const) {
      const candidate = suggestion.fields[field];
      if (!candidate || !missingFields.includes(field) || !this.analyzer.isStoredName(candidate, field)) continue;
      if (!evidence.some((span) => span.includes(candidate)) && !answer.includes(candidate)) continue;
      fields[field] = candidate;
    }

    if (!fields[expectedField]) return null;
    if (Object.keys(fields).length > 1 && !(['firstName', 'lastName'] as IdentityField[]).every((field) => missingFields.includes(field))) {
      return null;
    }
    if (!this.hasAccountOwnerEvidence(answer, fields)) return null;

    return {
      intent: 'identity_answer',
      confidence: 'high',
      fields,
      source: 'explicit',
      reason: 'explicit_name',
      subjectOwner: 'account_owner',
      evidence,
      usedContext: false,
      abstain: false,
    };
  }



  private hasAccountOwnerEvidence(
    answer: string,
    fields: Partial<Record<IdentityField, string>>,
  ): boolean {
    const normalized = answer.normalize('NFC').trim().replace(/[.!؟?،,؛;]+$/gu, '');
    const firstName = fields.firstName;
    const lastName = fields.lastName;
    const names = [firstName, lastName].filter((value): value is string => Boolean(value));
    const plainNameReplies = [
      [firstName, lastName].filter(Boolean).join(' '),
      [lastName, firstName].filter(Boolean).join(' '),
    ].filter(Boolean);
    if (plainNameReplies.includes(normalized)) return true;

    const lower = normalized.toLocaleLowerCase();
    return names.some((name) => {
      const candidate = name.toLocaleLowerCase();
      const phrases = [
        'my name is ' + candidate,
        'my first name is ' + candidate,
        'i am ' + candidate,
        "i'm " + candidate,
        'i go by ' + candidate,
        "i'm the same " + candidate,
        'اسمم ' + name,
        'نامم ' + name,
        'اسم من ' + name,
        'نام من ' + name,
        'من ' + name,
        'من همون ' + name,
        'من همان ' + name,
        name + ' هستم',
        name + ' ام',
        'اسمي ' + name,
        'أنا ' + name,
        'انا ' + name,
        '我叫' + name,
        '我是' + name,
        '我的名字是' + name,
      ];
      return phrases.some((phrase) => lower.includes(phrase.toLocaleLowerCase()));
    });
  }


  private extractConversationalSelfName(value: string): string | null {
    const match = value.match(/^([\p{L}\p{M}‌-]{2,40}?)\s+(?:هستم|ام)$/u);
    if (!match?.[1]) return null;
    const candidate = match[1];
    const nonNames = new Set([
      'خوب', 'خوبم', 'آماده', 'آمادم', 'دانشجو', 'دانش‌آموز',
      'student', 'fine', 'good', 'ready', 'okay',
      'مهندس', 'پزشک', 'معلم', 'دانشجو', 'دانش‌آموز', 'وکیل', 'کارمند', 'مدیر',
      'برنامه‌نویس', 'طراح', 'پرستار', 'هنرمند', 'راننده', 'فروشنده', 'مشاور',
      'استاد', 'کارگر', 'حسابدار', 'نویسنده', 'مترجم', 'پژوهشگر', 'توسعه‌دهنده',
    ]);
    if (nonNames.has(candidate.toLocaleLowerCase())) return null;
    return this.analyzer.isStoredName(candidate, 'firstName') ? candidate : null;
  }

  private resolvePreviouslyProvidedFirstName(
    answer: string,
    turns: IdentityConversationTurn[],
  ): string | null {
    const match = answer.match(/(?:من\s+همون|من همان|همان|همون)\s+([\p{L}\p{M}‌-]{2,40}?)(?:م|\s+هستم)?(?:\s+که\s+(?:قبلاً|قبلا|پیشتر|previously|before).*)?$/iu);
    if (!match?.[1]) return null;
    const candidate = match[1];
    if (!this.analyzer.isStoredName(candidate, 'firstName')) return null;
    const askedForFirstName = turns.some((turn) =>
      turn.role === 'assistant' && /(?:نام کوچک|اسم کوچک|first name|الاسم الأول|名字)/iu.test(turn.content),
    );
, 'u'),
    ];
    const previouslySaid = turns.some((turn) =>
      turn.role === 'user' &&
      selfIntroductionPatterns.some((pattern) => pattern.test(turn.content.normalize('NFC').trim())),
    );
    return askedForFirstName && previouslySaid ? candidate : null;
  }

  private cleanConversationalPrefix(value: string): string {
    let result = value.normalize('NFC').trim();
    for (let index = 0; index < 3; index += 1) {
      const next = result.replace(GREETING_PREFIX, '').replace(THANKS_PREFIX, '').trim();
      if (next === result) break;
      result = next;
    }
    return result;
  }

  private sanitizeTurns(input: unknown): IdentityConversationTurn[] {
    if (!Array.isArray(input)) return [];
    return input
      .slice(-8)
      .filter((item): item is IdentityConversationTurn =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as IdentityConversationTurn).role === 'user' || (item as IdentityConversationTurn).role === 'assistant') &&
        typeof (item as IdentityConversationTurn).content === 'string',
      )
      .map((item) => ({
        role: item.role,
        content: item.content.slice(0, 500),
      }));
  }

  private reject(
    intent: IdentityContextEvaluation['intent'],
    subjectOwner: IdentitySubjectOwner,
    reason: IdentityContextEvaluation['reason'],
  ): IdentityContextEvaluation {
    return {
      intent,
      confidence: 'high',
      fields: {},
      source: 'none',
      reason,
      subjectOwner,
      evidence: [],
      usedContext: false,
      abstain: true,
    };
  }
}
