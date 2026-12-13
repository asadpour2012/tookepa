import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { ReportService } from './report.service.js';
import { GenerateReportDto } from './report.dto.js';

@Controller('reports')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Post('generate')
  generate(@Body() body: GenerateReportDto) {
    return this.reportService.generate(body.assessmentId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reportService.findOne(id);
  }
}