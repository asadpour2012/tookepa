import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminService {
  async getStats() {
    return { users: 0, assessments: 0, reports: 0 };
  }
}