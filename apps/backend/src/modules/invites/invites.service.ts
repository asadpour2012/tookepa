import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateInviteDto } from './dto/create-invite.dto.js';

// P137a: Prisma 8 — `db.orm.public.Invite` (L237)
@Injectable()
export class InvitesService {
  private readonly logger = new Logger(InvitesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateInviteDto) {
    // P137a: Prisma 8 — `.create({...})` بدون `data` (L236)
    const invite = await this.prisma.orm.public.Invite.create({
      role: dto.role,
      name: dto.name,
      phone: dto.phone,
      note: dto.note ?? null,
    });
    this.logger.log(`Invite created: ${invite.id} (${dto.role})`);
    return { id: invite.id, status: invite.status };
  }

  async list() {
    // P137a: Prisma 8 — `.orderBy()` callback (L245)
    return this.prisma.orm.public.Invite
      .orderBy((i) => i.createdAt.desc())
      .all();
  }
}