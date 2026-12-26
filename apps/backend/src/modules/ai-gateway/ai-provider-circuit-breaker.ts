import { Injectable } from '@nestjs/common';
import type { AiProviderId } from './ai-gateway.contracts.js';

type CircuitState = 'closed' | 'open' | 'half-open';
interface CircuitRecord {
  state: CircuitState;
  failures: number;
  openedAt: number | null;
  probeInFlight: boolean;
}

@Injectable()
export class AiProviderCircuitBreaker {
  private readonly records = new Map<AiProviderId, CircuitRecord>();

  constructor(
    private readonly threshold: number,
    private readonly resetMs: number,
  ) {}

  canRequest(provider: AiProviderId, now = Date.now()): boolean {
    const record = this.get(provider);
    if (record.state === 'closed') return true;
    if (record.state === 'open') {
      if (record.openedAt === null || now - record.openedAt < this.resetMs) return false;
      record.state = 'half-open';
    }
    if (record.probeInFlight) return false;
    record.probeInFlight = true;
    return true;
  }

  // Releases a half-open probe reservation when no network request was started.
  cancelProbe(provider: AiProviderId): void {
    const record = this.get(provider);
    if (record.state === 'half-open') record.probeInFlight = false;
  }

  recordSuccess(provider: AiProviderId): void {
    const record = this.get(provider);
    record.state = 'closed';
    record.failures = 0;
    record.openedAt = null;
    record.probeInFlight = false;
  }

  recordFailure(provider: AiProviderId, now = Date.now()): void {
    const record = this.get(provider);
    record.failures += 1;
    record.probeInFlight = false;
    if (record.state === 'half-open' || record.failures >= this.threshold) {
      record.state = 'open';
      record.openedAt = now;
    }
  }

  snapshot(provider: AiProviderId): { state: CircuitState; failures: number } {
    const record = this.get(provider);
    return { state: record.state, failures: record.failures };
  }

  private get(provider: AiProviderId): CircuitRecord {
    let record = this.records.get(provider);
    if (!record) {
      record = { state: 'closed', failures: 0, openedAt: null, probeInFlight: false };
      this.records.set(provider, record);
    }
    return record;
  }
}
