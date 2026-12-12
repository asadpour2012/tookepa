import { Module } from '@nestjs/common';
import { JobBankController } from './job-bank.controller';
import { JobBankService } from './job-bank.service';

@Module({
  controllers: [JobBankController],
  providers: [JobBankService],
  exports: [JobBankService],
})
export class JobBankModule {}