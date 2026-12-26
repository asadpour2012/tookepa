import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthModule } from '../auth/auth.module.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { ConversationModule } from '../conversation/conversation.module.js';
import { DiscoveryModule } from '../discovery/discovery.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantMediaStore } from './assistant-media.store.js';
import { AssistantRoutingService } from './assistant-routing.service.js';

@Module({
  imports: [AuthModule, PassportModule, ConversationModule, DiscoveryModule],
  controllers: [AssistantController],
  providers: [
    AssistantRoutingService,
    AssistantMediaStore,
    OptionalJwtAuthGuard,
    AssistantDiscoveryBridge,
  ],
  exports: [AssistantRoutingService, AssistantMediaStore],
})
export class AssistantModule {}