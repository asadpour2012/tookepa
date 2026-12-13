import { Module } from '@nestjs/common';
import { ChildProfileController } from './child-profile.controller.js';
import { ChildProfileService } from './child-profile.service.js';

@Module({
  controllers: [ChildProfileController],
  providers: [ChildProfileService],
  exports: [ChildProfileService],
})
export class ChildProfileModule {}