import { Controller, Post, Body } from '@nestjs/common';
import { AssessmentService } from './assessment.service';

@Controller('assessments')
export class AssessmentController {
  constructor(private readonly assessmentService: AssessmentService) {}

  @Post()
  create(@Body() body: { band: string; formId: string }) {
    return this.assessmentService.create(body);
  }
}