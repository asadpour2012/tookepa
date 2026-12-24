import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ChildProfileModule } from './modules/child-profile/child-profile.module.js';
import { AssessmentModule } from './modules/assessment/assessment.module.js';
import { ScoringModule } from './modules/scoring/scoring.module.js';
import { MatchingModule } from './modules/matching/matching.module.js';
import { ReportModule } from './modules/report/report.module.js';
import { JobBankModule } from './modules/job-bank/job-bank.module.js';
import { GapPlanModule } from './modules/gap-plan/gap-plan.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { InvitesModule } from './modules/invites/invites.module.js';
import { DiscoveryModule } from './modules/discovery/discovery.module.js';
import { AssistantModule } from './modules/assistant/assistant.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ChildProfileModule,
    AssessmentModule,
    ScoringModule,
    MatchingModule,
    ReportModule,
    JobBankModule,
    GapPlanModule,
    PaymentModule,
    DashboardModule,
    AdminModule,
    InvitesModule,
    DiscoveryModule,
    AssistantModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
