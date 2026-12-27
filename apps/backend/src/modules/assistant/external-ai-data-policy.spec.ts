import { describe, expect, it } from 'vitest';
import { assessExternalAiEligibility } from './external-ai-data-policy.js';

describe('assessExternalAiEligibility', () => {
  it('requires explicit user consent', () => {
    expect(assessExternalAiEligibility('fa', 'یک سؤال عمومی', 0, false))
      .toMatchObject({ allowed: false, reason: 'consent_required' });
  });

  it('allows a simple non-sensitive text question after consent', () => {
    expect(assessExternalAiEligibility('fa', 'فتوسنتز چیست؟', 0, true))
      .toMatchObject({ allowed: true, reason: 'eligible' });
  });

  it.each([
    ['fa', 'شماره موبایل من 09123456789 است'],
    ['fa', 'من اشکان هستم و می‌خواهم راهنمایی بگیرم'],
    ['fa', 'شماره من ۰۹۱۲۳۴۵۶۷۸۹ است'],
    ['fa', 'کد ملی من 1234567890 است'],
    ['en', 'My home address is 12 Example Street'],
    ['en', 'My email is person@example.com'],
    ['en', 'My name is Ashkan'],
    ['ar', 'رقم الهوية الخاص بي هو 123456789'],
    ['zh', '我的电话号码是 12345678901'],
  ] as const)('blocks sensitive or identifying content in %s', (locale, message) => {
    expect(assessExternalAiEligibility(locale, message, 0, true).allowed).toBe(false);
  });

  it.each([
    ['fa', 'برای پسرم دنبال راهنمایی هستم'],
    ['en', 'I need advice for my daughter'],
    ['ar', 'أريد نصيحة لطفلي'],
    ['zh', '我想了解我的孩子'],
  ] as const)('blocks child-related content in %s', (locale, message) => {
    expect(assessExternalAiEligibility(locale, message, 0, true))
      .toMatchObject({ allowed: false, reason: 'child_related_content' });
  });

  it('screens mixed-language content independently of the selected UI locale', () => {
    expect(assessExternalAiEligibility('fa', 'My name is Ashkan', 0, true).allowed).toBe(false);
    expect(assessExternalAiEligibility('en', 'برای پسرم راهنمایی می‌خواهم', 0, true).allowed).toBe(false);
  });

  it('does not send attachments to a text-only provider route', () => {
    expect(assessExternalAiEligibility('en', 'Summarize this', 1, true))
      .toMatchObject({ allowed: false, reason: 'attachments_not_supported' });
  });
});
