import { Module } from '@nestjs/common';
import { ConversationCore } from './conversation.core.js';
import { ConversationStore } from './conversation.store.js';
import { InMemoryConversationStore } from './in-memory-conversation.store.js';

@Module({
  providers: [
    ConversationCore,
    InMemoryConversationStore,
    { provide: ConversationStore, useExisting: InMemoryConversationStore },
  ],
  exports: [ConversationCore, ConversationStore],
})
export class ConversationModule {}
