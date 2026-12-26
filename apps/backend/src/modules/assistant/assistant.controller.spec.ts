import { describe, expect, it, vi } from 'vitest';
import { AssistantController } from './assistant.controller.js';

function createController() {
  const route = vi.fn((_message, _locale, conversationId, expertId, attachments) => ({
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
  const mediaGet = vi.fn().mockResolvedValue({ attachment: {
    id: '11111111-1111-4111-8111-111111111111', name: 'file.txt', mimeType: 'text/plain', size: 4, kind: 'file', url: '/assistant/attachments/11111111-1111-4111-8111-111111111111',
  } });
  const mediaSave = vi.fn();
  const controller = new AssistantController(
    { route } as never,
    { get: mediaGet, save: mediaSave } as never,
    { executeTurn } as never,
    { execute: vi.fn() } as never,
  );
  return { controller, route, executeTurn, mediaGet, mediaSave };
}

describe('AssistantController', () => {
  it('uses the authenticated JWT identity as the conversation actor', async () => {
    const { controller, executeTurn } = createController();
    await controller.chat(
      { message: 'Hello', conversationId: 'conversation-auth' },
      { user: { userId: 'account-1' } },
    );
    expect(executeTurn.mock.calls[0][0].actorId).toBe('account-1');
  });

  it('scopes guest identity to the conversation capability', async () => {
    const { controller, executeTurn } = createController();
    await controller.chat({ message: 'Hello', conversationId: 'guest-1' }, {});
    expect(executeTurn.mock.calls[0][0].actorId).toBe('guest:guest-1');
  });

  it('resolves a guest attachment only with its token and conversation owner', async () => {
    const { controller, mediaGet } = createController();
    const id = '11111111-1111-4111-8111-111111111111';
    await controller.chat({
      message: 'Please review this', conversationId: 'guest-conversation',
      attachmentIds: [id], attachmentTokens: { [id]: 'A'.repeat(43) },
    }, {});
    expect(mediaGet).toHaveBeenCalledWith(id, 'A'.repeat(43), 'guest:guest-conversation');
  });

  it('requires a conversation capability for guest uploads', async () => {
    const { controller, mediaSave } = createController();
    const file = { buffer: Buffer.from('file'), originalname: 'file.txt', mimetype: 'text/plain', size: 4 };
    expect(() => controller.upload(file, {}, undefined)).toThrow('ASSISTANT_ATTACHMENT_OWNER_REQUIRED');
    await controller.upload(file, {}, 'guest-conversation');
    expect(mediaSave).toHaveBeenCalledWith(file, 'guest:guest-conversation');
  });

  it('rejects an actor identity supplied in the request body', async () => {
    const { controller, executeTurn } = createController();
    await expect(controller.chat({
      message: 'Hello',
      conversationId: 'guest-conversation-2',
      actorId: 'forged-user',
    }, {})).rejects.toThrow('ASSISTANT_UNKNOWN_REQUEST_FIELD');
    expect(executeTurn).not.toHaveBeenCalled();
  });

  it('rejects an invalid idempotency key', async () => {
    const { controller, executeTurn } = createController();
    await expect(controller.chat(
      { message: 'Hello', conversationId: 'conversation-1' },
      {},
      '   ',
    )).rejects.toThrow('ASSISTANT_INVALID_IDEMPOTENCY_KEY');
    expect(executeTurn).not.toHaveBeenCalled();
  });
});
