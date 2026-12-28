import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ReportService } from '../report/report.service.js';

@Injectable()
export class GapPlanService {
  constructor(private readonly reports: ReportService) {}

  async create(reportId: string, userId: string) {
    await this.reports.findOne(reportId, userId);
    throw new ServiceUnavailableException('GAP_PLAN_PERSISTENCE_NOT_CONFIGURED');
  }

  async findOne(_id: string, _userId: string) {
    throw new ServiceUnavailableException('GAP_PLAN_PERSISTENCE_NOT_CONFIGURED');
  }
}