import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ReportService } from '../report/report.service.js';

@Injectable()
export class PaymentService {
  constructor(private readonly reports: ReportService) {}

  async request(reportId: string, _amount: number, userId: string) {
    await this.reports.findOne(reportId, userId);
    throw new ServiceUnavailableException('PAYMENT_PROVIDER_NOT_CONFIGURED');
  }

  async verify(_query: Record<string, unknown>) {
    throw new ServiceUnavailableException('PAYMENT_VERIFICATION_NOT_CONFIGURED');
  }
}