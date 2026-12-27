import { Module } from '@nestjs/common';
import { ConversationCore } from './conversation.core.js';
import { ConversationStore } from './conversation.store.js';
import { InMemoryConversationStore } from './in-memory-conversation.store.js';

@Module({
  providers: [
    // The durable Prisma store is intentionally not bound here yet. Runtime
    // cutover requires the application encryption service and transactional
    // optimistic-concurrency adapter to pass the persistence release gates.
    ConversationCore,
    InMemoryConversationStore,
    { provide: ConversationStore, useExisting: InMemoryConversationStore },
  ],
  exports: [ConversationCore, ConversationStore],
})
export class ConversationModule {}
