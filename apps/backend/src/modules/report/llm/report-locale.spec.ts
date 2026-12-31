import { describe, expect, it } from 'vitest';
import { normalizeReportLocale } from './report-locale.js';

describe('normalizeReportLocale', () => {
  it.each([
    ['fa-IR,fa;q=0.9,en;q=0.8', 'fa'],
    ['en-US,en;q=0.9', 'en'],
    ['ar-SA,ar;q=0.8', 'ar'],
    ['zh-CN,zh;q=0.9', 'zh'],
    ['de-DE,de;q=0.9', 'fa'],
    ['en;q=0.4,fa;q=0.9', 'fa'],
    ['en;q=0,ar;q=0.8', 'ar'],
    [undefined, 'fa'],
  ])('normalizes %s to %s', (header, expected) => {
    expect(normalizeReportLocale(header)).toBe(expected);
  });
});
