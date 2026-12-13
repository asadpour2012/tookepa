import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { InvitesService } from './invites.service.js';
import { CreateInviteDto } from './dto/create-invite.dto.js';
import { AdminGuard } from '../auth/guards/admin.guard.js';

// P137a: POST /invites — بدون auth (فرم عمومی P134)
// P138: GET /invites — فقط ADMIN (AdminGuard)
@Controller('invites')
export class InvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Post()
  @HttpCode(201)
  create(@Body() dto: CreateInviteDto) {
    return this.invites.create(dto);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @HttpCode(200)
  list() {
    return this.invites.list();
  }
}