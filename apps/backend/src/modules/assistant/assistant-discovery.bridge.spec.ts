import { describe, expect, it, vi } from 'vitest';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';
import { DiscoveryConversationEngine } from '../discovery/domain/discovery-conversation.engine.js';
import { DiscoverySessionStore } from '../discovery/domain/discovery-session.store.js';
import type { AssistantTurn } from './assistant-routing.service.js';

function setup(session: any = null) {
  const receipts = new Map<string, any>();
  const execute = vi.fn(async (command: any) => ({
    state: {
      sessionId: 'conversation-1',
      stage: command.type === 'START' ? 'S0' : 'S1',
      status: 'ACTIVE',
      respondentId: 'actor-1',
      subjectId: null,
      thirdPartyAuthorization: null,
      summaryReview: 'PENDING',
    },
    answers: [],
    summary: null,
    outcome: command.type === 'START' ? 'SESSION_STARTED' : 'STATE_ADVANCED',
    nextAction: command.type === 'START' ? 'INTRODUCE' : 'ASK_INTENT',
    currentQuestionId: null,
    assistantMessage: command.type === 'START' ? 'سلام' : 'دوست داری چه چیزی را بشناسی؟',
    aiEngine: 'tookepa',
    generationMode: 'controlled-template',
  }));
  const localModel = {
    isEnabled: vi.fn().mockReturnValue(false),
    generate: vi.fn(async () => null as { text: string; model: string } | null),
  };
  const bridge = new AssistantDiscoveryBridge(
    { execute } as unknown as DiscoveryConversationEngine,
    {
      get: vi.fn().mockReturnValue(session),
      getReceipt: vi.fn((sessionId: string, commandId: string) => receipts.get(JSON.stringify([sessionId, commandId])) ?? null),
      saveReceipt: vi.fn((sessionId: string, receipt: any) => receipts.set(JSON.stringify([sessionId, receipt.commandId]), structuredClone(receipt))),
      withTransaction: vi.fn(async (_sessionId: string, operation: () => Promise<unknown>) => operation()),
    } as unknown as DiscoverySessionStore,
    localModel as any,
    new AssistantDialogueManager(localModel as any),
  );
  const input = {
    conversationId: 'conversation-1',
    commandId: 'command-1',
    actorId: 'actor-1',
    locale: 'fa' as const,
    message: 'سلام',
  };
  const baseTurn = {
    conversationId: input.conversationId,
    conversationKind: 'EXPERT' as const,
    route: 'DISCOVERY' as const,
    expertId: 'discovery-male' as const,
    expert: 'آرمان',
    assistantMessage: 'پاسخ پایه',
    sender: { type: 'USER' as const, id: null },
    recipient: { type: 'EXPERT' as const, id: 'discovery-male' as const },
    attachments: [],
    engine: 'tookepa' as const,
    generationMode: 'controlled-template' as const,
  } satisfies AssistantTurn;
  return { bridge, execute, input, baseTurn, localModel };
}

