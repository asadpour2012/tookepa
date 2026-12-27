import { Injectable } from '@nestjs/common';

export type IdentityField = 'firstName' | 'lastName';
export type IdentityIntent =
  | 'identity_answer'
  | 'greeting'
  | 'thanks'
  | 'acknowledgement'
  | 'unrelated'
  | 'ambiguous';
export type IdentityConfidence = 'high' | 'medium' | 'low';

export const IDENTITY_SEMANTIC_CLASSIFIER = Symbol('IDENTITY_SEMANTIC_CLASSIFIER');

export interface IdentitySemanticClassifier {
  analyze(input: string, expectedField: IdentityField): IdentityAnalysis;
  isStoredName(value: string | null, field: IdentityField): boolean;
}

export interface IdentityAnalysis {
  intent: IdentityIntent;
  confidence: IdentityConfidence;
  fields: Partial<Record<IdentityField, string>>;
  source: 'plain' | 'explicit' | 'none';
  reason:
    | 'explicit_name'
    | 'plain_name_in_identity_context'
    | 'greeting'
    | 'thanks'
    | 'acknowledgement'
    | 'unrelated_statement'
    | 'invalid_name_shape'
    | 'ambiguous_response';
}

/**
 * Local-only semantic interpretation for account identity collection.
 *
 * Identity values are sensitive personal data. This analyzer deliberately does
 * not send prompts or candidate names to third-party model providers. Its
 * interface is kept independent so a separately approved privacy-safe model
 * can be introduced later without changing the persistence contract.
 */
@Injectable()
export class IdentitySemanticAnalyzer implements IdentitySemanticClassifier {
  analyze(input: string, expectedField: IdentityField): IdentityAnalysis {
    const value = this.normalize(input);
    if (!value || value.length > 240) return this.reject('ambiguous_response');

    const intent = this.classifyConversationalIntent(value);
    if (intent) {
      return {
        intent,
        confidence: 'high',
        fields: {},
        source: 'none',
        reason: intent === 'greeting'
          ? 'greeting'
          : intent === 'thanks'
            ? 'thanks'
            : intent === 'acknowledgement'
              ? 'acknowledgement'
              : 'unrelated_statement',
      };
    }

    const explicit = this.extractExplicitIdentity(value);
    if (explicit) {
      const fields = Object.fromEntries(
        Object.entries(explicit).filter(([, candidate]) => this.isName(candidate)),
      ) as Partial<Record<IdentityField, string>>;
      if (fields[expectedField]) {
        return {
          intent: 'identity_answer',
          confidence: 'high',
          fields,
          source: 'explicit',
          reason: 'explicit_name',
        };
      }
      return this.reject('invalid_name_shape');
    }

    if (this.isName(value)) {
      return {
        intent: 'identity_answer',
        confidence: 'high',
        fields: { [expectedField]: value },
        source: 'plain',
        reason: 'plain_name_in_identity_context',
      };
    }

    if (this.looksLikeSentence(value)) {
      return {
        intent: 'unrelated',
        confidence: 'medium',
        fields: {},
        source: 'none',
        reason: 'unrelated_statement',
      };
    }

    return this.reject('invalid_name_shape');
  }

  isStoredName(value: string | null, field: IdentityField): boolean {
    if (typeof value !== 'string') return false;
    const normalized = this.normalize(value);
    const result = this.analyze(normalized, field);
    return result.intent === 'identity_answer' &&
      result.source === 'plain' &&
      result.fields[field] === normalized;
  }

