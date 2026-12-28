import { describe, expect, it, vi } from 'vitest';
import { AssistantController } from './assistant.controller.js';

function createController() {
  const route = vi.fn((_message, _locale, conversationId, expertId, attachments, _context?) => ({
    conversationId,
    conversationKind: 'EXPERT',
    route: 'GENERAL',
    expertId,
    expert: 'کارشناس عمومی توکپا',
    assistantMessage: 'سلام',
    sender: { type: 'USER', id: null },
    recipient: { type: 'EXPERT', id: expertId },
    attachments,
    engine: 'tookepa',
    generationMode: 'controlled-template',
  }));
  const executeTurn = vi.fn(async (_input, handler) => handler({ conversation: null }));
  const mediaGet = vi.fn().mockResolvedValue({
    attachment: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'file.txt',
      mimeType: 'text/plain',
      size: 4,
      kind: 'file',
      url: '/assistant/attachments/11111111-1111-4111-8111-111111111111',
    },
    buffer: Buffer.from('file'),
  });
  const mediaGetOwned = vi.fn().mockResolvedValue({
    attachment: { id: '11111111-1111-4111-8111-111111111111', name: 'file.txt', mimeType: 'text/plain', size: 4, kind: 'file', url: '/assistant/attachments/11111111-1111-4111-8111-111111111111' },
    buffer: Buffer.from('file'),
  });
  const mediaSave = vi.fn();
  const mediaRevoke = vi.fn();
  const mediaRevokeOwned = vi.fn().mockResolvedValue(undefined);
  const consentGrant = vi.fn().mockResolvedValue(true);
  const consentRevoke = vi.fn().mockResolvedValue(true);
  const consentStatus = vi.fn().mockResolvedValue({ auditEnabled: true, perTurnConsentRequired: true, lastEvent: null });
  const knowledge = { search: vi.fn().mockResolvedValue([]) };
  const dialogue = { resolveKnowledgeSpecialist: vi.fn().mockResolvedValue('career') };
  const speech = { synthesize: vi.fn().mockResolvedValue({ buffer: Buffer.from([1, 2, 3]), mimeType: 'audio/mpeg' }) };
  const memory = {
    getContextIfEnabled: vi.fn().mockResolvedValue([{ category: 'INTEREST', content: 'astronomy' }]),
    list: vi.fn().mockResolvedValue([]),
    deleteAll: vi.fn().mockResolvedValue(2),
    createCandidate: vi.fn().mockResolvedValue({ id: 'memory-1', status: 'CANDIDATE' }),
    confirm: vi.fn().mockResolvedValue({ id: 'memory-1', status: 'CONFIRMED' }),
    correct: vi.fn().mockResolvedValue({ id: 'memory-1', status: 'CANDIDATE' }),
    reject: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const generate = vi.fn(async ({ turn }: { turn: any }) => ({
    ...turn,
    generationMode: 'consent-required',
    assistantMessage: 'consent required',
  }));
  const controller = new AssistantController(
    { routeWithLocalModel: route } as never,
    dialogue as never,
    { get: mediaGet, getOwned: mediaGetOwned, save: mediaSave, revoke: mediaRevoke, revokeOwned: mediaRevokeOwned } as never,
    { executeTurn } as never,
    { execute: vi.fn() } as never,
    { generate } as never,
    { recordTurnGrant: consentGrant, recordRevocation: consentRevoke, getStatus: consentStatus } as never,
    memory as never,
    knowledge as never,
    speech as never,
  );
  return { controller, route, executeTurn, mediaGet, mediaGetOwned, mediaSave, mediaRevoke, mediaRevokeOwned, generate, consentGrant, consentRevoke, consentStatus, memory, knowledge, dialogue, speech };
}

const authenticated = { user: { userId: 'account-1', role: 'ADMIN' } };

