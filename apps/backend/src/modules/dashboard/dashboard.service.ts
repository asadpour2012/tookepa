import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardService {
  async getProgress(userId: string) {
    return { userId, progress: 0, steps: [] };
  }
}