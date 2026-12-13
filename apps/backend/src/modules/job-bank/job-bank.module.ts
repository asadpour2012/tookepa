import { Module } from '@nestjs/common';
import { JobBankController } from './job-bank.controller.js';
import { JobBankService } from './job-bank.service.js';

@Module({
  controllers: [JobBankController],
  providers: [JobBankService],
  exports: [JobBankService],
})
export class JobBankModule {}