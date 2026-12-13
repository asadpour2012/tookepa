import { Controller, Post, Body } from '@nestjs/common';
import { MatchingService } from './matching.service.js';

@Controller('matching')
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  @Post('find-jobs')
  findJobs(@Body() body: { assessmentId: string }) {
    return this.matchingService.findJobs(body.assessmentId);
  }
}