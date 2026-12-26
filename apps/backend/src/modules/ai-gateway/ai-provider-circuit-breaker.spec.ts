import { describe, expect, it } from 'vitest';
import { AiProviderCircuitBreaker } from './ai-provider-circuit-breaker.js';

describe('AiProviderCircuitBreaker', () => {
  it('opens after the configured transient failure threshold and permits one half-open probe', () => {
    const circuit = new AiProviderCircuitBreaker(2, 100);
    circuit.recordFailure('avalai', 1000);
    circuit.recordFailure('avalai', 1010);
    expect(circuit.snapshot('avalai').state).toBe('open');
    expect(circuit.canRequest('avalai', 1050)).toBe(false);
    expect(circuit.canRequest('avalai', 1111)).toBe(true);
    expect(circuit.canRequest('avalai', 1112)).toBe(false);
    circuit.recordSuccess('avalai');
    expect(circuit.snapshot('avalai')).toEqual({ state: 'closed', failures: 0 });
  });

  it('reopens after a failed half-open probe', () => {
    const circuit = new AiProviderCircuitBreaker(1, 50);
    circuit.recordFailure('gapgpt', 100);
    expect(circuit.canRequest('gapgpt', 151)).toBe(true);
    circuit.recordFailure('gapgpt', 152);
    expect(circuit.snapshot('gapgpt').state).toBe('open');
  });

  it('releases a half-open probe reservation when no upstream call was made', () => {
    const circuit = new AiProviderCircuitBreaker(1, 50);
    circuit.recordFailure('avalai', 100);
    expect(circuit.canRequest('avalai', 151)).toBe(true);
    circuit.cancelProbe('avalai');
    expect(circuit.canRequest('avalai', 152)).toBe(true);
  });
});
