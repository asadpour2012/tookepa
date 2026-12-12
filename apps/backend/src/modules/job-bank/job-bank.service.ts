import { Injectable } from '@nestjs/common';

@Injectable()
export class JobBankService {
  async findAll() {
    return [];
  }

  async findOne(id: string) {
    return { id, titleFa: 'نمونه شغل' };
  }
}