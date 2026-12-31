import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  HttpCode,
  UseGuards,
  Req,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { AssessmentService } from './assessment.service.js';
import { StartAssessmentDto } from './dto/start-assessment.dto.js';
import { SubmitAnswerDto } from './dto/submit-answer.dto.js';
import { RIASEC_ITEMS } from './riasec-items.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('assessment')
@UseGuards(AuthGuard('jwt'))
export class AssessmentController {
  constructor(private readonly assessment: AssessmentService) {}

  @Post('start')
  @HttpCode(201)
  start(@Req() req: AuthenticatedRequest, @Body() dto: StartAssessmentDto) {
    return this.assessment.start(req.user.userId, dto.band, dto.newAttempt === true);
  }

  // P136a: GET /assessment/me — آخرین assessment کاربر (برای داشبورد P134)
  @Get('me')
  @HttpCode(200)
  async me(@Req() req: AuthenticatedRequest) {
    const record = await this.assessment.getLatestForUser(req.user.userId);
    if (!record) {
      throw new NotFoundException('ارزیابی یافت نشد — ابتدا یک ارزیابی شروع کنید');
    }
    return record;
  }

  @Get('history')
  @HttpCode(200)
  history(@Req() req: AuthenticatedRequest) {
    return this.assessment.getHistoryForUser(req.user.userId);
  }

  @Get(':id')
  @HttpCode(200)
  get(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.assessment.get(id, req.user.userId);
  }

  @Get(':id/items')
  @HttpCode(200)
  items(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.assessment.get(id, req.user.userId).then((r) => ({
      items: RIASEC_ITEMS,
      answered: r.answers.length,
      total: RIASEC_ITEMS.length,
    }));
  }

  @Post(':id/answer')
  @HttpCode(200)
  submitAnswer(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: SubmitAnswerDto,
  ) {
    return this.assessment.submitAnswer(id, req.user.userId, dto.itemId, dto.valueNum);
  }

  @Post(':id/complete')
  @HttpCode(200)
  complete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.assessment.complete(id, req.user.userId);
  }
}