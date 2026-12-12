import { Injectable } from '@nestjs/common';

@Injectable()
export class UsersService {
  async findOne(id: string) {
    // TODO: دریافت کاربر از دیتابیس
    return { id, phone: '09120000000', role: 'STUDENT' };
  }
}