describe('AssistantController', () => {
  it('returns synthesized audio only through the authenticated speech endpoint', async () => {
    const { controller, speech } = createController();
    const result = await controller.speechResponse({ text: 'سلام', locale: 'fa' }, authenticated);
    expect(speech.synthesize).toHaveBeenCalledWith('سلام', 'fa');
    expect(result).toBeTruthy();
    expect(result).toHaveProperty('options.type', 'audio/mpeg');
  });

  it('does not claim speech is available when the local TTS service is disabled', async () => {
    const { controller, speech } = createController();
    speech.synthesize.mockResolvedValue(null);
    await expect(controller.speechResponse({ text: 'Hello', locale: 'en' }, authenticated))
      .rejects.toThrow('ASSISTANT_TTS_NOT_ENABLED');
  });

  it('does not decrypt expert knowledge unless the loopback model is enabled', async () => {
    const { controller, knowledge, dialogue } = createController();
    const previous = process.env.ASSISTANT_LOCAL_MODEL_ENABLED;
    process.env.ASSISTANT_LOCAL_MODEL_ENABLED = 'false';
    try {
      await controller.chat({ message: 'What is career planning?', conversationId: 'knowledge-disabled' }, authenticated);
      expect(knowledge.search).not.toHaveBeenCalled();
    } finally {
      if (previous === undefined) delete process.env.ASSISTANT_LOCAL_MODEL_ENABLED;
      else process.env.ASSISTANT_LOCAL_MODEL_ENABLED = previous;
    }
  });

  it('retrieves expert knowledge only for the local general-assistant route', async () => {
    const { controller, knowledge, dialogue } = createController();
    const previous = process.env.ASSISTANT_LOCAL_MODEL_ENABLED;
    const previousKnowledge = process.env.EXPERT_KNOWLEDGE_ENABLED;
    process.env.ASSISTANT_LOCAL_MODEL_ENABLED = 'true';
    process.env.EXPERT_KNOWLEDGE_ENABLED = 'true';
    try {
      await controller.chat({ message: 'What is career planning?', conversationId: 'knowledge-local' }, authenticated);
      expect(knowledge.search).toHaveBeenCalledWith(expect.objectContaining({
        specialistId: 'career',
        language: 'fa',
        role: 'ADMIN',
        query: 'What is career planning?',
        limit: 5,
      }));
      expect(dialogue.resolveKnowledgeSpecialist).toHaveBeenCalledWith({
        locale: 'fa',
        message: 'What is career planning?',
      });
    } finally {
      if (previous === undefined) delete process.env.ASSISTANT_LOCAL_MODEL_ENABLED;
      else process.env.ASSISTANT_LOCAL_MODEL_ENABLED = previous;
      if (previousKnowledge === undefined) delete process.env.EXPERT_KNOWLEDGE_ENABLED;
      else process.env.EXPERT_KNOWLEDGE_ENABLED = previousKnowledge;
    }
  });

  it('does not classify a specialist domain while expert knowledge is disabled', async () => {
    const { controller, knowledge, dialogue } = createController();
    const previousLocal = process.env.ASSISTANT_LOCAL_MODEL_ENABLED;
    const previousKnowledge = process.env.EXPERT_KNOWLEDGE_ENABLED;
    process.env.ASSISTANT_LOCAL_MODEL_ENABLED = 'true';
    process.env.EXPERT_KNOWLEDGE_ENABLED = 'false';
    try {
      await controller.chat({ message: 'What is career planning?', conversationId: 'knowledge-disabled-flag' }, authenticated);
      expect(dialogue.resolveKnowledgeSpecialist).not.toHaveBeenCalled();
      expect(knowledge.search).not.toHaveBeenCalled();
    } finally {
      if (previousLocal === undefined) delete process.env.ASSISTANT_LOCAL_MODEL_ENABLED;
      else process.env.ASSISTANT_LOCAL_MODEL_ENABLED = previousLocal;
      if (previousKnowledge === undefined) delete process.env.EXPERT_KNOWLEDGE_ENABLED;
      else process.env.EXPERT_KNOWLEDGE_ENABLED = previousKnowledge;
    }
  });

  it('uses the authenticated JWT identity as the conversation actor', async () => {
    const { controller, executeTurn } = createController();
    await controller.chat(
      { message: 'Hello', conversationId: 'conversation-auth' },
      authenticated,
    );
    expect(executeTurn.mock.calls[0][0].actorId).toBe('account-1');
  });

  it('rejects guest chat before conversation persistence or routing', async () => {
    const { controller, route, executeTurn } = createController();
    await expect(
      controller.chat({ message: 'Hello', conversationId: 'guest-1' }, {}),
    ).rejects.toThrow('ASSISTANT_AUTHENTICATION_REQUIRED');
    expect(executeTurn).not.toHaveBeenCalled();
    expect(route).not.toHaveBeenCalled();
  });

  it('rejects guest attachment resolution before reading stored media', async () => {
    const { controller, mediaGet } = createController();
    const id = '11111111-1111-4111-8111-111111111111';
    await expect(controller.chat({
      message: 'Please review this',
      conversationId: 'guest-conversation',
      attachmentIds: [id],
      attachmentTokens: { [id]: 'A'.repeat(43) },
    }, {})).rejects.toThrow('ASSISTANT_AUTHENTICATION_REQUIRED');
    expect(mediaGet).not.toHaveBeenCalled();
  });

  it('rejects guest uploads', () => {
    const { controller, mediaSave } = createController();
    const file = {
      buffer: Buffer.from('file'),
      originalname: 'file.txt',
      mimetype: 'text/plain',
      size: 4,
    };
    expect(() => controller.upload(file, {}, 'guest-conversation')).toThrow(
      'ASSISTANT_AUTHENTICATION_REQUIRED',
    );
    expect(mediaSave).not.toHaveBeenCalled();
  });

  it('requires conversation scope for authenticated uploads', async () => {
    const { controller, mediaSave } = createController();
    const file = {
      buffer: Buffer.from('file'),
      originalname: 'file.txt',
      mimetype: 'text/plain',
      size: 4,
    };
    expect(() => controller.upload(file, authenticated, undefined)).toThrow(
      'ASSISTANT_ATTACHMENT_CONVERSATION_REQUIRED',
    );
    await controller.upload(file, authenticated, 'account-conversation');
    expect(mediaSave).toHaveBeenCalledWith(
      file,
      'account-1',
      'account-conversation',
    );
  });

  it('rejects guest attachment downloads and revocations', async () => {
    const { controller, mediaGet, mediaRevoke } = createController();
    await expect(controller.download(
      '11111111-1111-4111-8111-111111111111',
      'A'.repeat(43),
      'guest-conversation',
      {},
    )).rejects.toThrow('ASSISTANT_AUTHENTICATION_REQUIRED');

    await expect(controller.revoke(
      '11111111-1111-4111-8111-111111111111',
      'A'.repeat(43),
      'guest-conversation',
      {},
    )).rejects.toThrow('ASSISTANT_AUTHENTICATION_REQUIRED');

    expect(mediaGet).not.toHaveBeenCalled();
    expect(mediaRevoke).not.toHaveBeenCalled();
  });

  it('resolves attachments with owner and conversation scope when no bearer capability is supplied', async () => {
    const { controller, mediaGetOwned, executeTurn } = createController();
    await controller.chat({
      message: '',
      conversationId: 'owner-scoped-attachment',
      attachmentIds: ['11111111-1111-4111-8111-111111111111'],
    }, authenticated);
    expect(mediaGetOwned).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'account-1',
      'owner-scoped-attachment',
    );
    expect(executeTurn.mock.calls[0][0].attachments).toHaveLength(1);
  });

  it('downloads attachments using the authenticated owner and conversation scope', async () => {
    const { controller, mediaGet } = createController();
    await controller.download(
      '11111111-1111-4111-8111-111111111111',
      'A'.repeat(43),
      'account-conversation',
      authenticated,
    );
    expect(mediaGet).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'A'.repeat(43),
      'account-1',
      'account-conversation',
    );
  });

  it('downloads an attachment after reload using authenticated owner scope', async () => {
    const { controller, mediaGetOwned } = createController();
    await controller.download(
      '11111111-1111-4111-8111-111111111111',
      undefined,
      'account-conversation',
      authenticated,
    );
    expect(mediaGetOwned).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'account-1',
      'account-conversation',
    );
  });

  it('revokes an attachment with the same authenticated owner and scope', async () => {
    const { controller, mediaRevoke } = createController();
    await expect(controller.revoke(
      '11111111-1111-4111-8111-111111111111',
      'A'.repeat(43),
      'account-conversation',
      authenticated,
    )).resolves.toEqual({ revoked: true });
    expect(mediaRevoke).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'A'.repeat(43),
      'account-1',
      'account-conversation',
    );
  });

  it('revokes an attachment after reload using authenticated owner scope', async () => {
    const { controller, mediaRevokeOwned } = createController();
    await expect(controller.revoke(
      '11111111-1111-4111-8111-111111111111',
      undefined,
      'account-conversation',
      authenticated,
    )).resolves.toEqual({ revoked: true });
    expect(mediaRevokeOwned).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'account-1',
      'account-conversation',
    );
  });

  it('rejects an actor identity supplied in the request body', async () => {
    const { controller, executeTurn } = createController();
    await expect(controller.chat({
      message: 'Hello',
      conversationId: 'conversation-2',
      actorId: 'forged-user',
    }, authenticated)).rejects.toThrow('ASSISTANT_UNKNOWN_REQUEST_FIELD');
    expect(executeTurn).not.toHaveBeenCalled();
  });

  it('requires explicit external AI consent before general messages can use a provider', async () => {
    const { controller, generate } = createController();
    const result = await controller.chat(
      { message: 'What is photosynthesis?', conversationId: 'consent-required' },
      authenticated,
    );
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      externalAiConsent: false,
      message: 'What is photosynthesis?',
    }));
    expect(result.generationMode).toBe('consent-required');
  });

  it('passes explicit consent to the response generator and fingerprints it in the turn', async () => {
    const { controller, generate, executeTurn } = createController();
    await controller.chat(
      { message: 'Explain photosynthesis', conversationId: 'consented', externalAiConsent: true },
      authenticated,
    );
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      externalAiConsent: true,
      message: 'Explain photosynthesis',
    }));
    expect(executeTurn.mock.calls[0][0].metadata).toEqual({ externalAiConsent: true });
  });

  it('passes decrypted attachment buffers only to the local response processor', async () => {
    const { controller, generate, executeTurn } = createController();
    const id = '11111111-1111-4111-8111-111111111111';
    await controller.chat({
      message: 'Summarize this file',
      conversationId: 'attachment-processing',
      attachmentIds: [id],
      attachmentTokens: { [id]: 'A'.repeat(43) },
      externalAiConsent: false,
    }, authenticated);

    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      attachmentsCount: 1,
      attachments: [expect.objectContaining({ id, mimeType: 'text/plain' })],
      attachmentBuffers: [Buffer.from('file')],
    }));
    expect(executeTurn.mock.calls[0][0].attachments[0]).not.toHaveProperty('accessToken');
    expect(executeTurn.mock.calls[0][0].attachments[0]).not.toHaveProperty('path');
    expect(executeTurn.mock.calls[0][0].attachments[0]).not.toHaveProperty('buffer');
  });

  it('records an explicit eligible per-turn consent decision', async () => {
    const { controller, consentGrant } = createController();
    await controller.chat(
      { message: 'Explain photosynthesis', conversationId: 'audited-consent', externalAiConsent: true },
      authenticated,
    );
    expect(consentGrant).toHaveBeenCalledWith('account-1', 'fa');
  });

  it('blocks external processing when the durable consent audit is unavailable', async () => {
    const { controller, consentGrant, generate } = createController();
    consentGrant.mockResolvedValueOnce(false);
    await controller.chat(
      { message: 'Explain photosynthesis', conversationId: 'consent-audit-unavailable', externalAiConsent: true },
      authenticated,
    );
    expect(consentGrant).toHaveBeenCalledWith('account-1', 'fa');
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      externalAiConsent: false,
      consentAuditAvailable: false,
    }));
  });

  it('does not record a grant for ineligible roles', async () => {
    const { controller, consentGrant } = createController();
    await controller.chat(
      { message: 'Explain photosynthesis', conversationId: 'student-no-consent', externalAiConsent: true },
      { user: { userId: 'student-1', role: 'STUDENT' } },
    );
    expect(consentGrant).not.toHaveBeenCalled();
  });

  it('creates a user-owned memory candidate through the authenticated API', async () => {
    const { controller, memory } = createController();
    await controller.createMemoryCandidate({
      category: 'INTEREST',
      content: 'I enjoy astronomy.',
      locale: 'en',
    }, authenticated);
    expect(memory.createCandidate).toHaveBeenCalledWith(
      'account-1',
      'INTEREST',
      'I enjoy astronomy.',
      'en',
    );
  });

  it('rejects guest access to user memory before reading or writing it', async () => {
    const { controller, memory } = createController();
    await expect(controller.listMemory({})).rejects.toThrow('ASSISTANT_AUTHENTICATION_REQUIRED');
    await expect(controller.createMemoryCandidate({
      category: 'INTEREST',
      content: 'I enjoy astronomy.',
    }, {})).rejects.toThrow('ASSISTANT_AUTHENTICATION_REQUIRED');
    expect(memory.list).not.toHaveBeenCalled();
    expect(memory.createCandidate).not.toHaveBeenCalled();
  });

  it('requires explicit user confirmation before treating a memory candidate as confirmed', async () => {
    const { controller, memory } = createController();
    await controller.confirmMemory('memory-1', authenticated);
    expect(memory.confirm).toHaveBeenCalledWith('account-1', 'memory-1');
  });

  it('supports deletion of all memory for the authenticated account', async () => {
    const { controller, memory } = createController();
    await expect(controller.deleteAllMemory(authenticated)).resolves.toEqual({ deletedCount: 2 });
    expect(memory.deleteAll).toHaveBeenCalledWith('account-1');
  });

  it('supports correction, rejection and deletion with authenticated ownership', async () => {
    const { controller, memory } = createController();
    await controller.correctMemory('memory-1', { content: 'Updated preference', locale: 'en' }, authenticated);
    await expect(controller.rejectMemory('memory-1', authenticated)).resolves.toEqual({ rejected: true });
    await expect(controller.deleteMemory('memory-1', authenticated)).resolves.toEqual({ deleted: true });
    expect(memory.correct).toHaveBeenCalledWith('account-1', 'memory-1', 'Updated preference', 'en');
    expect(memory.reject).toHaveBeenCalledWith('account-1', 'memory-1');
    expect(memory.delete).toHaveBeenCalledWith('account-1', 'memory-1');
  });

  it('returns only the authenticated owner consent audit status', async () => {
    const { controller, consentStatus } = createController();
    const expected = {
      auditEnabled: true,
      perTurnConsentRequired: true,
      lastEvent: { decision: 'REVOKED', locale: 'en', policyVersion: 'assistant-external-ai-v1', source: 'USER_SETTINGS', createdAt: '2026-12-28T00:00:00.000Z' },
    };
    consentStatus.mockResolvedValueOnce(expected);

    await expect(controller.externalAiConsentStatus(authenticated)).resolves.toEqual(expected);
    expect(consentStatus).toHaveBeenCalledWith('account-1');
  });

  it('supports an authenticated consent revocation event', async () => {
    const { controller, consentRevoke } = createController();
    await expect(controller.revokeExternalAiConsent(authenticated, 'en'))
      .resolves.toEqual({ revocationRecorded: true });
    expect(consentRevoke).toHaveBeenCalledWith('account-1', 'en');
  });

  it('does not make student accounts eligible for external AI processing', async () => {
    const { controller, generate } = createController();
    await controller.chat(
      { message: 'What is photosynthesis?', conversationId: 'student-account', externalAiConsent: true },
      { user: { userId: 'student-1', role: 'STUDENT' } },
    );
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      externalAiConsent: true,
      accountEligibleForExternalAi: false,
    }));
  });

  it('rejects non-boolean external AI consent values', async () => {
    const { controller, generate, executeTurn } = createController();
    await expect(controller.chat(
      { message: 'Hello', conversationId: 'invalid-consent', externalAiConsent: 'yes' },
      authenticated,
    )).rejects.toThrow('ASSISTANT_EXTERNAL_AI_CONSENT_INVALID');
    expect(generate).not.toHaveBeenCalled();
    expect(executeTurn).not.toHaveBeenCalled();
  });

  it('rejects an invalid idempotency key', async () => {
    const { controller, executeTurn } = createController();
    await expect(controller.chat(
      { message: 'Hello', conversationId: 'conversation-1' },
      authenticated,
      '   ',
    )).rejects.toThrow('ASSISTANT_INVALID_IDEMPOTENCY_KEY');
    expect(executeTurn).not.toHaveBeenCalled();
  });

  it('passes the locked conversation history to routing as bounded context', async () => {
    const { controller, route, executeTurn } = createController();
    const previousMessages = Array.from({ length: 14 }, (_, index) => ({
      id: `message-${index}`,
      role: index % 2 === 0 ? 'USER' as const : 'ASSISTANT' as const,
      content: `message-${index}`,
      attachments: [],
      createdAt: '2026-12-26T00:00:00.000Z',
    }));
    const snapshot = {
      conversationId: 'conversation-context',
      actorId: 'account-1',
      status: 'ACTIVE' as const,
      version: 7,
      locale: 'fa',
      specialistId: 'discovery-female',
      messages: previousMessages,
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:01:00.000Z',
    };

    executeTurn.mockImplementationOnce(async (_input, handler) =>
      handler({ conversation: snapshot }),
    );

    await controller.chat(
      {
        message: 'بیشتر بگو',
        conversationId: 'conversation-context',
        expertId: 'discovery-female',
      },
      authenticated,
    );

    expect(route).toHaveBeenCalledWith(
      'بیشتر بگو',
      'fa',
      'conversation-context',
      'discovery-female',
      [],
      {
        specialistId: 'discovery-female',
        activeDiscoverySpecialistId: 'discovery-female',
        recentMessages: previousMessages.slice(-12).map(({ role, content }) => ({
          role,
          content,
        })),
        firstName: null,
      },
    );
  });
});
