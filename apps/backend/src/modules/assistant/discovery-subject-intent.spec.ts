import { describe, expect, it } from 'vitest';
import { resolveDiscoverySubjectIntent } from './discovery-subject-intent.js';

describe('resolveDiscoverySubjectIntent', () => {
  it.each([
    ['fa', 'در مورد خودم هست', 'SELF'],
    ['fa', 'این گفت‌وگو درباره خودمه', 'SELF'],
    ['fa', 'می‌خوام خودمو بهتر بشناسم', 'SELF'],
    ['en', 'This conversation is about me', 'SELF'],
    ['en', 'I want to understand myself', 'SELF'],
    ['ar', 'هذه المحادثة عن نفسي', 'SELF'],
    ['zh', '这次交流是关于我自己的', 'SELF'],
  ] as const)('recognizes natural self intent in %s: %s', (locale, message, expected) => {
    expect(resolveDiscoverySubjectIntent(locale, message)).toBe(expected);
  });

  it.each([
    ['fa', 'برای پسرم می‌پرسم', 'OTHER'],
    ['fa', 'این گفت‌وگو درباره دوستم هست', 'OTHER'],
    ['en', 'I am asking about my daughter', 'OTHER'],
    ['ar', 'أريد الحديث عن ابني', 'OTHER'],
    ['zh', '我想了解我的朋友', 'OTHER'],
  ] as const)('keeps third-party intent separate in %s: %s', (locale, message, expected) => {
    expect(resolveDiscoverySubjectIntent(locale, message)).toBe(expected);
  });

  it.each([
    ['fa', 'برای خودم نیست'],
    ['en', 'It is not about me'],
    ['ar', 'هذا ليس عني'],
    ['zh', '这不是关于我'],
  ] as const)('does not accept negated self intent in %s: %s', (locale, message) => {
    expect(resolveDiscoverySubjectIntent(locale, message)).not.toBe('SELF');
  });

  it('keeps mixed self and third-party references unresolved', () => {
    expect(resolveDiscoverySubjectIntent('fa', 'شاید درباره خودم یا دوستم باشد')).toBe('UNKNOWN');
  });

  it.each([
    ['fa', 'بله'],
    ['en', 'yes'],
    ['ar', 'نعم'],
    ['zh', '是的'],
    ['fa', 'شاید درباره خودم یا دوستم باشد'],
  ] as const)('keeps ambiguous or underspecified input unresolved in %s: %s', (locale, message) => {
    expect(resolveDiscoverySubjectIntent(locale, message)).not.toBe('SELF');
  });
});
