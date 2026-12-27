import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthModule } from '../auth/auth.module.js';
import { ConversationModule } from '../conversation/conversation.module.js';
import { DiscoveryModule } from '../discovery/discovery.module.js';
import { UsersModule } from '../users/users.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantMediaStore } from './assistant-media.store.js';
import { AssistantRoutingService } from './assistant-routing.service.js';

@Module({
  imports: [
    AuthModule,
    PassportModule,
    UsersModule,
    ConversationModule,
    DiscoveryModule,
  ],
  controllers: [AssistantController],
  providers: [
    AssistantRoutingService,
    AssistantMediaStore,
    AssistantDiscoveryBridge,
  ],
  exports: [AssistantRoutingService, AssistantMediaStore],
})
export class AssistantModule {}
