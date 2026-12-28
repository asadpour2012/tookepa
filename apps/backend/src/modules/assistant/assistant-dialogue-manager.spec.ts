import { describe, expect, it, vi } from 'vitest';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';

function setup(enabled = true, text: string | null = null) {
  const localModel = {
    isEnabled: vi.fn().mockReturnValue(enabled),
    generate: vi.fn(async (_request: any) => text ? { text, model: 'test-local' } : null),
  };
  return { manager: new AssistantDialogueManager(localModel as any), localModel };
}

describe('AssistantDialogueManager route confidence', () => {
  it('accepts a valid high-confidence route', async () => {
    const { manager } = setup(true, '{"route":"GENERAL","confidence":0.97}');
    await expect(manager.resolveRoute({
      locale: 'en',
      message: 'What is photosynthesis?',
      selectedExpertId: 'general',
      activeSpecialistId: null,
    })).resolves.toBe('GENERAL');
  });

  it('rejects a low-confidence route so deterministic routing can take over', async () => {
    const { manager } = setup(true, '{"route":"DISCOVERY","confidence":0.72}');
    await expect(manager.resolveRoute({
      locale: 'en',
      message: 'Maybe I want to talk about something else.',
      selectedExpertId: 'general',
      activeSpecialistId: null,
    })).resolves.toBeNull();
  });

  it('rejects a route without a numeric confidence', async () => {
    const { manager } = setup(true, '{"route":"GENERAL"}');
    await expect(manager.resolveRoute({
      locale: 'en',
      message: 'What is photosynthesis?',
      selectedExpertId: 'general',
      activeSpecialistId: null,
    })).resolves.toBeNull();
  });
});

describe('AssistantDialogueManager specialist-domain routing', () => {
  it('routes a high-confidence career query to career knowledge', async () => {
    const { manager } = setup(true, '{"specialist":"career","confidence":0.98}');
    await expect(manager.resolveKnowledgeSpecialist({
      locale: 'fa',
      message: 'برای انتخاب مسیر شغلی و شناخت مهارت‌های موردنیاز راهنمایی می‌خواهم.',
    })).resolves.toBe('career');
  });

  it('supports educational, business and personal-growth domains', async () => {
    for (const specialist of ['educational', 'business', 'personal-growth'] as const) {
      const { manager } = setup(true, JSON.stringify({ specialist, confidence: 0.97 }));
      await expect(manager.resolveKnowledgeSpecialist({
        locale: 'en',
        message: 'Help me with this topic.',
      })).resolves.toBe(specialist);
    }
  });

  it('rejects invalid domains and low-confidence classifications', async () => {
    const invalid = setup(true, '{"specialist":"medical","confidence":0.99}');
    await expect(invalid.manager.resolveKnowledgeSpecialist({
      locale: 'en',
      message: 'Please help.',
    })).resolves.toBeNull();

    const uncertain = setup(true, '{"specialist":"career","confidence":0.62}');
    await expect(uncertain.manager.resolveKnowledgeSpecialist({
      locale: 'ar',
      message: 'أحتاج إلى مساعدة.',
    })).resolves.toBeNull();
  });

  it('does not classify knowledge domains when local inference is disabled', async () => {
    const { manager, localModel } = setup(false, '{"specialist":"career","confidence":0.99}');
    await expect(manager.resolveKnowledgeSpecialist({
      locale: 'zh',
      message: '我想了解职业规划。',
    })).resolves.toBeNull();
    expect(localModel.generate).not.toHaveBeenCalled();
  });
});

