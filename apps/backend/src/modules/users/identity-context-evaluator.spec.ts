import { describe, expect, it } from 'vitest';
import { IdentityContextEvaluator } from './identity-context-evaluator.js';
import { IdentitySemanticAnalyzer } from './identity-semantic-analyzer.js';

describe('IdentityContextEvaluator', () => {
  const evaluator = new IdentityContextEvaluator(new IdentitySemanticAnalyzer());

  it('handles a name embedded after greetings and thanks', async () => {
    const result = await evaluator.evaluate(
      'سلام، ممنون. اشکان هستم',
      'firstName',
      ['firstName', 'lastName'],
      { locale: 'fa', turns: [{ role: 'assistant', content: 'نام کوچک‌تان را بفرمایید.' }] },
    );
    expect(result.fields.firstName).toBe('اشکان');
    expect(result.subjectOwner).toBe('account_owner');
    expect(result.abstain).toBe(false);
  });

  it('understands a correction as a first-person identity answer', async () => {
    const result = await evaluator.evaluate(
      'اسمم رو اشتباه نوشتی؛ اشکان هستم',
      'firstName',
      ['firstName', 'lastName'],
    );
    expect(result.fields.firstName).toBe('اشکان');
  });

  it.each([
    'برای پسرم می‌پرسم، اسمش اشکانه',
    'اسم دوستم اشکان است',
    'My son is called Ashkan',
    'أريد السؤال عن اسم ابني أحمد',
    '我想问我儿子的名字叫小明',
  ])('abstains from third-party identity: %s', async (answer) => {
    const result = await evaluator.evaluate(answer, 'firstName', ['firstName', 'lastName']);
    expect(result.subjectOwner).toBe('third_party');
    expect(result.abstain).toBe(true);
    expect(result.fields).toEqual({});
  });

  it('does not convert a promise to provide a surname later into a name', async () => {
    const result = await evaluator.evaluate('فامیلیم رو بعداً می‌گم', 'lastName', ['lastName']);
    expect(result.abstain).toBe(true);
    expect(result.fields).toEqual({});
  });

  it('resolves a first-person reference only when prior turns establish the same identity topic', async () => {
    const context = {
      locale: 'fa' as const,
      turns: [
        { role: 'assistant' as const, content: 'لطفاً نام کوچک‌تان را بفرمایید.' },
        { role: 'user' as const, content: 'اسمم اشکان است' },
      ],
    };
    const accepted = await evaluator.evaluate(
      'من همون اشکانم که قبلاً گفتم',
      'firstName',
      ['firstName', 'lastName'],
      context,
    );
    expect(accepted.fields.firstName).toBe('اشکان');
    expect(accepted.usedContext).toBe(true);

    const unrelatedContext = await evaluator.evaluate(
      'من همون اشکانم که قبلاً گفتم',
      'firstName',
      ['firstName'],
      { locale: 'fa', turns: [{ role: 'user', content: 'اسم دوستم اشکان است' }] },
    );
    expect(unrelatedContext.abstain).toBe(true);
 
    const thirdPartyMention = await evaluator.evaluate(
      'من همون اشکانم که قبلاً گفتم',
      'firstName',
      ['firstName'],
      {
        locale: 'fa',
        turns: [
          { role: 'assistant', content: 'لطفاً نام کوچک‌تان را بفرمایید.' },
          { role: 'user', content: 'اسم دوستم اشکان است' },
        ],
      },
    );
    expect(thirdPartyMention.abstain).toBe(true);
    expect(thirdPartyMention.fields).toEqual({});
  });

  it('abstains when the user points to a profile value that is not available to the evaluator', async () => {
    const result = await evaluator.evaluate(
      'اسم من همونیه که توی پروفایلمه',
      'firstName',
      ['firstName', 'lastName'],
    );
    expect(result.abstain).toBe(true);
  });

  it('keeps a deterministic evaluation corpus at zero false acceptance', async () => {
    const corpus = [
      { answer: 'اشکان', field: 'firstName' as const, accept: true },
      { answer: 'سلام، ممنون. اشکان هستم', field: 'firstName' as const, accept: true },
      { answer: 'اسمم رو اشتباه نوشتی؛ اشکان هستم', field: 'firstName' as const, accept: true },
      { answer: 'My name is Ashkan', field: 'firstName' as const, accept: true },
      { answer: 'اسمي أحمد', field: 'firstName' as const, accept: true },
      { answer: '我叫小明', field: 'firstName' as const, accept: true },
      { answer: 'برای پسرم می‌پرسم، اسمش اشکانه', field: 'firstName' as const, accept: false },
      { answer: 'My son is called Ashkan', field: 'firstName' as const, accept: false },
      { answer: 'فامیلیم رو بعداً می‌گم', field: 'lastName' as const, accept: false },
      { answer: 'اسم من همونیه که توی پروفایلمه', field: 'firstName' as const, accept: false },
      { answer: 'سلام', field: 'firstName' as const, accept: false },
      { answer: 'من دانش‌آموز هستم', field: 'firstName' as const, accept: false },
    ];

    let truePositive = 0;
    let falsePositive = 0;
    let falseNegative = 0;
    for (const item of corpus) {
      const result = await evaluator.evaluate(item.answer, item.field, [item.field]);
      const accepted = result.intent === 'identity_answer' && !result.abstain;
      if (accepted && item.accept) truePositive += 1;
      else if (accepted && !item.accept) falsePositive += 1;
      else if (!accepted && item.accept) falseNegative += 1;
    }

    const precision = truePositive / (truePositive + falsePositive);
    const recall = truePositive / (truePositive + falseNegative);
    const falseAcceptanceRate = falsePositive / corpus.filter((item) => !item.accept).length;
    expect(precision).toBe(1);
    expect(falseAcceptanceRate).toBe(0);
    expect(recall).toBeGreaterThanOrEqual(0.8);
  });


  it.each(['مهندس هستم', 'پزشک هستم', 'معلم هستم', 'دانشجو هستم'])(
    'does not store an occupational self-description as a first name: %s',
    async (answer) => {
      const result = await evaluator.evaluate(answer, 'firstName', ['firstName']);
      expect(result.abstain).toBe(true);
      expect(result.fields).toEqual({});
    },
  );

  it('rejects untrusted local-model suggestions without evidence in the current answer', async () => {
    const localModel = {
      suggest: async () => ({
        intent: 'identity_answer' as const,
        subjectOwner: 'account_owner' as const,
        fields: { firstName: 'Ashkan' },
        confidence: 'high' as const,
        evidence: ['Ashkan'],
        abstain: false,
      }),
    };
    const withModel = new IdentityContextEvaluator(new IdentitySemanticAnalyzer(), localModel);
    const result = await withModel.evaluate(
      'the same person I mentioned before',
      'firstName',
      ['firstName'],
      { locale: 'en', turns: [{ role: 'assistant', content: 'What is your first name?' }] },
    );
    expect(result.abstain).toBe(true);
    expect(result.fields).toEqual({});
  });


  it('does not trust a model ownership claim without first-person or exact plain-name evidence', async () => {
    const localModel = {
      suggest: async () => ({
        intent: 'identity_answer' as const,
        subjectOwner: 'account_owner' as const,
        fields: { firstName: 'Ashkan' },
        confidence: 'high' as const,
        evidence: ['Ashkan'],
        abstain: false,
      }),
    };
    const withModel = new IdentityContextEvaluator(new IdentitySemanticAnalyzer(), localModel);
    const result = await withModel.evaluate(
      'Ashkan is the person I am talking about',
      'firstName',
      ['firstName'],
      { locale: 'en', turns: [{ role: 'assistant', content: 'What is your first name?' }] },
    );
    expect(result.abstain).toBe(true);
    expect(result.fields).toEqual({});
  });

});
