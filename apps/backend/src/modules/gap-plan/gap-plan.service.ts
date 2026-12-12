import { Injectable } from '@nestjs/common';

@Injectable()
export class GapPlanService {
  async create(reportId: string) {
    return { id: 'plan_1', reportId, weeks: [] };
  }

  async findOne(id: string) {
    return { id, weeks: [] };
  }
}