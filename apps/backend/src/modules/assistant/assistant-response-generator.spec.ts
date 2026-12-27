import { describe, expect, it, vi } from 'vitest';
import { AssistantResponseGenerator } from './assistant-response-generator.js';

function setup() {
  const generateText = vi.fn().mockResolvedValue({
    text: 'پاسخ واقعی مدل',
    provider: 'avalai',
    model: 'gpt-test',
    usage: { inputTokens: 10, outputTokens: 8, totalTokens: 18 },
    usageReported: true,
    latencyMs: 120,
    attempts: 1,
    failoverUsed: false,
    failoverReason: null,
    correlationId: 'correlation-1',
    estimatedCostUsd: null,
  });
  const localModel = { isEnabled: () => false, generate: vi.fn() };
  const generator = new AssistantResponseGenerator({ generateText } as never, localModel as never);
  const turn = {
    conversationId: 'conversation-1',
    conversationKind: 'EXPERT',
    route: 'GENERAL',
    expertId: 'general',
    expert: 'General',
    assistantMessage: 'template fallback',
    sender: { type: 'USER', id: null },
    recipient: { type: 'EXPERT', id: 'general' },
    attachments: [],
    engine: 'tookepa',
    generationMode: 'controlled-template',
  } as const;
  return { generator, generateText, turn };
}

describe('AssistantResponseGenerator', () => {
  it('blocks student or unknown account roles even when consent is asserted', async () => {
    const { generator, generateText, turn } = setup();
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'فتوسنتز چیست؟',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: true,
      accountEligibleForExternalAi: false,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('policy-fallback');
  });

  it('does not contact a provider without explicit consent', async () => {
    const { generator, generateText, turn } = setup();
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'یک سؤال عمومی',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: false,
      accountEligibleForExternalAi: true,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('consent-required');
  });

  it('blocks sensitive and child-related content before provider invocation', async () => {
    const { generator, generateText, turn } = setup();
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'برای پسرم راهنمایی می‌خواهم',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('policy-fallback');
  });

  it('sends only eligible text and bounded screened context to the approved assistant task', async () => {
    const { generator, generateText, turn } = setup();
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'فتوسنتز چیست؟',
      recentMessages: [
        { role: 'USER', content: 'شماره موبایل من 09123456789 است' },
        { role: 'ASSISTANT', content: 'سلام، چطور کمک کنم؟' },
      ],
      attachmentsCount: 0,
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
    });
    expect(generateText).toHaveBeenCalledWith(expect.objectContaining({
      task: 'assistant.respond',
      capability: 'text.chat',
      dataClassification: 'public',
      locale: 'fa',
      messages: expect.arrayContaining([
        expect.objectContaining({ role: 'user', content: 'فتوسنتز چیست؟' }),
      ]),
    }));
    const request = generateText.mock.calls[0][0];
    expect(JSON.stringify(request.messages)).not.toContain('09123456789');
    expect(result.generationMode).toBe('provider');
    expect(result.aiProvider).toBe('avalai');
  });

  it('does not present a template fallback as a provider response when no route is available', async () => {
    const { turn } = setup();
    const generator = new AssistantResponseGenerator({
      generateText: vi.fn().mockRejectedValue(new Error('AI_CAPABILITY_ROUTE_UNAVAILABLE')),
    } as never);
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'فتوسنتز چیست؟',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
    });
    expect(result.generationMode).toBe('provider-unavailable');
    expect(result.assistantMessage).toContain('در دسترس نیست');
  });
});
