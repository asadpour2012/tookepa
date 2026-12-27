import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface UserProfile {
  id: string;
  phone: string;
  role: string;
  firstName: string | null;
  lastName: string | null;
}

export interface IdentityStatus {
  complete: boolean;
  missingFields: Array<'firstName' | 'lastName'>;
  firstName: string | null;
  lastName: string | null;
}

const NON_NAME_TOKENS = new Set([
  // Persian greetings, acknowledgements and conversational fillers.
  'سلام', 'درود', 'خداحافظ', 'بدرود', 'ممنون', 'ممنونم', 'متشکرم',
  'سپاس', 'مرسی', 'خوبم', 'خوبی', 'چطوری', 'چطورید', 'چه', 'خبر',
  'احوال', 'احوالی', 'پرسی', 'باشه', 'بله', 'خیر', 'نه', 'آره',
  'اره', 'اوکی', 'لطفا', 'لطفاً', 'ببخشید', 'متاسفم', 'متأسفم',
  // Common English conversational responses.
  'hi', 'hello', 'hey', 'thanks', 'thank', 'you', 'goodbye', 'bye',
  'welcome', 'okay', 'ok', 'yes', 'no',
  // Common Arabic conversational responses.
  'مرحبا', 'أهلا', 'اهلا', 'السلام', 'عليكم', 'شكرا', 'شكرًا',
  'مع', 'السلامة',
  // Common Chinese greetings and acknowledgements.
  '你好', '您好', '谢谢', '再见',
]);

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string): Promise<UserProfile> {
    const user = await this.prisma.client.orm.public.User
      .where({ id })
      .first();

    if (!user) {
      throw new NotFoundException('USER_NOT_FOUND');
    }

    return {
      id: user.id,
      phone: user.phone,
      role: user.role,
      firstName: user.firstName ?? null,
      lastName: user.lastName ?? null,
    };
  }

  async getIdentityStatus(id: string): Promise<IdentityStatus> {
    const user = await this.findOne(id);
    const missingFields: IdentityStatus['missingFields'] = [];

    if (!this.isCompleteName(user.firstName)) {
      missingFields.push('firstName');
    }
    if (!this.isCompleteName(user.lastName)) {
      missingFields.push('lastName');
    }

    return {
      complete: missingFields.length === 0,
      missingFields,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  private isConversationalResponse(value: string): boolean {
    const normalized = value
      .normalize('NFC')
      .toLocaleLowerCase()
      .replace(/[؟?!.,،؛:()[\]{}"'"`]/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim();

    if (!normalized) return true;
    return normalized
      .split(/[\s-]+/u)
      .some((token) => NON_NAME_TOKENS.has(token));
  }

  private isCompleteName(value: string | null): boolean {
    if (typeof value !== 'string') return false;

    const normalized = value.normalize('NFC').trim();
    return normalized.length > 0 &&
      normalized.length <= 80 &&
      !/[\u0000-\u001f\u007f]/u.test(normalized) &&
      /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(normalized) &&
      !this.isConversationalResponse(normalized);
  }

  async submitIdentityAnswer(
    id: string,
    fieldInput: unknown,
    answerInput: unknown,
  ): Promise<{
    user: UserProfile;
    accepted: boolean;
    missingFields: IdentityStatus['missingFields'];
  }> {
    if (fieldInput !== 'firstName' && fieldInput !== 'lastName') {
      throw new BadRequestException('USER_IDENTITY_FIELD_INVALID');
    }

    const status = await this.getIdentityStatus(id);
    const currentField = status.missingFields[0];

    if (!currentField || currentField !== fieldInput) {
      return {
        user: await this.findOne(id),
        accepted: false,
        missingFields: status.missingFields,
      };
    }

    if (typeof answerInput !== 'string') {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID');
    }

    const answer = answerInput.normalize('NFC').trim();
    if (!this.isCompleteName(answer)) {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID');
    }

    const update: { firstName?: string; lastName?: string } = {};
    update[currentField] = answer;

    await this.prisma.client.orm.public.User
      .where({ id })
      .update(update);

    const user = await this.findOne(id);
    const updatedStatus = await this.getIdentityStatus(id);

    return {
      user,
      accepted: true,
      missingFields: updatedStatus.missingFields,
    };
  }

  async updateProfile(
    id: string,
    input: unknown,
  ): Promise<UserProfile> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('USER_PROFILE_INVALID_REQUEST');
    }

    const record = input as Record<string, unknown>;
    const allowed = ['firstName', 'lastName'];
    if (
      Object.keys(record).length === 0 ||
      Object.keys(record).some((key) => !allowed.includes(key))
    ) {
      throw new BadRequestException('USER_PROFILE_INVALID_FIELDS');
    }

    const update: { firstName?: string; lastName?: string } = {};

    for (const field of allowed) {
      if (!(field in record)) continue;
      const value = record[field];
      if (typeof value !== 'string') {
        throw new BadRequestException(`USER_PROFILE_INVALID_${field.toUpperCase()}`);
      }

      const normalized = value.normalize('NFC').trim();
      if (!this.isCompleteName(normalized)) {
        throw new BadRequestException(`USER_PROFILE_INVALID_${field.toUpperCase()}`);
      }

      update[field as 'firstName' | 'lastName'] = normalized;
    }

    await this.prisma.client.orm.public.User
      .where({ id })
      .update(update);

    return this.findOne(id);
  }
}
