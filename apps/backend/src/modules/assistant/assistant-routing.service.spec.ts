import { describe, expect, it } from 'vitest';
import { AssistantRoutingService } from './assistant-routing.service.js';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';

describe('AssistantRoutingService', () => {
  const disabledLocalModel = { isEnabled: () => false, generate: async () => null };
  const service = new AssistantRoutingService(disabledLocalModel as any, new AssistantDialogueManager(disabledLocalModel as any));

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

  it('routes an explicit general side question away from an active Discovery conversation', () => {
    const result = service.route(
      'قیمت خدمات توکپا چقدر است؟',
      'fa',
      'conversation-active-discovery-side-question',
      'general',
      [],
      {
        specialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'می‌خواهم علایقم را بررسی کنم' },
          { role: 'ASSISTANT', content: 'چه فعالیت‌هایی برایت جذاب هستند؟' },
        ],
      },
    );

    expect(result.route).toBe('GENERAL');
    expect(result.expertId).toBe('general');
  });

  it('uses the suspended Discovery specialist for an explicit return when local semantic routing is unavailable', () => {
    const result = service.route(
      'I want to return to exploring my interests.',
      'en',
      'conversation-deterministic-return',
      'general',
      [],
      {
        specialistId: 'general',
        activeDiscoverySpecialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'I want to explore my interests.' },
          { role: 'ASSISTANT', content: 'What activities do you enjoy?' },
          { role: 'USER', content: 'What is photosynthesis?' },
          { role: 'ASSISTANT', content: 'Photosynthesis is the process...' },
        ],
      },
    );

    expect(result.route).toBe('DISCOVERY');
    expect(result.expertId).toBe('discovery-female');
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

  it.each([
    ['fa', 'در مورد خودم هست'],
    ['en', 'This is about me'],
    ['ar', 'هذه المحادثة عن نفسي'],
    ['zh', '这次是关于我自己的'],
  ] as const)(
    'keeps the active Discovery route for a natural reply in %s without asking who the subject is',
    (locale, message) => {
      const result = service.route(
        message,
        locale,
        `conversation-subject-reply-${locale}`,
        'general',
        [],
        {
          specialistId: 'discovery-male',
          recentMessages: [
            { role: 'USER', content: 'previous discovery answer' },
            { role: 'ASSISTANT', content: 'Tell me what you would like to explore.' },
          ],
        },
      );

      expect(result.route).toBe('DISCOVERY');
      expect(result.expertId).toBe('discovery-male');
    },
  );

  it('continues the active Discovery route for short or ambiguous replies without a subject gate', () => {
    const result = service.route(
      'بله',
      'fa',
      'conversation-short-reply',
      'general',
      [],
      {
        specialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'I want to understand my interests.' },
          { role: 'ASSISTANT', content: 'What would you like to explore first?' },
        ],
      },
    );

    expect(result.route).toBe('DISCOVERY');
    expect(result.expertId).toBe('discovery-female');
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

  it('uses the local dialogue model to switch a Discovery conversation to General for a side question', async () => {
    const localModel = {
      isEnabled: () => true,
      generate: async () => ({ text: '{"route":"GENERAL","confidence":0.99}', model: 'local-test' }),
    };
    const routed = await new AssistantRoutingService(localModel as any, new AssistantDialogueManager(localModel as any)).routeWithLocalModel(
      'What is photosynthesis?',
      'en',
      'conversation-side-question',
      'discovery-female',
      [],
      {
        specialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'I want to explore my interests.' },
          { role: 'ASSISTANT', content: 'What do you enjoy doing?' },
        ],
      },
    );

    expect(routed.route).toBe('GENERAL');
    expect(routed.expertId).toBe('general');
  });

  it('returns to the active Discovery specialist after a local semantic route decision', async () => {
    const localModel = {
      isEnabled: () => true,
      generate: async () => ({ text: '{"route":"DISCOVERY","confidence":0.99}', model: 'local-test' }),
    };
    const routed = await new AssistantRoutingService(localModel as any, new AssistantDialogueManager(localModel as any)).routeWithLocalModel(
      'I have an answer to the previous question.',
      'en',
      'conversation-return-discovery',
      'general',
      [],
      {
        specialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'What is photosynthesis?' },
          { role: 'ASSISTANT', content: 'Photosynthesis is...' },
        ],
      },
    );

    expect(routed.route).toBe('DISCOVERY');
    expect(routed.expertId).toBe('discovery-female');
  });

  it('returns to the suspended Discovery specialist after a General side turn', async () => {
    const routes = ['GENERAL', 'DISCOVERY'];
    const localModel = {
      isEnabled: () => true,
      generate: async () => ({
        text: JSON.stringify({ route: routes.shift() }),
        model: 'local-test',
      }),
    };
    const routed = new AssistantRoutingService(localModel as any, new AssistantDialogueManager(localModel as any));
    const sideQuestion = await routed.routeWithLocalModel(
      'What is photosynthesis?',
      'en',
      'conversation-interruption-return',
      'general',
      [],
      {
        specialistId: 'general',
        activeDiscoverySpecialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'I want to explore my interests.' },
          { role: 'ASSISTANT', content: 'What activities do you enjoy?' },
        ],
      },
    );
    expect(sideQuestion.route).toBe('GENERAL');

    const resumed = await routed.routeWithLocalModel(
      'Let us return to exploring my interests.',
      'en',
      'conversation-interruption-return',
      'general',
      [],
      {
        specialistId: 'general',
        activeDiscoverySpecialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'I want to explore my interests.' },
          { role: 'ASSISTANT', content: 'What activities do you enjoy?' },
          { role: 'USER', content: 'What is photosynthesis?' },
          { role: 'ASSISTANT', content: 'Photosynthesis is the process...' },
        ],
      },
    );
    expect(resumed.route).toBe('DISCOVERY');
    expect(resumed.expertId).toBe('discovery-female');
  });

  it('honors an explicitly selected Discovery specialist over the suspended specialist', async () => {
    const localModel = {
      isEnabled: () => true,
      generate: async () => ({ text: '{"route":"DISCOVERY","confidence":0.99}', model: 'local-test' }),
    };
    const routed = await new AssistantRoutingService(localModel as any, new AssistantDialogueManager(localModel as any)).routeWithLocalModel(
      'I want to explore my strengths.',
      'en',
      'conversation-explicit-specialist-switch',
      'discovery-male',
      [],
      {
        specialistId: 'general',
        activeDiscoverySpecialistId: 'discovery-female',
        recentMessages: [
          { role: 'USER', content: 'I want to explore my interests.' },
          { role: 'ASSISTANT', content: 'What activities do you enjoy?' },
        ],
      },
    );

    expect(routed.route).toBe('DISCOVERY');
    expect(routed.expertId).toBe('discovery-male');
  });

  it('requires a specialist choice when the local model routes to Discovery without an active specialist', async () => {
    const localModel = {
      isEnabled: () => true,
      generate: async () => ({ text: '{"route":"DISCOVERY","confidence":0.99}', model: 'local-test' }),
    };
    const routed = await new AssistantRoutingService(localModel as any, new AssistantDialogueManager(localModel as any)).routeWithLocalModel(
      'I want to understand my own strengths.',
      'en',
      'conversation-discovery-choice',
      'general',
    );

    expect(routed.route).toBe('CLARIFY');
    expect(routed.availableExperts).toEqual(['discovery-male', 'discovery-female']);
  });

  it('falls back to deterministic routing when local model output is invalid', async () => {
    const localModel = {
      isEnabled: () => true,
      generate: async () => ({ text: 'not-json', model: 'local-test' }),
    };
    const routed = await new AssistantRoutingService(localModel as any, new AssistantDialogueManager(localModel as any)).routeWithLocalModel(
      'قیمت خدمات توکپا چقدر است؟',
      'fa',
      'conversation-invalid-route',
      'discovery-male',
    );

    expect(routed.route).toBe('GENERAL');
    expect(routed.expertId).toBe('general');
  });

  it('rejects an empty message without attachments', () => {
    expect(() =>
      service.route('', 'fa', 'conversation-6', 'general'),
    ).toThrow('ASSISTANT_MESSAGE_REQUIRED');
  });
});
