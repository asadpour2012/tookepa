import { describe, expect, it, vi } from 'vitest';
import { ConversationCore } from '../conversation/conversation.core.js';
import { InMemoryConversationStore } from '../conversation/in-memory-conversation.store.js';
import type {
  ConversationAggregate,
  ConversationReceipt,
} from '../conversation/conversation.types.js';
import { DiscoveryContextManager } from '../discovery/domain/discovery-context-manager.js';
import { DiscoveryConversationEngine } from '../discovery/domain/discovery-conversation.engine.js';
import { DiscoveryDialogueManager } from '../discovery/domain/discovery-dialogue-manager.js';
import { DiscoveryOrchestrator } from '../discovery/domain/discovery-orchestrator.js';
import { DiscoverySessionRepository } from '../discovery/domain/discovery-session.repository.js';
import { DiscoveryStateMachine } from '../discovery/domain/discovery-state-machine.js';
import { TookepaAiRuntime } from '../discovery/domain/tookepa-ai.runtime.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';
import type { AssistantTurn } from './assistant-routing.service.js';

class FailOnceConversationStore extends InMemoryConversationStore {
  private failNextCommit = true;

  override async commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
    reservationToken: string,
  ): Promise<void> {
    if (this.failNextCommit) {
      this.failNextCommit = false;
      throw new Error('CONVERSATION_COMMIT_FAILED');
    }
    return super.commitTurn(aggregate, receipt, expectedVersion, reservationToken);
  }
}

function createDiscovery() {
  const sessions = new DiscoverySessionRepository();
  const stateMachine = new DiscoveryStateMachine();
  const dialogue = new DiscoveryDialogueManager();
  const context = new DiscoveryContextManager(dialogue);
  const orchestrator = new DiscoveryOrchestrator(
    stateMachine,
    sessions,
    dialogue,
    context,
  );
  const runtime = new TookepaAiRuntime();
  const engine = new DiscoveryConversationEngine(orchestrator, runtime, sessions);
  const localModel = { isEnabled: () => false, generate: async () => null };
  const bridge = new AssistantDiscoveryBridge(engine, sessions, localModel as any, new AssistantDialogueManager(localModel as any));
  return { sessions, orchestrator, runtime, bridge };
}

function assistantTurn(conversationId: string): AssistantTurn {
  return {
    conversationId,
    conversationKind: 'EXPERT',
    route: 'DISCOVERY',
    expertId: 'discovery-male',
    expert: 'آرمان',
    assistantMessage: 'پاسخ پایه',
    sender: { type: 'USER', id: null },
    recipient: { type: 'EXPERT', id: 'discovery-male' },
    attachments: [],
    engine: 'tookepa',
    generationMode: 'controlled-template',
  };
}

describe('Conversation and Discovery transaction coordination', () => {
  it('rolls back a partially executed multi-command Discovery turn before retry', async () => {
    const { sessions, runtime, bridge } = createDiscovery();
    const originalGenerate = runtime.generate.bind(runtime);
    let generationCount = 0;
    const generate = vi.spyOn(runtime, 'generate').mockImplementation((result, locale) => {
      generationCount += 1;
      if (generationCount === 3) {
        throw new Error('DISCOVERY_MESSAGE_GENERATION_FAILED');
      }
      return originalGenerate(result, locale);
    });

    const input = {
      conversationId: 'conversation-1',
      commandId: 'command-1',
      actorId: 'actor-1',
      locale: 'fa' as const,
      message: 'می‌خواهم علایقم را بشناسم',
    };
    const turn = assistantTurn(input.conversationId);

    await expect(bridge.execute(input, turn)).rejects.toThrow('DISCOVERY_MESSAGE_GENERATION_FAILED');
    expect(sessions.get(input.conversationId)).toBeNull();
    expect(sessions.getReceipt(input.conversationId, 'command-1:start')).toBeNull();
    expect(sessions.getReceipt(input.conversationId, input.commandId)).toBeNull();

    generate.mockRestore();

    const result = await bridge.execute(input, turn);
    const committed = sessions.get(input.conversationId);
    expect(result.assistantMessage).toContain('این روزها مهم‌ترین موضوع');
    expect(committed?.state.stage).toBe('S3');
    expect(committed?.answers).toHaveLength(1);
    expect(sessions.getReceipt(input.conversationId, input.commandId)).not.toBeNull();
  });

  it('replays the committed Discovery receipt when the outer Conversation commit fails', async () => {
    const { sessions, orchestrator, bridge } = createDiscovery();
    const conversationStore = new FailOnceConversationStore();
    const conversation = new ConversationCore(conversationStore);
    const execute = vi.spyOn(orchestrator, 'execute');

    const input = {
      conversationId: 'conversation-2',
      commandId: 'command-2',
      actorId: 'actor-1',
      locale: 'fa',
      userMessage: 'سلام',
      attachments: [],
      specialistId: 'discovery-male',
    };
    const discoveryInput = {
      conversationId: input.conversationId,
      commandId: input.commandId,
      actorId: input.actorId,
      locale: 'fa' as const,
      message: input.userMessage,
    };
    const handler = vi.fn(() => bridge.execute(
      discoveryInput,
      assistantTurn(input.conversationId),
    ));

    await expect(conversation.executeTurn(input, handler)).rejects.toThrow('CONVERSATION_COMMIT_FAILED');

    expect(await conversationStore.get(input.conversationId)).toBeNull();
    expect(await conversationStore.getReceipt(input.conversationId, input.commandId)).toBeNull();
    expect(sessions.get(input.conversationId)?.state.stage).toBe('S0');
    expect(sessions.getReceipt(input.conversationId, input.commandId)).not.toBeNull();

    const result = await conversation.executeTurn(input, handler);

    expect(result.assistantMessage).toContain('به توکپا خوش آمدی');
    expect(handler).toHaveBeenCalledTimes(2);
    expect(execute).toHaveBeenCalledOnce();
    expect((await conversationStore.get(input.conversationId))?.version).toBe(1);
    expect(sessions.get(input.conversationId)?.state.stage).toBe('S0');
  });
});