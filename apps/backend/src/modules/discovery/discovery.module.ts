import { Module } from '@nestjs/common';
import { DiscoveryStateMachine } from './domain/discovery-state-machine.js';
import { DiscoverySessionRepository } from './domain/discovery-session.repository.js';
import { DiscoveryDialogueManager } from './domain/discovery-dialogue-manager.js';
import { DiscoveryContextManager } from './domain/discovery-context-manager.js';
import { DiscoveryOrchestrator } from './domain/discovery-orchestrator.js';
import { DiscoveryProfileMapper } from './domain/discovery-profile-mapper.js';

@Module({
  providers: [
    DiscoveryStateMachine,
    DiscoverySessionRepository,
    DiscoveryDialogueManager,
    DiscoveryContextManager,
    DiscoveryOrchestrator,
    DiscoveryProfileMapper,
  ],
  exports: [
    DiscoveryStateMachine,
    DiscoveryDialogueManager,
    DiscoveryContextManager,
    DiscoveryOrchestrator,
    DiscoveryProfileMapper,
  ],
})
export class DiscoveryModule {}