import { Module } from '@nestjs/common';
import { AssistantController } from './assistant.controller.js';
import { AssistantMediaStore } from './assistant-media.store.js';
import { AssistantRoutingService } from './assistant-routing.service.js';

@Module({
  controllers: [AssistantController],
  providers: [AssistantRoutingService, AssistantMediaStore],
  exports: [AssistantRoutingService, AssistantMediaStore],
})
export class AssistantModule {}