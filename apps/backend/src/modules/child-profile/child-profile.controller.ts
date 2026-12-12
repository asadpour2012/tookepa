import { Controller, Post, Body } from '@nestjs/common';
import { ChildProfileService } from './child-profile.service';

@Controller('child-profiles')
export class ChildProfileController {
  constructor(private readonly childProfileService: ChildProfileService) {}

  @Post()
  create(@Body() body: { name: string; birthYear: number; band: string }) {
    return this.childProfileService.create(body);
  }
}