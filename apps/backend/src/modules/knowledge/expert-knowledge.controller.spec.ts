import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ExpertKnowledgeController } from './expert-knowledge.controller.js';

function createController() {
  const knowledge = {
    listDocuments: vi.fn().mockResolvedValue([]),
    createDraft: vi.fn().mockResolvedValue({ id: 'document-1', status: 'DRAFT', chunkCount: 1 }),
    approve: vi.fn().mockResolvedValue(undefined),
    revoke: vi.fn().mockResolvedValue(undefined),
  };
  return {
    controller: new ExpertKnowledgeController(knowledge as never),
    knowledge,
  };
}

const admin = { user: { userId: 'admin-1', role: 'ADMIN' } };
const student = { user: { userId: 'student-1', role: 'STUDENT' } };

describe('ExpertKnowledgeController', () => {
  it('restricts document listing to authenticated administrators', async () => {
    const { controller, knowledge } = createController();
    await expect(controller.list({ user: null })).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.list(student)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.list(admin)).resolves.toEqual({ documents: [] });
    expect(knowledge.listDocuments).toHaveBeenCalledOnce();
  });

  it('accepts only declared draft fields and records the administrator as creator', async () => {
    const { controller, knowledge } = createController();
    const input = {
      sourceKey: 'career-guide',
      title: 'Career guide',
      sourceType: 'CURATED_REFERENCE',
      sourceTitle: 'Editorial team',
      language: 'en',
      specialistId: 'general',
      minimumRole: 'STUDENT',
      version: 1,
      content: 'Career planning starts with interests and strengths.',
    };
    await expect(controller.createDraft({ ...input, ownerId: 'attacker' }, admin))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.createDraft(input, student)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.createDraft(input, admin)).resolves.toMatchObject({
      id: 'document-1',
      status: 'DRAFT',
    });
    expect(knowledge.createDraft).toHaveBeenCalledWith(input, 'admin-1');
  });

  it('records the administrator who approves and revokes a source version', async () => {
    const { controller, knowledge } = createController();
    await expect(controller.approve('document-1', student)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.approve('document-1', admin)).resolves.toEqual({
      id: 'document-1',
      status: 'ACTIVE',
    });
    await expect(controller.revoke('document-1', admin)).resolves.toEqual({
      id: 'document-1',
      status: 'REVOKED',
    });
    expect(knowledge.approve).toHaveBeenCalledWith('document-1', 'admin-1');
    expect(knowledge.revoke).toHaveBeenCalledWith('document-1', 'admin-1');
  });

  it('maps missing and non-approvable documents to stable API errors', async () => {
    const { controller, knowledge } = createController();
    knowledge.approve.mockRejectedValueOnce(new Error('EXPERT_KNOWLEDGE_DOCUMENT_NOT_FOUND'));
    await expect(controller.approve('missing', admin)).rejects.toBeInstanceOf(NotFoundException);
    knowledge.approve.mockRejectedValueOnce(new Error('EXPERT_KNOWLEDGE_PREVIOUS_VERSION_ACTIVE'));
    await expect(controller.approve('document-1', admin)).rejects.toBeInstanceOf(BadRequestException);
  });
});
