import type { AiProviderId } from './ai-gateway.contracts.js';

interface ProviderWindow {
  windowStartedAt: number;
  requests: number;
  inFlight: number;
}

export class AiProviderRateLimiter {
  private readonly windows = new Map<AiProviderId, ProviderWindow>();

  constructor(
    private readonly maxConcurrentRequests: number,
    private readonly maxRequestsPerMinute: number,
  ) {}

  acquire(provider: AiProviderId, now = Date.now()): (() => void) | null {
    let state = this.windows.get(provider);
    if (!state || now - state.windowStartedAt >= 60_000 || now < state.windowStartedAt) {
      state = { windowStartedAt: now, requests: 0, inFlight: 0 };
      this.windows.set(provider, state);
    }

    if (
      state.inFlight >= this.maxConcurrentRequests ||
      state.requests >= this.maxRequestsPerMinute
    ) {
      return null;
    }

    state.requests += 1;
    state.inFlight += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      state!.inFlight = Math.max(0, state!.inFlight - 1);
    };
  }

  snapshot(provider: AiProviderId): { requests: number; inFlight: number } {
    const state = this.windows.get(provider);
    return state
      ? { requests: state.requests, inFlight: state.inFlight }
      : { requests: 0, inFlight: 0 };
  }
}
