import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { DiscoveryController } from './discovery.controller.js';
import { DiscoveryStateMachine } from './domain/discovery-state-machine.js';
import { DiscoverySessionRepository } from './domain/discovery-session.repository.js';
import { PrismaDiscoverySessionStore } from './domain/prisma-discovery-session.store.js';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { PrismaDiscoverySessionStore } from './domain/prisma-discovery-session.store.js';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { DiscoveryDialogueManager } from './domain/discovery-dialogue-manager.js';
import { DiscoveryContextManager } from './domain/discovery-context-manager.js';
import { DiscoveryOrchestrator } from './domain/discovery-orchestrator.js';
import { DiscoveryProfileMapper } from './domain/discovery-profile-mapper.js';
import { DiscoveryAttributionResolver } from './domain/discovery-attribution.resolver.js';
import { DiscoveryAccessPolicy } from './domain/discovery-access-policy.js';
import { DiscoverySessionStore } from './domain/discovery-session.store.js';
import { TookepaAiRuntime } from './domain/tookepa-ai.runtime.js';
import { DiscoveryConversationEngine } from './domain/discovery-conversation.engine.js';

@Module({
  imports: [UsersModule],
  controllers: [DiscoveryController],
  providers: [
    DiscoveryStateMachine,
    DiscoverySessionRepository,
    PrismaDiscoverySessionStore,
    ConversationEncryptionService,
    PrismaDiscoverySessionStore,
    DiscoveryDialogueManager,
    DiscoveryContextManager,
    DiscoveryOrchestrator,
    DiscoveryProfileMapper,
    DiscoveryAttributionResolver,
    DiscoveryAccessPolicy,
    TookepaAiRuntime,
    DiscoveryConversationEngine,
    {
      provide: DiscoverySessionStore,
      useExisting: DiscoverySessionRepository,
    },
  ],
  exports: [
    DiscoveryStateMachine,
    DiscoveryDialogueManager,
    DiscoveryContextManager,
    DiscoveryOrchestrator,
    DiscoveryProfileMapper,
    DiscoveryAttributionResolver,
    DiscoveryAccessPolicy,
    DiscoverySessionStore,
    PrismaDiscoverySessionStore,
    PrismaDiscoverySessionStore,
    TookepaAiRuntime,
    DiscoveryConversationEngine,
  ],
})
export class DiscoveryModule {}
