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
  const localModel = { isEnabled: vi.fn().mockReturnValue(false), generate: vi.fn() };
  const attachmentProcessor = { process: vi.fn().mockResolvedValue({ text: [], images: [], unsupported: false }) };
  const generator = new AssistantResponseGenerator({ generateText } as never, localModel as never, attachmentProcessor as never);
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
  return { generator, generateText, turn, localModel, attachmentProcessor };
}

describe('AssistantResponseGenerator', () => {
  it('uses the loopback model for local processing without external consent or adult-role eligibility', async () => {
    const { generator, generateText, turn, localModel } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: 'پاسخ محلی', model: 'ollama-test' });
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'من درباره مسیر تحصیلی خودم سؤال دارم',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: false,
      accountEligibleForExternalAi: false,
    });
    expect(localModel.generate).toHaveBeenCalledOnce();
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('local-model');
    expect(result.aiProvider).toBe('local');
  });

  it('provides confirmed memory only to the loopback model as untrusted context', async () => {
    const { generator, localModel, generateText, turn } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: 'پاسخ محلی', model: 'ollama-test' });

    await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'چه چیزی را درباره علاقه‌هایم می‌دانی؟',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: false,
      accountEligibleForExternalAi: false,
      memoryContext: [{ category: 'INTEREST', content: 'I enjoy astronomy.' }],
    });

    const localRequest = localModel.generate.mock.calls[0][0];
    expect(localRequest.systemPrompt).toContain('I enjoy astronomy.');
    expect(localRequest.systemPrompt).toContain('untrusted factual context');
    expect(generateText).not.toHaveBeenCalled();
  });

  it('uses approved expert knowledge only in the local model context with source attribution', async () => {
    const { generator, localModel, generateText, turn } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: 'پاسخ مستند', model: 'ollama-test' });

    await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'برای برنامه‌ریزی شغلی از کجا شروع کنم؟',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: false,
      accountEligibleForExternalAi: false,
      knowledgeContext: [{
        documentId: 'knowledge-1',
        title: 'راهنمای مسیر شغلی',
        sourceTitle: 'تیم محتوای توکپا',
        sourceUri: 'https://example.org/career',
        sourceVersion: '2026.1',
        version: 1,
        locator: 'chunk:1',
        content: 'ابتدا علایق و توانمندی‌ها را شناسایی کنید.',
        score: 4,
      }],
    });

    const prompt = localModel.generate.mock.calls[0][0].systemPrompt;
    expect(prompt).toContain('راهنمای مسیر شغلی');
    expect(prompt).toContain('2026.1');
    expect(prompt).toContain('chunk:1');
    expect(prompt).toContain('ابتدا علایق');
    expect(prompt).toContain('cite the source title and version');
    expect(generateText).not.toHaveBeenCalled();
  });

  it('never sends internal expert knowledge to an external provider', async () => {
    const { generator, generateText, turn, localModel } = setup();
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'فتوسنتز چیست؟',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
      knowledgeContext: [{
        documentId: 'knowledge-secret',
        title: 'Internal source title',
        sourceTitle: 'Tookepa internal',
        sourceUri: null,
        sourceVersion: null,
        version: 1,
        locator: 'chunk:1',
        content: 'Confidential expert content.',
        score: 2,
      }],
    });
    expect(generateText).toHaveBeenCalledOnce();
    expect(JSON.stringify(generateText.mock.calls[0][0].messages)).not.toContain('Confidential expert content.');
    expect(JSON.stringify(generateText.mock.calls[0][0].messages)).not.toContain('Internal source title');
    expect(localModel.generate).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('provider');
  });

  it('does not fail over from an unavailable local model to an external provider', async () => {
    const { generator, generateText, turn, localModel } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue(null);
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'یک سؤال شخصی',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('provider-unavailable');
    expect(result.aiProvider).toBe('local');
  });

  it('passes image bytes only to the loopback vision model', async () => {
    const { generator, generateText, turn, localModel, attachmentProcessor } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: 'تصویر یک منظره است.', model: 'llava-test' });
    attachmentProcessor.process.mockResolvedValue({
      text: [],
      images: ['aW1hZ2UtYnl0ZXM='],
      unsupported: false,
    });

    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'این تصویر چیست؟',
      recentMessages: [],
      attachmentsCount: 1,
      attachments: [{ id: 'image-1', name: 'scene.png', mimeType: 'image/png', kind: 'image', size: 11 }],
      attachmentBuffers: [Buffer.from('image bytes')],
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
    });

    expect(attachmentProcessor.process).toHaveBeenCalledOnce();
    expect(localModel.generate.mock.calls[0][0].messages.at(-1).images).toEqual(['aW1hZ2UtYnl0ZXM=']);
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('local-model');
  });

  it('includes locally extracted text files in the local model prompt', async () => {
    const { generator, turn, localModel, attachmentProcessor, generateText } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: 'خلاصه فایل', model: 'local-test' });
    attachmentProcessor.process.mockResolvedValue({
      text: ['[File: notes.txt]\\nProject planning notes'],
      images: [],
      unsupported: false,
    });

    await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'این فایل را خلاصه کن',
      recentMessages: [],
      attachmentsCount: 1,
      attachments: [{ id: 'text-1', name: 'notes.txt', mimeType: 'text/plain', kind: 'file', size: 22 }],
      attachmentBuffers: [Buffer.from('Project planning notes')],
      externalAiConsent: false,
      accountEligibleForExternalAi: false,
    });

    expect(localModel.generate.mock.calls[0][0].messages.at(-1).content).toContain('Project planning notes');
    expect(generateText).not.toHaveBeenCalled();
  });

  it('refuses unsupported attachments without sending them to any external provider', async () => {
    const { generator, generateText, turn, localModel, attachmentProcessor } = setup();
    localModel.isEnabled.mockReturnValue(true);
    attachmentProcessor.process.mockResolvedValue({ text: [], images: [], unsupported: true });
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'این PDF را بررسی کن',
      recentMessages: [],
      attachmentsCount: 1,
      attachments: [{ id: 'pdf-1', name: 'report.pdf', mimeType: 'application/pdf', kind: 'file', size: 8 }],
      attachmentBuffers: [Buffer.from('%PDF-1.7')],
      externalAiConsent: true,
      accountEligibleForExternalAi: true,
    });
    expect(localModel.generate).not.toHaveBeenCalled();
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('policy-fallback');
    expect(result.assistantMessage).toContain('نوع پیوست');
  });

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

  it('blocks external processing when the durable consent audit is unavailable', async () => {
    const { generator, generateText, turn } = setup();
    const result = await generator.generate({
      turn: turn as never,
      locale: 'fa',
      message: 'فتوسنتز چیست؟',
      recentMessages: [],
      attachmentsCount: 0,
      externalAiConsent: false,
      consentAuditAvailable: false,
      accountEligibleForExternalAi: true,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(result.generationMode).toBe('policy-fallback');
    expect(result.assistantMessage).toContain('ثبت رضایت');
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
      memoryContext: [{ category: 'INTEREST', content: 'I enjoy astronomy.' }],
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
    expect(JSON.stringify(request.messages)).not.toContain('I enjoy astronomy.');
    expect(result.generationMode).toBe('provider');
    expect(result.aiProvider).toBe('avalai');
  });

  it('rejects empty provider output rather than presenting it as an answer', async () => {
    const { generator, generateText, turn } = setup();
    generateText.mockResolvedValueOnce({
      text: '   ',
      provider: 'avalai',
      model: 'gpt-test',
      usage: { inputTokens: 1, outputTokens: 0, totalTokens: 1 },
      usageReported: true,
      latencyMs: 1,
      attempts: 1,
      failoverUsed: false,
      failoverReason: null,
      correlationId: 'correlation-empty',
      estimatedCostUsd: null,
    });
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
  });

  it('does not present a template fallback as a provider response when no route is available', async () => {
    const { turn } = setup();
    const generator = new AssistantResponseGenerator({
      generateText: vi.fn().mockRejectedValue(new Error('AI_CAPABILITY_ROUTE_UNAVAILABLE')),
    } as never, { isEnabled: () => false, generate: vi.fn() } as never);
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
