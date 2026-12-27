import { describe, expect, it } from 'vitest';
import { AssistantRoutingService } from './assistant-routing.service.js';

describe('AssistantRoutingService', () => {
  const service = new AssistantRoutingService();

  it('routes a selected discovery expert to discovery', () => {
    const result = service.route(
      'می‌خواهم درباره استعداد و علایقم صحبت کنم',
      'fa',
      'conversation-1',
      'discovery-male',
    );

    expect(result.route).toBe('DISCOVERY');
    expect(result.expertId).toBe('discovery-male');
    expect(result.recipient).toEqual({
      type: 'EXPERT',
      id: 'discovery-male',
    });
  });

  it('switches a specialist conversation to the general expert for a general question', () => {
    const result = service.route(
      'قیمت خدمات توکپا چقدر است؟',
      'fa',
      'conversation-2',
      'discovery-female',
    );

    expect(result.route).toBe('GENERAL');
    expect(result.expertId).toBe('general');
  });

  it('asks the user to choose a specialist when discovery is requested from the general expert', () => {
    const result = service.route(
      'می‌خواهم توانمندی‌هایم را بشناسم',
      'fa',
      'conversation-3',
      'general',
    );

    expect(result.route).toBe('CLARIFY');
    expect(result.availableExperts).toEqual([
      'discovery-male',
      'discovery-female',
    ]);
  });

  it('supports all four locales', () => {
    for (const locale of ['fa', 'en', 'ar', 'zh'] as const) {
      const result = service.route(
        'hello there',
        locale,
        `conversation-${locale}`,
        'general',
      );
      expect(result.engine).toBe('tookepa');
      expect(result.assistantMessage.length).toBeGreaterThan(0);
    }
  });

  it('routes a contextual follow-up to the specialist from the prior assistant turn', () => {
    const result = service.route(
      'بیشتر بگو',
      'fa',
      'conversation-follow-up',
      'general',
      [],
      {
        specialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'می‌خواهم علایقم را بررسی کنم' },
          { role: 'ASSISTANT', content: 'از علایقت شروع کنیم.' },
        ],
      },
    );

    expect(result.route).toBe('DISCOVERY');
    expect(result.expertId).toBe('discovery-female');
    expect(result.recipient).toEqual({
      type: 'EXPERT',
      id: 'discovery-female',
    });
  });

  it('does not infer a contextual follow-up without a prior assistant message', () => {
    const result = service.route(
      'بیشتر بگو',
      'fa',
      'conversation-no-assistant-context',
      'general',
      [],
      {
        specialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'می‌خواهم علایقم را بررسی کنم' },
        ],
      },
    );

    expect(result.route).toBe('GENERAL');
    expect(result.expertId).toBe('general');
  });

  it('keeps the active Discovery route while awaiting a natural subject-selection reply', () => {
    const result = service.route(
      'در مورد خودم هست',
      'fa',
      'conversation-subject-reply',
      'general',
      [],
      {
        specialistId: 'discovery-male',
        recentMessages: [
          { role: 'USER', content: 'می‌خواهم خودم را بهتر بشناسم' },
          {
            role: 'ASSISTANT',
            content: 'برای ادامه، لطفاً مشخص کن این گفت‌وگو برای شناخت خودت است یا می‌خواهی درباره فرد دیگری صحبت کنی.',
          },
        ],
      },
    );

    expect(result.route).toBe('DISCOVERY');
    expect(result.expertId).toBe('discovery-male');
  });

  it('keeps messaging participants separate from Discovery state', () => {
    const result = service.route(
      'می‌خواهم توانمندی‌هایم را بشناسم',
      'fa',
      'conversation-4',
      'discovery-female',
    );

    expect(result.conversationKind).toBe('EXPERT');
    expect(result.sender.type).toBe('USER');
    expect(result.recipient.type).toBe('EXPERT');
    expect(result).not.toHaveProperty('discoveryState');
    expect(result).not.toHaveProperty('answers');
  });

  it('accepts attachment-only messages', () => {
    const result = service.route(
      '',
      'fa',
      'conversation-5',
      'general',
      [{
        id: 'attachment-1',
        name: 'voice.webm',
        mimeType: 'audio/webm',
        size: 1200,
        kind: 'audio',
        url: '/assistant/attachments/attachment-1',
      }],
    );

    expect(result.attachments).toHaveLength(1);
    expect(result.assistantMessage).toContain('دریافت');
  });

  it('uses the verified first name on the first assistant turn only', () => {
    const first = service.route(
      'Hello',
      'fa',
      'conversation-personalized',
      'general',
      [],
      {
        specialistId: null,
        recentMessages: [],
        firstName: 'آشکان',
      },
    );

    expect(first.assistantMessage).toContain('سلام آشکان،');

    const followUp = service.route(
      'بیشتر بگو',
      'fa',
      'conversation-personalized',
      'general',
      [],
      {
        specialistId: 'general',
        recentMessages: [
          { role: 'USER', content: 'Hello' },
          { role: 'ASSISTANT', content: first.assistantMessage },
        ],
        firstName: 'آشکان',
      },
    );

    expect(followUp.assistantMessage).not.toContain('سلام آشکان،');
  });

  it('rejects an empty message without attachments', () => {
    expect(() =>
      service.route('', 'fa', 'conversation-6', 'general'),
    ).toThrow('ASSISTANT_MESSAGE_REQUIRED');
  });
});
