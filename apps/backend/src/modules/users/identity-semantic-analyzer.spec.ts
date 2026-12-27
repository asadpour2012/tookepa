import { describe, expect, it } from 'vitest';
import { IdentitySemanticAnalyzer } from './identity-semantic-analyzer.js';

describe('IdentitySemanticAnalyzer', () => {
  const analyzer = new IdentitySemanticAnalyzer();

  it.each([
    ['سلام', 'greeting'],
    ['سلام و احوالی پرسی', 'greeting'],
    ['good morning', 'greeting'],
    ['hello there', 'greeting'],
    ['صبح بخیر', 'greeting'],
    ['ممنونم', 'thanks'],
    ['خوبم، ممنون', 'unrelated'],
    ['باشه', 'acknowledgement'],
    ['Hello', 'greeting'],
    ['Thank you', 'thanks'],
    ['thank you very much', 'thanks'],
    ['خیلی ممنون', 'thanks'],
    ['مرحبا', 'greeting'],
    ['شكرا', 'thanks'],
    ['你好', 'greeting'],
    ['谢谢', 'thanks'],
    ['谢谢你', 'thanks'],
    ['من دانش‌آموز هستم', 'unrelated'],
    ['I am an engineer', 'unrelated'],
    ['أنا مهندس', 'unrelated'],
    ['I am a student', 'unrelated'],
  ] as const)('classifies "%s" as %s', (value, intent) => {
    expect(analyzer.analyze(value, 'firstName').intent).toBe(intent);
  });

  it.each([
    ['اشکان', 'firstName'],
    ['اسدپور', 'lastName'],
    ['Ashkan', 'firstName'],
    ['王小明', 'firstName'],
    ['نور الهدى', 'lastName'],
    ['علی‌اکبر', 'firstName'],
  ] as const)('recognizes plain name "%s" for %s', (value, field) => {
    const result = analyzer.analyze(value, field);
    expect(result.intent).toBe('identity_answer');
    expect(result.confidence).toBe('high');
    expect(result.fields[field]).toBe(value);
  });

  it('preserves Persian ZWNJ in compound names', () => {
    const value = 'علی‌اکبر';
    const result = analyzer.analyze(value, 'firstName');
    expect(result.intent).toBe('identity_answer');
    expect(result.fields.firstName).toBe(value);
    expect(analyzer.isStoredName(value, 'firstName')).toBe(true);
  });

  it('extracts explicit self-introduction', () => {
    expect(analyzer.analyze('من اشکان هستم', 'firstName').fields.firstName).toBe('اشکان');
    expect(analyzer.analyze('My name is Ashkan', 'firstName').fields.firstName).toBe('Ashkan');
    expect(analyzer.analyze('اسمي أحمد', 'firstName').fields.firstName).toBe('أحمد');
    expect(analyzer.analyze('我叫小明', 'firstName').fields.firstName).toBe('小明');
  });

  it('extracts an explicitly paired Persian full name', () => {
    expect(
      analyzer.analyze('اسمم اشکان است و فامیلیم اسدپور است', 'firstName').fields,
    ).toEqual({ firstName: 'اشکان', lastName: 'اسدپور' });
  });

  it('does not reject a conversational token when explicitly identified as a name', () => {
    const result = analyzer.analyze('اسمم سلام است', 'firstName');
    expect(result.intent).toBe('identity_answer');
    expect(result.fields.firstName).toBe('سلام');
  });

  it('does not treat a multi-token name as a greeting because one token overlaps', () => {
    expect(analyzer.analyze('سلام احمد', 'firstName').intent).toBe('identity_answer');
  });

  it('treats ambiguous or malformed values as non-accepted', () => {
    expect(analyzer.analyze('???', 'firstName').intent).toBe('ambiguous');
    expect(analyzer.analyze('Ashkan123', 'firstName').intent).toBe('ambiguous');
  });
});
