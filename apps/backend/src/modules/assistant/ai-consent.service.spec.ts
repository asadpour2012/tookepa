import { describe, expect, it, vi } from 'vitest';
import { AiConsentService } from './ai-consent.service.js';

describe('AiConsentService', () => {
  it('does not access the consent table while audit persistence is disabled', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'false');
    const create = vi.fn();
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create } } } },
    } as never);

    await expect(service.recordTurnGrant('user-1', 'fa')).resolves.toBe(false);
    expect(create).not.toHaveBeenCalled();
  });

  it('returns a fail-closed status without querying the audit table when disabled', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'false');
    const where = vi.fn();
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create: vi.fn(), where } } } },
    } as never);

    await expect(service.getStatus('user-1')).resolves.toEqual({
      auditEnabled: false,
      perTurnConsentRequired: true,
      lastEvent: null,
    });
    expect(where).not.toHaveBeenCalled();
  });

  it('returns only the latest owner-scoped audit decision without making it persistent consent', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'true');
    const first = vi.fn().mockResolvedValue({
      decision: 'REVOKED',
      locale: 'en',
      policyVersion: 'assistant-external-ai-v1',
      source: 'USER_SETTINGS',
      createdAt: new Date('2026-12-28T00:00:00.000Z'),
    });
    const orderBy = vi.fn().mockReturnValue({ first });
    const where = vi.fn().mockReturnValue({ orderBy });
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create: vi.fn(), where } } } },
    } as never);

    await expect(service.getStatus('user-1')).resolves.toEqual({
      auditEnabled: true,
      perTurnConsentRequired: true,
      lastEvent: {
        decision: 'REVOKED',
        locale: 'en',
        policyVersion: 'assistant-external-ai-v1',
        source: 'USER_SETTINGS',
        createdAt: '2026-12-28T00:00:00.000Z',
      },
    });
    expect(where).toHaveBeenCalledWith({
      userId: 'user-1',
      scope: 'assistant.external',
      task: 'assistant.respond',
    });
    expect(orderBy).toHaveBeenCalledOnce();
  });

  it('records an explicit per-turn grant without message content', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'true');
    const create = vi.fn().mockResolvedValue({});
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create } } } },
    } as never);

    await expect(service.recordTurnGrant('user-1', 'fa')).resolves.toBe(true);
    expect(create).toHaveBeenCalledWith({
      userId: 'user-1',
      scope: 'assistant.external',
      task: 'assistant.respond',
      providerId: null,
      locale: 'fa',
      dataClass: 'PUBLIC_NON_SENSITIVE_TEXT',
      policyVersion: 'assistant-external-ai-v1',
      decision: 'GRANTED',
      source: 'EXPLICIT_PER_TURN_UI',
    });
  });

  it('records revocation as a new immutable consent event', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'true');
    const create = vi.fn().mockResolvedValue({});
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create } } } },
    } as never);

    await expect(service.recordRevocation('user-1', 'en')).resolves.toBe(true);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      decision: 'REVOKED',
      source: 'USER_SETTINGS',
      policyVersion: 'assistant-external-ai-v1',
    }));
  });

  it('fails closed when revocation is requested before audit persistence is enabled', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'false');
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create: vi.fn() } } } },
    } as never);

    await expect(service.recordRevocation('user-1', 'fa'))
      .rejects.toThrow('AI_CONSENT_AUDIT_NOT_ENABLED');
  });

  it('propagates persistence failures instead of claiming consent was audited', async () => {
    vi.stubEnv('AI_CONSENT_AUDIT_ENABLED', 'true');
    const create = vi.fn().mockRejectedValue(new Error('DATABASE_UNAVAILABLE'));
    const service = new AiConsentService({
      client: { orm: { public: { AiConsentEvent: { create } } } },
    } as never);

    await expect(service.recordTurnGrant('user-1', 'fa'))
      .rejects.toThrow('DATABASE_UNAVAILABLE');
  });
});
