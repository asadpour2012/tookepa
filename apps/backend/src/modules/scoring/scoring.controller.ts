import { Controller, Post, Body } from '@nestjs/common';
import { ScoringService } from './scoring.service';

@Controller('scoring')
export class ScoringController {
  constructor(private readonly scoringService: ScoringService) {}

  @Post('calculate')
  calculate(@Body() body: { assessmentId: string }) {
    return this.scoringService.calculate(body.assessmentId);
  }
}