describe('AssistantDialogueManager natural Discovery controls', () => {
  it('recognizes a high-confidence pause request', async () => {
    const { manager } = setup(true, '{"intent":"PAUSE","confidence":0.99}');
    await expect(manager.resolveDiscoveryIntent({
      locale: 'fa',
      message: 'فعلاً می‌خواهم گفت‌وگو را متوقف کنیم.',
      sessionStatus: 'ACTIVE',
    })).resolves.toBe('PAUSE');
  });

  it('recognizes resume only as a distinct high-confidence intent', async () => {
    const { manager } = setup(true, '{"intent":"RESUME","confidence":0.98}');
    await expect(manager.resolveDiscoveryIntent({
      locale: 'en',
      message: 'I am ready to pick up where we left off.',
      sessionStatus: 'PAUSED',
    })).resolves.toBe('RESUME');
  });

  it('recognizes a natural correction request without selecting the answer to change', async () => {
    const { manager } = setup(true, '{"intent":"CORRECT","confidence":0.99}');
    await expect(manager.resolveDiscoveryIntent({
      locale: 'zh',
      message: '我刚才说得不准确，想改一下。',
      sessionStatus: 'ACTIVE',
    })).resolves.toBe('CORRECT');
  });

  it('rejects low-confidence control classification', async () => {
    const { manager } = setup(true, '{"intent":"CANCEL","confidence":0.71}');
    await expect(manager.resolveDiscoveryIntent({
      locale: 'ar',
      message: 'ربما نُنهي الحديث لاحقاً.',
      sessionStatus: 'ACTIVE',
    })).resolves.toBeNull();
  });
});

describe('AssistantDialogueManager Discovery response wording', () => {
  const input = {
    locale: 'fa' as const,
    stage: 'S4',
    userMessage: 'به طراحی و حل مسئله علاقه دارم.',
    canonicalNextPrompt: 'چه فعالیت‌هایی واقعاً برایت جذاب هستند؟',
    recentAnswers: [
      { questionId: 'Q-INTENT-01', status: 'ANSWERED', value: 'شناخت بهتر توانایی‌هایم' },
    ],
  };

  it('does not invoke a local model when local inference is disabled', async () => {
    const { manager, localModel } = setup(false, 'متن');
    await expect(manager.generateDiscoveryResponse(input)).resolves.toBeNull();
    expect(localModel.generate).not.toHaveBeenCalled();
  });

  it('accepts natural wording only when the canonical next question is preserved verbatim', async () => {
    const { manager } = setup(
      true,
      'از توضیحت ممنونم؛ به نظر می‌رسد طراحی و حل مسئله برایت مهم است. چه فعالیت‌هایی واقعاً برایت جذاب هستند؟',
    );
    await expect(manager.generateDiscoveryResponse(input)).resolves.toMatchObject({ text: expect.stringContaining(input.canonicalNextPrompt), model: 'test-local' });
  });

  it('rejects a generated response that changes or omits the canonical next question', async () => {
    const { manager } = setup(true, 'ممنون از توضیحت. چه چیزی را دوست داری؟');
    await expect(manager.generateDiscoveryResponse(input)).resolves.toBeNull();
  });

  it('limits context to the six most recent answers and excludes identity fields', async () => {
    const { manager, localModel } = setup(true, 'پاسخ. ' + input.canonicalNextPrompt);
    const recentAnswers = Array.from({ length: 9 }, (_, index) => ({
      questionId: 'Q-' + index,
      status: 'ANSWERED',
      value: 'answer-' + index,
    }));
    await manager.generateDiscoveryResponse({ ...input, recentAnswers });
    const request = localModel.generate.mock.calls[0][0];
    const payload = JSON.parse(request.messages[0].content);
    expect(payload.recentAnswers).toHaveLength(6);
    expect(payload.recentAnswers[0].questionId).toBe('Q-3');
    expect(payload).not.toHaveProperty('actorId');
    expect(payload).not.toHaveProperty('respondentId');
  });

  it('rejects oversized generated content', async () => {
    const { manager } = setup(true, 'x'.repeat(2401) + input.canonicalNextPrompt);
    await expect(manager.generateDiscoveryResponse(input)).resolves.toBeNull();
  });
});
