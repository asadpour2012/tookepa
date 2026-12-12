import { Injectable } from '@nestjs/common';

@Injectable()
export class ChildProfileService {
  async create(data: { name: string; birthYear: number; band: string }) {
    // TODO: ذخیره در دیتابیس
    return { id: 'child_1', ...data };
  }
}