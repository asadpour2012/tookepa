import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { ConversationModule } from '../conversation/conversation.module.js';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { DiscoveryController } from './discovery.controller.js';
import { DiscoveryStateMachine } from './domain/discovery-state-machine.js';
import { DiscoverySessionRepository } from './domain/discovery-session.repository.js';
import { PrismaDiscoverySessionStore } from './domain/prisma-discovery-session.store.js';
import { DiscoveryDialogueManager } from './domain/discovery-dialogue-manager.js';
import { DiscoveryContextManager } from './domain/discovery-context-manager.js';
import { DiscoveryOrchestrator } from './domain/discovery-orchestrator.js';
import { DiscoveryProfileMapper } from './domain/discovery-profile-mapper.js';
import { DiscoveryAttributionResolver } from './domain/discovery-attribution.resolver.js';
import { DiscoveryAccessPolicy } from './domain/discovery-access-policy.js';
import { DiscoverySessionStore } from './domain/discovery-session.store.js';
import { TookepaAiRuntime } from './domain/tookepa-ai.runtime.js';
import { DiscoveryConversationEngine } from './domain/discovery-conversation.engine.js';

export function resolveDiscoverySessionStore(
  driver: string | undefined,
  memory: DiscoverySessionRepository,
  durable: PrismaDiscoverySessionStore,
  encryption: ConversationEncryptionService,
): DiscoverySessionStore {
  const selected = driver ?? 'memory';
  if (selected === 'memory') return memory;
  if (selected === 'prisma') {
    encryption.assertConfigured();
    return durable;
  }
  throw new Error('DISCOVERY_PERSISTENCE_DRIVER_INVALID');
}

@Module({
  imports: [UsersModule, ConversationModule],
  controllers: [DiscoveryController],
  providers: [
    DiscoveryStateMachine,
    DiscoverySessionRepository,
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
      useFactory: (
        memory: DiscoverySessionRepository,
        durable: PrismaDiscoverySessionStore,
        encryption: ConversationEncryptionService,
      ) => resolveDiscoverySessionStore(
        process.env.DISCOVERY_PERSISTENCE_DRIVER,
        memory,
        durable,
        encryption,
      ),
      inject: [DiscoverySessionRepository, PrismaDiscoverySessionStore, ConversationEncryptionService],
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
    TookepaAiRuntime,
    DiscoveryConversationEngine,
  ],
})
export class DiscoveryModule {}