describe('AssistantDiscoveryBridge', () => {
  it('starts a new discovery session for a greeting', async () => {
    const { bridge, execute, input, baseTurn } = setup();
    const result = await bridge.execute(input, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].type).toBe('START');
    expect(execute.mock.calls[0][0].actorId).toBe('actor-1');
    expect(result.assistantMessage).toBe('سلام');
  });

  it('does not create a self-discovery session when the opening message explicitly concerns another person', async () => {
    const { bridge, execute, input, baseTurn } = setup();
    const result = await bridge.execute({
      ...input,
      message: 'می‌خواهم درباره یکی از نزدیکانم صحبت کنم',
    }, baseTurn);

    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('درباره فرد دیگری');
  });

  it('reports local-model metadata when natural Discovery wording is generated', async () => {
    const { bridge, input, baseTurn, localModel } = setup();
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate
      .mockResolvedValueOnce({ text: '{"intent":"ANSWER","confidence":0.99}', model: 'test-local' })
      .mockResolvedValueOnce({ text: 'متوجه شدم. دوست داری چه چیزی را بشناسی؟', model: 'test-local' });

    const result = await bridge.execute({
      ...input,
      message: 'می‌خواهم علایقم را بهتر بشناسم',
    }, baseTurn);

    expect(result.generationMode).toBe('local-model');
    expect(result.aiProvider).toBe('local');
    expect(result.aiModel).toBe('test-local');
    expect(result.assistantMessage).toContain('دوست داری چه چیزی را بشناسی؟');
  });

  it('applies a natural-language pause intent without consuming an answer', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"PAUSE","confidence":0.99}',
      model: 'local-test',
    });

    await bridge.execute({
      ...input,
      locale: 'en',
      message: 'I need to step away for a moment and come back later.',
    }, baseTurn);

    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('PAUSE');
  });

  it('resumes a paused session from a natural-language continuation request', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'PAUSED' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"RESUME","confidence":0.99}',
      model: 'local-test',
    });

    await bridge.execute({
      ...input,
      locale: 'en',
      message: 'I am ready to pick up where we left off.',
    }, baseTurn);

    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('RESUME');
  });

  it('allows a natural-language cancellation while a session is paused', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'PAUSED' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"CANCEL","confidence":0.99}',
      model: 'local-test',
    });

    await bridge.execute({
      ...input,
      locale: 'en',
      message: 'I do not want to continue this session anymore.',
    }, baseTurn);

    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('CANCEL');
  });

  it('does not treat a resume request as an answer while the session is already active', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"RESUME","confidence":0.99}',
      model: 'local-test',
    });

    const result = await bridge.execute({
      ...input,
      locale: 'en',
      message: 'I am ready to pick up where we left off.',
    }, baseTurn);

    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('already active');
  });

  it('does not store a correction intent before a prior answer exists', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S1', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"CORRECT","confidence":0.99}',
      model: 'local-test',
    });

    const result = await bridge.execute({
      ...input,
      locale: 'en',
      message: 'I need to correct something I said earlier.',
    }, baseTurn);

    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage.length).toBeGreaterThan(30);
  });

  it('replays the complete bridge turn when the outer conversation commit is retried', async () => {
    const { bridge, execute, input, baseTurn } = setup();
    const first = await bridge.execute(input, baseTurn);
    const replay = await bridge.execute(input, baseTurn);
    expect(replay).toEqual(first);
    expect(execute).toHaveBeenCalledOnce();
  });

  it('rejects a bridge command ID reused with a different message', async () => {
    const { bridge, input, baseTurn } = setup();
    await bridge.execute(input, baseTurn);
    await expect(bridge.execute({ ...input, message: 'متن متفاوت' }, baseTurn)).rejects.toThrow('DISCOVERY_BRIDGE_COMMAND_ID_CONFLICT');
  });

  it('records a non-greeting first message as the initial intent answer', async () => {
    const { bridge, execute, input, baseTurn } = setup();
    const result = await bridge.execute({ ...input, message: 'می‌خواهم علایقم را بشناسم' }, baseTurn);
    expect(execute).toHaveBeenCalledTimes(3);
    expect(execute.mock.calls.map((call) => call[0].type === 'START' ? 'START' : call[0].event.type))
      .toEqual(['START', 'CONTINUE', 'ANSWER']);
    expect(execute.mock.calls[2][0].event.value).toBe('می‌خواهم علایقم را بشناسم');
    expect(result.assistantMessage).toContain('دوست داری');
  });

  it.each([
    ['fa', 'پاسخ قبلی را اصلاح می‌کنم'],
    ['en', 'correct my previous answer'],
    ['ar', 'أريد تصحيح إجابتي السابقة'],
    ['zh', '我想修改之前的回答'],
  ] as const)('recognizes a correction request in %s without recording it as a new answer', async (locale, message) => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'ACTIVE' },
      answers: [{ questionId: 'Q-INTEREST-01', validity: 'CURRENT' }],
    });
    const result = await bridge.execute({ ...input, locale, message }, baseTurn);
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage.length).toBeGreaterThan(30);
  });

  it('revises only an existing prior answer selected by the loopback model', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'ACTIVE' },
      answers: [{ questionId: 'Q-INTEREST-01', validity: 'CURRENT' }],
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"action":"REVISE","questionId":"Q-INTEREST-01","value":"موسیقی"}',
      model: 'local-test',
    });

    await bridge.execute({
      ...input,
      message: 'پاسخ قبلی را اصلاح می‌کنم: موسیقی',
    }, baseTurn);

    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'REVISE_ANSWER',
      questionId: 'Q-INTEREST-01',
      status: 'ANSWERED',
      value: 'موسیقی',
    });
  });

  it('rejects a correction target that is not an allowed prior answer', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'ACTIVE' },
      answers: [{ questionId: 'Q-INTEREST-01', validity: 'CURRENT' }],
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"action":"REVISE","questionId":"Q-GOAL-01","value":"موسیقی"}',
      model: 'local-test',
    });

    const result = await bridge.execute({
      ...input,
      message: 'پاسخ قبلی را اصلاح می‌کنم: موسیقی',
    }, baseTurn);

    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('بخش قبلی موردنظر');
  });

  it('does not silently store a correction request when the local model is disabled', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S5', status: 'ACTIVE' },
      answers: [{ questionId: 'Q-INTEREST-01', validity: 'CURRENT' }],
    });

    const result = await bridge.execute({
      ...input,
      message: 'پاسخ قبلی را اصلاح می‌کنم: موسیقی',
    }, baseTurn);

    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('بخش قبلی موردنظر');
  });

  it.each([
    ['fa', 'چرا این سؤال را می‌پرسی'],
    ['en', 'Why are you asking this question?'],
    ['ar', 'لماذا تسأل هذا السؤال؟'],
    ['zh', '为什么问这个问题？'],
  ] as const)('answers a process clarification in %s without consuming the current question', async (locale, message) => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    const result = await bridge.execute({ ...input, locale, message }, baseTurn);
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage.length).toBeGreaterThan(30);
  });

  it('recognizes a paraphrased process question with high-confidence local classification', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"PROCESS_QUESTION","confidence":0.99}',
      model: 'local-test',
    });

    const result = await bridge.execute({
      ...input,
      message: 'این ارزیابی چه کمکی به من می‌کند؟',
    }, baseTurn);

    expect(localModel.generate).toHaveBeenCalledOnce();
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('پرسش‌ها کمک می‌کنند');
  });

  it('maps a natural local-model omission classification to OMITTED', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"OMITTED","confidence":0.99}',
      model: 'local-test',
    });

    await bridge.execute({
      ...input,
      message: 'فعلاً دوست ندارم به این مورد جواب بدهم',
    }, baseTurn);

    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({ type: 'OMITTED' });
  });

  it('ignores low-confidence local intent and preserves the user text as an answer', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({
      text: '{"intent":"SKIP","confidence":0.72}',
      model: 'local-test',
    });

    await bridge.execute({
      ...input,
      message: 'شاید بعداً از این موضوع بگذرم، اما فعلاً درباره طراحی می‌خواهم توضیح بدهم',
    }, baseTurn);

    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'ANSWER',
      value: 'شاید بعداً از این موضوع بگذرم، اما فعلاً درباره طراحی می‌خواهم توضیح بدهم',
    });
  });

  it('records free text as an answer only at an answer stage', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, message: 'به طراحی علاقه دارم' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'ANSWER',
      value: 'به طراحی علاقه دارم',
    });
  });

  it.each([
    ['fa', 'نمی‌دونم', 'UNKNOWN'],
    ['en', "i don't know", 'UNKNOWN'],
    ['ar', 'لا أعرف', 'UNKNOWN'],
    ['zh', '我不知道', 'UNKNOWN'],
    ['fa', 'از این سؤال بگذر', 'SKIP'],
    ['en', 'skip this question', 'SKIP'],
    ['ar', 'تخطي السؤال', 'SKIP'],
    ['zh', '跳过这个问题', 'SKIP'],
    ['fa', 'ترجیح می‌دهم پاسخ ندهم', 'OMITTED'],
    ['en', 'i prefer not to answer', 'OMITTED'],
    ['ar', 'أفضل عدم الإجابة', 'OMITTED'],
    ['zh', '我不想回答', 'OMITTED'],
  ] as const)('maps a natural %s response to the correct answer event', async (locale, message, expectedEvent) => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, locale, message }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe(expectedEvent);
  });

  it('pauses an active discovery session only for an explicit pause command', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, message: 'توقف' }, baseTurn);
    expect(execute.mock.calls[0][0].event.type).toBe('PAUSE');
  });

  it('recognizes a natural Persian pause request', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, message: 'می‌خوام مکث کنم!' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('PAUSE');
  });

  it('recognizes a natural Persian resume request', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'PAUSED' },
    });
    await bridge.execute({ ...input, message: 'آماده‌ام ادامه بدم' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('RESUME');
  });

  it('recognizes an explicit natural cancel request', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, message: 'گفت‌وگو را تمام کن' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('CANCEL');
  });

  it('does not resume a paused session from arbitrary free text', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'PAUSED' },
    });
    const result = await bridge.execute({ ...input, message: 'بعداً برمی‌گردم' }, baseTurn);
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('متوقف');
  });

  it('blocks a legacy subject-selection session only when the user explicitly mentions another person', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    const result = await bridge.execute({ ...input, message: 'برای دوستم' }, baseTurn);
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('فقط برای خودِ صاحب حساب');
  });

  it('defaults a legacy subject-selection session to the authenticated account holder without asking who the subject is', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    const result = await bridge.execute({ ...input, message: 'به طراحی علاقه دارم' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'SET_SUBJECT',
      subjectId: 'actor-1',
    });
    expect(result.assistantMessage).toContain('دوست داری');
    expect(result.assistantMessage).not.toContain('این گفت‌وگو برای شناخت خودت');
  });

  it('accepts a natural self-subject reply instead of requiring an exact phrase', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    const result = await bridge.execute({ ...input, message: 'در مورد خودم هست' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'SET_SUBJECT',
      subjectId: 'actor-1',
    });
    expect(result.assistantMessage).toContain('دوست داری');
  });

  it('accepts a natural self-subject message without requiring a local model', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: '{"intent":"SELF"}', model: 'local-test' });

    await bridge.execute({ ...input, message: 'موضوع این ارزیابی به خودم مربوط می‌شود' }, baseTurn);

    expect(localModel.generate).not.toHaveBeenCalled();
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('SET_SUBJECT');
  });

  it('keeps an explicit third-party request outside the self-assessment flow without model classification', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: '{"intent":"OTHER"}', model: 'local-test' });

    const result = await bridge.execute({ ...input, message: 'می‌خواهم درباره یکی از نزدیکانم صحبت کنم' }, baseTurn);

    expect(localModel.generate).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('درباره فرد دیگری');
  });

  it('defaults ambiguous subject wording to the authenticated user without another question', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: '{"intent":"UNKNOWN"}', model: 'local-test' });

    const result = await bridge.execute({ ...input, message: 'بله' }, baseTurn);

    expect(localModel.generate).not.toHaveBeenCalled();
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'SET_SUBJECT',
      subjectId: 'actor-1',
    });
    expect(result.assistantMessage).not.toContain('لطفاً مشخص کن');
  });

  it('does not require subject classification when the local model is enabled', async () => {
    const { bridge, execute, input, baseTurn, localModel } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    localModel.isEnabled.mockReturnValue(true);
    localModel.generate.mockResolvedValue({ text: 'not-json', model: 'local-test' });

    await bridge.execute({ ...input, message: 'در مورد خودم هست' }, baseTurn);

    expect(localModel.generate).not.toHaveBeenCalled();
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event.type).toBe('SET_SUBJECT');
  });

  it('preserves a previously selected third-party subject instead of silently switching it to self', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: {
        respondentId: 'actor-1',
        subjectId: 'child-1',
        stage: 'S2',
        status: 'ACTIVE',
      },
    });
    const result = await bridge.execute({ ...input, message: 'بله' }, baseTurn);

    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('فقط برای خودِ صاحب حساب');
  });

  it('explains the current self-only scope for a third-party subject request', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    const result = await bridge.execute({ ...input, message: 'برای دوستم' }, baseTurn);
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('درباره فرد دیگری');
    expect(result.assistantMessage).toContain('فقط برای خودِ صاحب حساب');
  });

  it('keeps the authenticated user as the default subject when wording is mixed or ambiguous', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S2', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, message: 'شاید درباره خودم یا دوستم باشد' }, baseTurn);
    expect(execute).toHaveBeenCalledOnce();
    expect(execute.mock.calls[0][0].event).toEqual({
      type: 'SET_SUBJECT',
      subjectId: 'actor-1',
    });
  });

  it.each([
    ['fa', 'میخوام مکث کنم'],
    ['en', "let's pause"],
    ['ar', 'أريد استراحة'],
    ['zh', '我们暂停一下'],
  ] as const)('recognizes pause requests in %s', async (locale, message) => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, locale, message }, baseTurn);
    expect(execute.mock.calls[0][0].event.type).toBe('PAUSE');
  });

  it.each([
    ['fa', 'آماده‌ام ادامه بدم'],
    ['en', 'i am ready to continue'],
    ['ar', 'أنا مستعد للمتابعة'],
    ['zh', '我准备好继续了'],
  ] as const)('recognizes resume requests in %s', async (locale, message) => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'PAUSED' },
    });
    await bridge.execute({ ...input, locale, message }, baseTurn);
    expect(execute.mock.calls[0][0].event.type).toBe('RESUME');
  });

  it.each([
    ['fa', 'گفت‌وگو را تمام کن'],
    ['en', 'end this conversation'],
    ['ar', 'إنهاء المحادثة'],
    ['zh', '结束这次对话'],
  ] as const)('recognizes cancel requests in %s', async (locale, message) => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S4', status: 'ACTIVE' },
    });
    await bridge.execute({ ...input, locale, message }, baseTurn);
    expect(execute.mock.calls[0][0].event.type).toBe('CANCEL');
  });

  it('rejects a session owned by another actor', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'another-actor', stage: 'S4', status: 'ACTIVE' },
    });
    await expect(bridge.execute(input, baseTurn)).rejects.toThrow('DISCOVERY_ACTOR_NOT_AUTHORIZED');
    expect(execute).not.toHaveBeenCalled();
  });

  it('does not treat free text as summary approval', async () => {
    const { bridge, execute, input, baseTurn } = setup({
      state: { respondentId: 'actor-1', stage: 'S7', status: 'ACTIVE' },
    });
    const result = await bridge.execute({ ...input, message: 'بله خوب است' }, baseTurn);
    expect(execute).not.toHaveBeenCalled();
    expect(result.assistantMessage).toContain('تأیید جمع‌بندی');
  });
});