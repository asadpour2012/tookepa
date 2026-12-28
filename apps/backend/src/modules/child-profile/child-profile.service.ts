import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export type ChildProfileBand = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';
export type ConsentLocale = 'fa' | 'en' | 'ar' | 'zh';

export interface ChildProfileInput {
  parentId: string;
  name: string;
  birthYear: number;
  band: ChildProfileBand;
  consentAccepted: boolean;
  locale: ConsentLocale;
}

export interface ChildProfileRecord {
  id: string;
  parentId: string;
  name: string;
  birthYear: number;
  band: ChildProfileBand;
  createdAt: string;
}

const PARENT_CONSENT_TEXT: Record<ConsentLocale, string> = {
  fa: 'من به‌عنوان والد یا سرپرست قانونی، تأیید می‌کنم که مجاز به ایجاد این پروفایل هستم و با ثبت اطلاعات فرزندم موافقم.',
  en: "I confirm that I am the child's parent or legal guardian, have authority to create this profile, and consent to recording the child's information.",
  ar: 'أؤكد بصفتي الوالد أو الوصي القانوني أنني مخوّل بإنشاء هذا الملف وأوافق على تسجيل معلومات طفلي.',
  zh: '我确认自己是孩子的父母或法定监护人，有权创建此档案，并同意记录孩子的信息。',
};

@Injectable()
export class ChildProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: ChildProfileInput): Promise<ChildProfileRecord> {
    if (input.consentAccepted !== true) {
      throw new BadRequestException('CHILD_PROFILE_PARENT_CONSENT_REQUIRED');
    }
    if (!['fa', 'en', 'ar', 'zh'].includes(input.locale)) {
      throw new BadRequestException('CHILD_PROFILE_LOCALE_INVALID');
    }
    if (!['BAND_7_10', 'BAND_11_14', 'BAND_15_18'].includes(input.band)) {
      throw new BadRequestException('CHILD_PROFILE_BAND_INVALID');
    }
    if (typeof input.name !== 'string') {
      throw new BadRequestException('CHILD_PROFILE_NAME_INVALID');
    }

    const name = input.name.normalize('NFC').trim();
    if (!name || name.length > 80) {
      throw new BadRequestException('CHILD_PROFILE_NAME_INVALID');
    }

    const currentYear = new Date().getFullYear();
    const ageByBirthYear = currentYear - input.birthYear;
    if (!Number.isInteger(input.birthYear) || ageByBirthYear < 6 || ageByBirthYear > 18) {
      throw new BadRequestException('CHILD_PROFILE_BIRTH_YEAR_OUT_OF_RANGE');
    }
    const bandAgeRange: Record<ChildProfileBand, [number, number]> = {
      BAND_7_10: [6, 10],
      BAND_11_14: [10, 14],
      BAND_15_18: [14, 18],
    };
    const [minimumAge, maximumAge] = bandAgeRange[input.band];
    if (ageByBirthYear < minimumAge || ageByBirthYear > maximumAge) {
      throw new BadRequestException('CHILD_PROFILE_AGE_BAND_MISMATCH');
    }

    const created = await this.prisma.orm.public.ChildProfile.create({
      parentId: input.parentId,
      name,
      birthYear: input.birthYear,
      band: input.band,
      consentText: PARENT_CONSENT_TEXT[input.locale],
      consentAt: new Date(),
    });

    return this.toRecord(created);
  }

  async findAll(parentId: string): Promise<ChildProfileRecord[]> {
    const records = await this.prisma.orm.public.ChildProfile
      .where({ parentId })
      .orderBy((profile) => profile.createdAt.desc())
      .all();

    return records.map((record: any) => this.toRecord(record));
  }

  async findOne(id: string, parentId: string): Promise<ChildProfileRecord> {
    const record = await this.prisma.orm.public.ChildProfile
      .where({ id, parentId })
      .first();

    if (!record) {
      throw new NotFoundException('CHILD_PROFILE_NOT_FOUND');
    }

    return this.toRecord(record);
  }

  private toRecord(record: any): ChildProfileRecord {
    return {
      id: record.id,
      parentId: record.parentId,
      name: record.name,
      birthYear: record.birthYear,
      band: record.band,
      createdAt: record.createdAt instanceof Date
        ? record.createdAt.toISOString()
        : String(record.createdAt),
    };
  }
}
