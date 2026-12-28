import { Module } from '@nestjs/common';
import { ParentGuard } from '../auth/guards/parent.guard.js';
import { ChildProfileController } from './child-profile.controller.js';
import { ChildProfileService } from './child-profile.service.js';

@Module({
  controllers: [ChildProfileController],
  providers: [ChildProfileService, ParentGuard],
  exports: [ChildProfileService],
})
export class ChildProfileModule {}