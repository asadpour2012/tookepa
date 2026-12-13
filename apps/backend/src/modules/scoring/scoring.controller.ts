import { Body, Controller, Post, HttpCode, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ScoringService } from './scoring.service.js';
import { CalculateScoreDto } from './dto/calculate-score.dto.js';

@Controller('scoring')
@UseGuards(AuthGuard('jwt'))
export class ScoringController {
  constructor(private readonly scoring: ScoringService) {}

  @Post('calculate')
  @HttpCode(200)
  calculate(@Body() dto: CalculateScoreDto) {
    return this.scoring.calculate(dto.answers);
  }
}