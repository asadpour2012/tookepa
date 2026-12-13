import { Injectable } from '@nestjs/common';
import db from './db.js';

// Prisma ORM 8 — کلاس PrismaClient وجود ندارد.
// PrismaService فقط client را برای تزریق وابستگی NestJS wrap می‌کند.
@Injectable()
export class PrismaService {
  readonly client = db;

  // دسترسی به مدل‌ها: db.orm.public.User و ...
  get orm() {
    return db.orm;
  }
}