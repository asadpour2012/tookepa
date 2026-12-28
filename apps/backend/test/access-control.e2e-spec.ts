import { ConflictException, INestApplication, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../src/modules/auth/guards/admin.guard.js';
import { JwtStrategy } from '../src/modules/auth/jwt.strategy.js';
import { AdminController } from '../src/modules/admin/admin.controller.js';
import { AdminService } from '../src/modules/admin/admin.service.js';
import { DashboardController } from '../src/modules/dashboard/dashboard.controller.js';
import { DashboardService } from '../src/modules/dashboard/dashboard.service.js';
import { ReportController } from '../src/modules/report/report.controller.js';
import { ReportService } from '../src/modules/report/report.service.js';
import { ParentGuard } from '../src/modules/auth/guards/parent.guard.js';
import { ChildProfileController } from '../src/modules/child-profile/child-profile.controller.js';
import { ChildProfileService } from '../src/modules/child-profile/child-profile.service.js';
import { MatchingController } from '../src/modules/matching/matching.controller.js';
import { MatchingService } from '../src/modules/matching/matching.service.js';

const TEST_SECRET = 'test-only-secret-with-at-least-32-characters';
const dashboardService = {
  getProgress: vi.fn(async (userId: string) => ({ userId, progress: 0, steps: [] })),
};
const reportService = {
  findOne: vi.fn(async (id: string, userId: string) => {
    if (id === 'missing-report') throw new NotFoundException();
    return { id, userId };
  }),
  generate: vi.fn(async () => {
    throw new ConflictException('Assessment must be completed before report generation');
  }),
};
const adminService = { getStats: vi.fn(async () => ({ users: 0, assessments: 0, reports: 0 })) };
const matchingService = {
  findJobs: vi.fn(async (assessmentId: string, userId: string) => ({ assessmentId, userId, jobs: [] })),
};
const childProfileService = {
  create: vi.fn(async (data: { parentId: string; name: string; birthYear: number; band: string; consentAccepted: boolean; locale: string }) => ({
    id: 'child-test', ...data,
  })),
  findAll: vi.fn(async (parentId: string) => [{ id: 'child-test', parentId, name: 'Child' }]),
  findOne: vi.fn(async (id: string, parentId: string) => ({ id, parentId, name: 'Child' })),
};

describe('Authenticated API boundaries (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;

  beforeAll(async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: TEST_SECRET, signOptions: { expiresIn: '5m' } }),
      ],
      controllers: [DashboardController, ReportController, AdminController, ChildProfileController, MatchingController],
      providers: [
        JwtStrategy,
        AdminGuard,
        ParentGuard,
        { provide: ChildProfileService, useValue: childProfileService },
        { provide: MatchingService, useValue: matchingService },
        { provide: DashboardService, useValue: dashboardService },
        { provide: ReportService, useValue: reportService },
        { provide: AdminService, useValue: adminService },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    jwt = moduleFixture.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function token(role = 'STUDENT', userId = 'user-1') {
    return jwt.sign({ sub: userId, phone: '491700000000', role });
  }

  it('rejects a request without a bearer token', async () => {
    await request(app.getHttpServer()).get('/dashboard/me').expect(401);
  });

  it('rejects an invalid bearer token', async () => {
    await request(app.getHttpServer())
      .get('/reports/report-1')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });

  it('uses the JWT subject for dashboard data', async () => {
    const bearer = await token('STUDENT', 'actor-7');
    await request(app.getHttpServer())
      .get('/dashboard/me')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(200)
      .expect(({ body }) => expect(body.userId).toBe('actor-7'));

    expect(dashboardService.getProgress).toHaveBeenCalledWith('actor-7');
  });

  it('passes the authenticated owner to report retrieval', async () => {
    const bearer = await token('STUDENT', 'actor-8');
    await request(app.getHttpServer())
      .get('/reports/report-8')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(200)
      .expect(({ body }) => expect(body.userId).toBe('actor-8'));

    expect(reportService.findOne).toHaveBeenCalledWith('report-8', 'actor-8');
  });

  it('preserves a not-found response for a report that is not visible to the actor', async () => {
    const bearer = await token('STUDENT', 'actor-9');
    await request(app.getHttpServer())
      .get('/reports/missing-report')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(404);
  });

  it('preserves a conflict response when report generation is not yet allowed', async () => {
    const bearer = await token('STUDENT', 'actor-10');
    await request(app.getHttpServer())
      .post('/reports/generate')
      .set('Authorization', `Bearer ${bearer}`)
      .send({ assessmentId: 'in-progress-assessment' })
      .expect(409);
  });

  it('rejects job matching without a bearer token', async () => {
    await request(app.getHttpServer())
      .post('/matching/find-jobs')
      .send({ assessmentId: 'assessment-1' })
      .expect(401);
  });

  it('binds job matching to the authenticated user from the JWT', async () => {
    const bearer = await token('STUDENT', 'matching-user');
    await request(app.getHttpServer())
      .post('/matching/find-jobs')
      .set('Authorization', `Bearer ${bearer}`)
      .send({ assessmentId: 'assessment-1' })
      .expect(201)
      .expect(({ body }) => expect(body.userId).toBe('matching-user'));

    expect(matchingService.findJobs).toHaveBeenCalledWith('assessment-1', 'matching-user');
  });

  it('denies admin endpoints to non-admin users', async () => {
    const bearer = await token('STUDENT', 'student-1');
    await request(app.getHttpServer())
      .get('/admin/stats')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(403);
  });

  it('allows admin endpoints to ADMIN users', async () => {
    const bearer = await token('ADMIN', 'admin-1');
    await request(app.getHttpServer())
      .get('/admin/stats')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(200);
  });

  it('denies child-profile creation to non-parent roles', async () => {
    const bearer = await token('STUDENT', 'student-2');
    await request(app.getHttpServer())
      .post('/child-profiles')
      .set('Authorization', `Bearer ${bearer}`)
      .send({ name: 'Child', birthYear: 2015, band: 'BAND_7_10' })
      .expect(403);
  });

  it('lists only the authenticated parent’s child profiles', async () => {
    const bearer = await token('PARENT', 'parent-list');
    await request(app.getHttpServer())
      .get('/child-profiles')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(200)
      .expect(({ body }) => expect(body[0].parentId).toBe('parent-list'));

    expect(childProfileService.findAll).toHaveBeenCalledWith('parent-list');
  });

  it('loads a child profile within the authenticated parent scope', async () => {
    const bearer = await token('PARENT', 'parent-detail');
    await request(app.getHttpServer())
      .get('/child-profiles/child-test')
      .set('Authorization', `Bearer ${bearer}`)
      .expect(200)
      .expect(({ body }) => expect(body.parentId).toBe('parent-detail'));

    expect(childProfileService.findOne).toHaveBeenCalledWith('child-test', 'parent-detail');
  });

  it('binds a child profile to the authenticated parent', async () => {
    const bearer = await token('PARENT', 'parent-3');
    await request(app.getHttpServer())
      .post('/child-profiles')
      .set('Authorization', `Bearer ${bearer}`)
       .send({ name: 'Child', birthYear: 2015, band: 'BAND_7_10', consentAccepted: true, locale: 'fa' })
      .expect(201)
      .expect(({ body }) => expect(body.parentId).toBe('parent-3'));

    expect(childProfileService.create).toHaveBeenCalledWith({
      name: 'Child',
      birthYear: 2015,
      band: 'BAND_7_10',
      consentAccepted: true,
      locale: 'fa',
      parentId: 'parent-3',
    });
  });
});
