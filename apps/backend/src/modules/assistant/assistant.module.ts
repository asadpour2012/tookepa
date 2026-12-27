import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthModule } from '../auth/auth.module.js';
import { AiGatewayModule } from '../ai-gateway/ai-gateway.module.js';
import { ConversationModule } from '../conversation/conversation.module.js';
import { DiscoveryModule } from '../discovery/discovery.module.js';
import { UsersModule } from '../users/users.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantMediaStore } from './assistant-media.store.js';
import { AssistantRoutingService } from './assistant-routing.service.js';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';
import { AssistantResponseGenerator } from './assistant-response-generator.js';
import { LoopbackAssistantLocalModel } from './assistant-local-model.js';
import { AiConsentService } from './ai-consent.service.js';
import { UserMemoryService } from './user-memory.service.js';
import { LoopbackAudioTranscriber } from './loopback-audio-transcriber.js';
import { AssistantAttachmentProcessor } from './assistant-attachment.processor.js';

@Module({
  imports: [
    AuthModule,
    AiGatewayModule,
    PassportModule,
    UsersModule,
    ConversationModule,
    DiscoveryModule,
  ],
  controllers: [AssistantController],
  providers: [
    AssistantRoutingService,
    AssistantDialogueManager,
    AssistantMediaStore,
    AssistantDiscoveryBridge,
    AssistantResponseGenerator,
    LoopbackAssistantLocalModel,
    AiConsentService,
    UserMemoryService,
    LoopbackAudioTranscriber,
    AssistantAttachmentProcessor,
  ],
  exports: [AssistantRoutingService, AssistantMediaStore],
})
export class AssistantModule {}
