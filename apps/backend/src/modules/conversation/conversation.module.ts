import { Module } from '@nestjs/common';
import { ConversationCore } from './conversation.core.js';
import { ConversationStore } from './conversation.store.js';
import { InMemoryConversationStore } from './in-memory-conversation.store.js';
import { ConversationEncryptionService } from './conversation-encryption.service.js';
import { PrismaConversationStore } from './prisma-conversation.store.js';
import { ConversationOutboxDispatcher } from './conversation-outbox.dispatcher.js';
import { ConversationOutboxWorker } from './conversation-outbox.worker.js';
import { ConversationOutboxPublisherRegistry } from './conversation-outbox.publisher-registry.js';

export function resolveConversationStore(
  driver: string | undefined,
  memory: InMemoryConversationStore,
  durable: PrismaConversationStore,
  encryption: ConversationEncryptionService,
): ConversationStore {
  const selected = driver ?? 'memory';
  if (selected === 'memory') return memory;
  if (selected === 'prisma') {
    encryption.assertConfigured();
    return durable;
  }
  throw new Error('CONVERSATION_PERSISTENCE_DRIVER_INVALID');
}

@Module({
  providers: [
    ConversationCore,
    ConversationEncryptionService,
    PrismaConversationStore,
    ConversationOutboxDispatcher,
    ConversationOutboxPublisherRegistry,
    ConversationOutboxWorker,
    InMemoryConversationStore,
    {
      provide: ConversationStore,
      useFactory: (
        memory: InMemoryConversationStore,
        durable: PrismaConversationStore,
        encryption: ConversationEncryptionService,
      ) => resolveConversationStore(
        process.env.CONVERSATION_PERSISTENCE_DRIVER,
        memory,
        durable,
        encryption,
      ),
      inject: [InMemoryConversationStore, PrismaConversationStore, ConversationEncryptionService],
    },
  ],
  exports: [ConversationCore, ConversationStore, PrismaConversationStore, ConversationEncryptionService, ConversationOutboxDispatcher, ConversationOutboxPublisherRegistry, ConversationOutboxWorker],
})
export class ConversationModule {}
