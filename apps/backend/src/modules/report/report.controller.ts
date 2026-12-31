import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { ReportService } from './report.service.js';
import { GenerateReportDto } from './report.dto.js';
import { normalizeReportLocale } from './llm/report-locale.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('reports')
@UseGuards(AuthGuard('jwt'))
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Post('generate')
  generate(
    @Req() req: AuthenticatedRequest,
    @Body() body: GenerateReportDto,
  ) {
    const locale = normalizeReportLocale(req.headers['accept-language']);
    return this.reportService.generate(body.assessmentId, req.user.userId, locale);
  }

  @Get('me')
  findLatestForUser(@Req() req: AuthenticatedRequest) {
    return this.reportService.findLatestForUser(req.user.userId);
  }

  @Get(':id')
  findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.reportService.findOne(id, req.user.userId);
  }
}
