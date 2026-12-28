import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthModule } from '../auth/auth.module.js';
import { AiGatewayModule } from '../ai-gateway/ai-gateway.module.js';
import { ConversationModule } from '../conversation/conversation.module.js';
import { DiscoveryModule } from '../discovery/discovery.module.js';
import { UsersModule } from '../users/users.module.js';
import { AssistantController } from './assistant.controller.js';
import { ExpertKnowledgeController } from '../knowledge/expert-knowledge.controller.js';
import { ExpertKnowledgeService } from '../knowledge/expert-knowledge.service.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantMediaStore } from './assistant-media.store.js';
import { AssistantRoutingService } from './assistant-routing.service.js';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';
import { AssistantResponseGenerator } from './assistant-response-generator.js';
import { LoopbackAssistantLocalModel } from './assistant-local-model.js';
import { AiConsentService } from './ai-consent.service.js';
import { UserMemoryService } from './user-memory.service.js';
import { LoopbackAudioTranscriber } from './loopback-audio-transcriber.js';
import { LoopbackAudioSynthesizer } from './loopback-audio-synthesizer.js';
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
  controllers: [AssistantController, ExpertKnowledgeController],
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
    LoopbackAudioSynthesizer,
    AssistantAttachmentProcessor,
    ExpertKnowledgeService,
  ],
  exports: [AssistantRoutingService, AssistantMediaStore],
})
export class AssistantModule {}
