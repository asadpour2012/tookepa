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

  private isCompleteName(value: string | null): boolean {
    return typeof value === 'string' &&
      value.trim().length > 0 &&
      value.trim().length <= 80 &&
      !/[\\u0000-\\u001f\\u007f]/u.test(value);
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
    const validName = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(answer);
    const wordCount = answer ? answer.split(/\s+/u).length : 0;
    if (!answer || answer.length > 80 || wordCount > 3 || !validName) {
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
      if (
        !normalized ||
        normalized.length > 80 ||
        /[\u0000-\u001f\u007f]/u.test(normalized)
      ) {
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