  private normalize(value: string): string {
    return value
      .normalize('NFC')
      .replace(/[\u200f\u202a-\u202e]/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim();
  }

  private normalizeIntent(value: string): string {
    return value
      .replace(/[\u064A\u0649]/gu, 'ي')
      .replace(/\u0643/gu, 'ك')
      .toLocaleLowerCase()
      .replace(/[\p{P}\p{S}]/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim();
  }

  private isName(value: string): boolean {
    const sentenceWords = new Set([
      'و', 'که', 'توی', 'در', 'برای', 'اسم', 'نام', 'من', 'همان', 'همونیه',
      'پروفایلمه', 'بعداً', 'بعدا', 'رو', 'را', 'است', 'هست', 'هستم', 'ام',
      'my', 'name', 'is', 'the', 'same', 'profile', 'in', 'on', 'for', 'and',
      'but', 'because', 'later', 'thanks', 'thank', 'you',\n      'engineer', 'doctor', 'teacher', 'student', 'manager', 'designer', 'developer',\n      'lawyer', 'nurse', 'accountant', 'consultant', 'researcher', 'programmer',\n      'artist', 'driver', 'مهندس', 'طبيب', 'معلم', 'طالب', 'مدير', 'ممرض',\n      'محاسب', 'محامي', 'مصمم', 'مطور', 'باحث', 'فنان', 'سائق',
      'لك', 'في', 'من', 'هذا', 'اسم', 'الاسم', 'هو', 'هي', 'على',
    ]);
    const hanCharacters = value.match(/\p{Script=Han}/gu) ?? [];
    if (hanCharacters.length > 0) {
      // Chinese names are short Han-character sequences. Do not accept an
      // unsegmented natural-language instruction as a single "name".
      return hanCharacters.length >= 2 &&
        hanCharacters.length <= 6 &&
        hanCharacters.length === [...value].length &&
        /^[\p{Script=Han}]+$/u.test(value);
    }

    const words = value.toLocaleLowerCase().split(/\s+/u);
    return value.length > 0 &&
      value.length <= 80 &&
      words.every((word) => !sentenceWords.has(word)) &&
      /^[\p{L}\p{M}]+(?:\u200c[\p{L}\p{M}]+|[ '\u2019-][\p{L}\p{M}]+){0,3}$/u.test(value);
  }

  private classifyConversationalIntent(value: string): IdentityIntent | null {
    const text = this.normalizeIntent(value);

    const greetings = [
      /^(سلام|درود|خداحافظ|بدرود)$/u,
      /^سلام و احوالی پرسی$/u,
      /^(hi|hello|hey|good morning|good afternoon|good evening|good night|bye|goodbye|صبح بخیر|عصر بخیر)$/u,
      /^(hi|hello|hey)( there| everyone| all)?$/iu,
      /^(مرحبا|أهلا|اهلا|السلام عليكم|وعليكم السلام|مع السلامة)$/u,
      /^(你好|您好|早上好|晚上好|再见)$/u,
    ];
    if (greetings.some((pattern) => pattern.test(text))) return 'greeting';

    const thanks = [
      /^(ممنون|ممنونم|متشکرم|سپاس|مرسی|متشکرم از شما)$/u,
      /^(خیلی )?(ممنون|متشکرم|مرسی|سپاس)( از شما)?$/u,
      /^(thanks|thank you|thx|much appreciated)$/u,
      /^(thanks|thank you)( so much| very much| a lot)?$/iu,
      /^(شكرا|شكرًا|شكرا لك|أشكرك)$/u,
      /^(شكرا|شكرًا)( جزيلا| جزيلًا| لك جدا)?$/u,
      /^(谢谢|多谢|非常感谢)$/u,
      /^(谢谢|多谢)(你|大家)?$/u,
    ];
    if (thanks.some((pattern) => pattern.test(text))) return 'thanks';

    const acknowledgements = [
      /^(باشه|بله|خیر|نه|آره|اره|اوکی|اوکیه|چشم|حتما|حتماً)$/u,
      /^(ok|okay|yes|no|sure|alright|got it)$/u,
      /^(حسنا|حسنًا|نعم|لا|تمام)$/u,
      /^(好的|是的|不是|可以)$/u,
    ];
    if (acknowledgements.some((pattern) => pattern.test(text))) return 'acknowledgement';

    const unrelated = [
      /^(من )?(دانش.?آموز|دانشجو|معلم|پزشک|مهندس)( هستم| ام)?$/u,
      /^(خوبم|خوب هستم|حالم خوبه|خوبم ممنون|خوبم متشکرم|چطوری|چه خبر|احوال پرسی)$/u,
      /^(?:ممنونم?|مرسی|سپاس|متشکرم) .+$/u,
      /^(?:hello|hi|hey|thanks|thank you) .+$/iu,
      /^(i am|i'm) (?:(?:a|an) )?(student|teacher|doctor|engineer|manager|designer|developer|lawyer|nurse|accountant|consultant|researcher|programmer|artist|driver|fine|good)$/iu,\n      /^(أنا|انا) (طالب|طالبة|مهندس|مهندسة|طبيب|طبيبة|معلم|معلمة|مدير|مديرة|ممرض|ممرضة|محاسب|محاسبة|محامي|محامية)$/u,
      /^(i work as|i study|i live in) .+$/u,
      /^(أنا|انا) (طالب|طالبة|بخير|بخير الحمد لله)$/u,
      /^(我是一名|我是)学生$/u,
    ];
    if (unrelated.some((pattern) => pattern.test(text))) return 'unrelated';

    return null;
  }

  private extractExplicitIdentity(
    value: string,
  ): Partial<Record<IdentityField, string>> | null {
    const patterns: Array<{
      pattern: RegExp;
      field: IdentityField;
    }> = [
      { pattern: /^(?:نام کوچک من|اسم کوچک من)\s+(.+?)(?:\s+(?:است|هست))?$/u, field: 'firstName' },
      { pattern: /^(?:نام خانوادگی من|فامیلی من)\s+(.+?)(?:\s+(?:است|هست))?$/u, field: 'lastName' },
      { pattern: /^(?:اسمم|نامم|اسم من|نام من)\s+(.+?)(?:\s+(?:است|هست|می باشد|می‌باشد))?$/u, field: 'firstName' },
      { pattern: /^(?:من)\s+(.+?)\s+(?:هستم|ام)$/u, field: 'firstName' },
      { pattern: /^(?:my first name is|first name is)\s+(.+)$/iu, field: 'firstName' },
      { pattern: /^(?:my last name is|my surname is|last name is)\s+(.+)$/iu, field: 'lastName' },
      { pattern: /^(?:اسمي الأول|اسمي)\s+(.+)$/u, field: 'firstName' },
      { pattern: /^(?:اسم العائلة|لقبي)\s+(.+)$/u, field: 'lastName' },
      { pattern: /^(?:我叫|我的名字是)\s*(.+)$/u, field: 'firstName' },
      { pattern: /^(?:my name is|i am|i'm)\s+(.+)$/iu, field: 'firstName' },
    ];

    for (const { pattern, field } of patterns) {
      const match = value.match(pattern);
      if (match?.[1]) {
        const candidate = this.stripTrailingSentencePunctuation(match[1]);
        if (this.isName(candidate)) return { [field]: candidate };
      }
    }

    const paired = [
      /^(?:اسمم|نامم)\s+(.+?)\s+است\s+و\s+(?:فامیلیم|نام خانوادگی‌ام|نام خانوادگیم)\s+(.+?)(?:\s+است)?$/u,
      /^my name is\s+([\p{L}\p{M}]+)\s+and my (?:last name|surname) is\s+([\p{L}\p{M} -]+)$/iu,
      /^my full name is\s+(.+)$/iu,
    ];

    for (let index = 0; index < paired.length; index += 1) {
      const match = value.match(paired[index]);
      if (!match) continue;
      if (index < 2) {
        const firstName = this.stripTrailingSentencePunctuation(match[1]);
        const lastName = this.stripTrailingSentencePunctuation(match[2]);
        if (this.isName(firstName) && this.isName(lastName)) return { firstName, lastName };
      } else {
        const fullName = this.stripTrailingSentencePunctuation(match[1]);
        const parts = fullName.split(' ');
        if (parts.length >= 2) {
          const firstName = parts[0];
          const lastName = parts.slice(1).join(' ');
          if (this.isName(firstName) && this.isName(lastName)) return { firstName, lastName };
        }
      }
    }

    return null;
  }

  private stripTrailingSentencePunctuation(value: string): string {
    return value.replace(/[.!؟?،,؛;]+$/gu, '').trim();
  }

  private looksLikeSentence(value: string): boolean {
    return /\s/u.test(value) && (
      /\b(?:is|am|are|was|were|because|and|but|the|my|i|you|we|they)\b/iu.test(value) ||
      /(?: هستم| هست| می‌کنم| میکنم| دارم| می‌خواهم| میخوام| چون| اما| و )/u.test(value) ||
      /(?:أنا|انا|هو|هي|لأن|لكن|و)/u.test(value) ||
      /(?:我是|因为|但是|我想)/u.test(value)
    );
  }

  private reject(reason: IdentityAnalysis['reason']): IdentityAnalysis {
    return {
      intent: 'ambiguous',
      confidence: 'low',
      fields: {},
      source: 'none',
      reason,
    };
  }
}
