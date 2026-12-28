import { Injectable } from '@nestjs/common';

@Injectable()
export class ChildProfileService {
  async create(data: { userId: string; name: string; birthYear: number; band: string }) {
    // TODO: persist with userId as the parent/owner foreign key.
    return { id: 'child_1', ...data };
  }
}