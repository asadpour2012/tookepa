import { Controller, Post, Body, Get, Query } from '@nestjs/common';
import { PaymentService } from './payment.service.js';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('request')
  request(@Body() body: { reportId: string; amount: number }) {
    return this.paymentService.request(body.reportId, body.amount);
  }

  @Get('callback')
  callback(@Query() query: any) {
    return this.paymentService.verify(query);
  }
}