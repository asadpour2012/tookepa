import { Controller, Get, Param } from '@nestjs/common';
import { JobBankService } from './job-bank.service.js';

@Controller('jobs')
export class JobBankController {
  constructor(private readonly jobBankService: JobBankService) {}

  @Get()
  findAll() {
    return this.jobBankService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.jobBankService.findOne(id);
  }
}