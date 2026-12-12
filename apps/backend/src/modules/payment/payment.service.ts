import { Injectable } from '@nestjs/common';

@Injectable()
export class PaymentService {
  async request(reportId: string, amount: number) {
    return { reportId, amount, paymentUrl: 'https://zarinpal.com/...' };
  }

  async verify(query: any) {
    return { status: 'OK', refId: '123456' };
  }
}