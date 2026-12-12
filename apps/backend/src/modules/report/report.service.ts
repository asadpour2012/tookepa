import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportService {
  async generate(assessmentId: string) {
    return { assessmentId, status: 'PENDING' };
  }

  async findOne(id: string) {
    return { id, status: 'GENERATED', payload: {} };
  }
}