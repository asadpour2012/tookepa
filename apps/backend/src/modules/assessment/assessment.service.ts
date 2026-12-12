import { Injectable } from '@nestjs/common';

@Injectable()
export class AssessmentService {
  async create(data: { band: string; formId: string }) {
    // TODO: ایجاد ارزیابی در دیتابیس
    return { id: 'assessment_1', ...data, status: 'IN_PROGRESS' };
  }
}