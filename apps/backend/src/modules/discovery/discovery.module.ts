import { Module } from '@nestjs/common';
import { DiscoveryStateMachine } from './domain/discovery-state-machine.js';

@Module({
  providers: [DiscoveryStateMachine],
  exports: [DiscoveryStateMachine],
})
export class DiscoveryModule {}