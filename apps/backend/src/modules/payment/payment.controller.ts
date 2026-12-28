import { Controller, Post, Body, Get, Query, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { PaymentService } from './payment.service.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
}

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('request')
  @UseGuards(AuthGuard('jwt'))
  request(@Req() req: AuthenticatedRequest, @Body() body: { reportId: string; amount: number }) {
    return this.paymentService.request(body.reportId, body.amount, req.user.userId);
  }

  @Get('callback')
  callback(@Query() query: Record<string, unknown>) {
    return this.paymentService.verify(query);
  }
}