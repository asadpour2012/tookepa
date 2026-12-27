import { Module } from '@nestjs/common';
import { ConversationCore } from './conversation.core.js';
import { ConversationStore } from './conversation.store.js';
import { InMemoryConversationStore } from './in-memory-conversation.store.js';
import { ConversationEncryptionService } from './conversation-encryption.service.js';
import { PrismaConversationStore } from './prisma-conversation.store.js';

@Module({
  providers: [
    ConversationCore,
    ConversationEncryptionService,
    PrismaConversationStore,
    InMemoryConversationStore,
    { provide: ConversationStore, useExisting: InMemoryConversationStore },
  ],
  exports: [ConversationCore, ConversationStore, PrismaConversationStore, ConversationEncryptionService],
})
export class ConversationModule {}
