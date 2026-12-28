import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { MatchingService } from './matching.service.js';
import { FindJobsDto } from './matching.dto.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('matching')
@UseGuards(AuthGuard('jwt'))
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  @Post('find-jobs')
  findJobs(@Req() req: AuthenticatedRequest, @Body() body: FindJobsDto) {
    return this.matchingService.findJobs(body.assessmentId, req.user.userId);
  }
}
