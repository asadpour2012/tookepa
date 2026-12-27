import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DiscoveryModule } from './discovery.module.js';
import { JwtStrategy } from '../auth/jwt.strategy.js';
import { UsersService } from '../users/users.service.js';
import { DiscoveryConversationEngine } from './domain/discovery-conversation.engine.js';

const TEST_SECRET = 'p683-integration-test-secret-32-characters-minimum';
const ORIGINAL_SECRET = process.env.JWT_SECRET;

describe('Discovery HTTP integration', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  let accountOneToken: string;
  let accountTwoToken: string;
  let incompleteToken: string;
  let executeDiscovery: ReturnType<typeof vi.spyOn>;

  beforeAll(async () => {
    process.env.JWT_SECRET = TEST_SECRET;

    const moduleRef = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.register({ secret: TEST_SECRET }),
        DiscoveryModule,
      ],
      providers: [JwtStrategy],
    })
      .overrideProvider(UsersService)
      .useValue({
        getIdentityStatus: vi.fn(async (id: string) => {
          if (id === 'p683-incomplete') {
            return {
              complete: false,
              missingFields: ['lastName'],
              firstName: 'Incomplete',
              lastName: null,
            };
          }
          return {
            complete: true,
            missingFields: [],
            firstName: id === 'p683-account-1' ? 'Account One' : 'Account Two',
            lastName: 'Tester',
          };
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    jwt = moduleRef.get(JwtService);
    accountOneToken = jwt.sign({
      sub: 'p683-account-1',
      phone: '09120000001',
      role: 'USER',
    });
    accountTwoToken = jwt.sign({
      sub: 'p683-account-2',
      phone: '09120000002',
      role: 'USER',
    });
    incompleteToken = jwt.sign({
      sub: 'p683-incomplete',
      phone: '09120000003',
      role: 'USER',
    });
    executeDiscovery = vi.spyOn(
      moduleRef.get(DiscoveryConversationEngine),
      'execute',
    );
  });

  afterAll(async () => {
    await app?.close();

    if (ORIGINAL_SECRET === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = ORIGINAL_SECRET;
    }
  });

  it('rejects requests without a JWT', async () => {
    await request(app.getHttpServer())
      .post('/discovery/sessions')
      .send({ commandId: 'p683-unauthenticated' })
      .expect(401);
  });

  it('blocks an incomplete profile before Discovery session creation', async () => {
    const response = await request(app.getHttpServer())
      .post('/discovery/sessions')
      .set('Authorization', `Bearer ${incompleteToken}`)
      .send({ commandId: 'p683-incomplete-profile', locale: 'fa' })
      .expect(428);

    expect(response.body.code).toBe('IDENTITY_PROFILE_INCOMPLETE');
    expect(response.body.missingFields).toEqual(['lastName']);
    expect(executeDiscovery).not.toHaveBeenCalled();
  });

  it('runs the authenticated conversation through the first discovery questions', async () => {
    const started = await request(app.getHttpServer())
      .post('/discovery/sessions')
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        commandId: 'p683-start-1',
        locale: 'fa',
      })
      .expect(201);

    const sessionId = started.body.sessionId as string;

    expect(sessionId).toBeTruthy();
    expect(started.body.state.respondentId).toBe('p683-account-1');
    expect(started.body.nextAction).toBe('INTRODUCE');
    expect(started.body.assistantMessage).toBeTruthy();
    expect(started.body.aiEngine).toBe('tookepa');

    const continued = await request(app.getHttpServer())
      .post(`/discovery/sessions/${sessionId}/events`)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        commandId: 'p683-continue-1',
        locale: 'fa',
        event: { type: 'CONTINUE' },
      })
      .expect(200);

    expect(continued.body.state.stage).toBe('S1');
    expect(continued.body.nextAction).toBe('ASK_INTENT');

    const intent = await request(app.getHttpServer())
      .post(`/discovery/sessions/${sessionId}/events`)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        commandId: 'p683-answer-intent',
        locale: 'fa',
        event: {
          type: 'ANSWER',
          value: 'می‌خواهم علایق و توانمندی‌هایم را بهتر بشناسم.',
        },
      })
      .expect(200);

    expect(intent.body.state.stage).toBe('S2');
    expect(intent.body.nextAction).toBe(
      'IDENTIFY_SUBJECT_AND_RESPONDENT',
    );

    const subject = await request(app.getHttpServer())
      .post(`/discovery/sessions/${sessionId}/events`)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        commandId: 'p683-set-subject',
        locale: 'fa',
        event: {
          type: 'SET_SUBJECT',
          subjectId: 'p683-account-1',
        },
      })
      .expect(200);

    expect(subject.body.state.stage).toBe('S3');
    expect(subject.body.nextAction).toBe('ASK_CURRENT_SITUATION');

    const context = await request(app.getHttpServer())
      .post(`/discovery/sessions/${sessionId}/events`)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        commandId: 'p683-answer-context',
        locale: 'fa',
        event: {
          type: 'ANSWER',
          value: 'در حال تحصیل هستم و به موضوعات علمی علاقه دارم.',
        },
      })
      .expect(200);

    expect(context.body.state.stage).toBe('S4');
    expect(context.body.nextAction).toBe('ASK_INTERESTS');
    expect(context.body.answers).toHaveLength(2);
    expect(context.body.assistantMessage).toBeTruthy();
  });

  it('prevents another authenticated account from reading a session', async () => {
    const started = await request(app.getHttpServer())
      .post('/discovery/sessions')
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({ commandId: 'p683-private-session', locale: 'en' })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/discovery/sessions/${started.body.sessionId}`)
      .set('Authorization', `Bearer ${accountTwoToken}`)
      .expect(403);
  });

  it('replays an identical command and rejects command ID reuse with different content', async () => {
    const started = await request(app.getHttpServer())
      .post('/discovery/sessions')
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({ commandId: 'p683-idempotency-start', locale: 'en' })
      .expect(201);

    const path = `/discovery/sessions/${started.body.sessionId}/events`;
    const command = {
      commandId: 'p683-idempotent-event',
      locale: 'en',
      event: { type: 'CONTINUE' },
    };

    const first = await request(app.getHttpServer())
      .post(path)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send(command)
      .expect(200);

    const replay = await request(app.getHttpServer())
      .post(path)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send(command)
      .expect(200);

    expect(replay.body.state.stage).toBe(first.body.state.stage);
    expect(replay.body.nextAction).toBe(first.body.nextAction);

    await request(app.getHttpServer())
      .post(path)
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        ...command,
        event: { type: 'CANCEL' },
      })
      .expect(409);
  });

  it('rejects client-supplied actor identity', async () => {
    await request(app.getHttpServer())
      .post('/discovery/sessions')
      .set('Authorization', `Bearer ${accountOneToken}`)
      .send({
        commandId: 'p683-forged-actor',
        actorId: 'p683-account-2',
      })
      .expect(400);
  });
});