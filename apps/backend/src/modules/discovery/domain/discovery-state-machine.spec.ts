import { describe, expect, it } from 'vitest';
import {
  DiscoveryStateMachine,
  DiscoveryTransitionError,
} from './discovery-state-machine.js';
import type { DiscoverySessionState } from './discovery.types.js';

describe('DiscoveryStateMachine', () => {
  const machine = new DiscoveryStateMachine();

  function createSession() {
    return machine.createInitialState({
      sessionId: 'test-session',
      respondentId: 'user-1',
    });
  }

  function moveToSummaryReview(): DiscoverySessionState {
    let state = createSession();

    state = machine.advance(state); // S0 -> S1
    state = machine.advance(state, { subjectId: 'user-1' }); // S1 -> S3

    state = machine.advance(state); // S3 -> S4
    state = machine.advance(state); // S4 -> S5
    state = machine.advance(state); // S5 -> S6
    state = machine.advance(state); // S6 -> S7

    return state;
  }

  it('creates a new active session at S0', () => {
    const state = createSession();

    expect(state.stage).toBe('S0');
    expect(state.status).toBe('ACTIVE');
    expect(state.summaryReview).toBe('PENDING');
    expect(state.subjectId).toBe('user-1');
  });

  it('moves from S0 to S1', () => {
    const state = machine.advance(createSession());

    expect(state.stage).toBe('S1');
  });

  it('defaults the discovery subject to the authenticated respondent', () => {
    const initial = createSession();
    const state = machine.advance(initial);
    const afterIntent = machine.advance(state);

    expect(initial.subjectId).toBe('user-1');
    expect(afterIntent.stage).toBe('S3');
    expect(afterIntent.subjectId).toBe('user-1');
  });

  it('allows a person to start a discovery session about themselves', () => {
    let state = machine.advance(createSession());
    state = machine.advance(state, { subjectId: 'user-1' });

    expect(state.stage).toBe('S3');
    expect(state.subjectId).toBe('user-1');
    expect(state.thirdPartyAuthorization).toBeNull();
  });

  it('does not allow third-party discovery without authorization', () => {
    let state = machine.advance(createSession());
    state = machine.advance(state, { subjectId: 'child-1' });

    expect(state.stage).toBe('S2');

    expect(() => machine.advance(state)).toThrow(
      DiscoveryTransitionError,
    );
    expect(() => machine.advance(state)).toThrow(
      expect.objectContaining({
        code: 'THIRD_PARTY_AUTHORIZATION_REQUIRED',
      }),
    );
  });

  it('blocks third-party discovery when authority or consent is denied', () => {
    let state = machine.advance(createSession());
    state = machine.advance(state, { subjectId: 'child-1' });

    expect(() =>
      machine.advance(state, {
        thirdPartyAuthorization: {
          relationship: 'parent',
          authorityStatus: 'DENIED',
          consentStatus: 'CONFIRMED',
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: 'THIRD_PARTY_AUTHORIZATION_DENIED',
      }),
    );
  });

  it('requires relationship, authority and consent to be confirmed', () => {
    let state = machine.advance(createSession());
    state = machine.advance(state, { subjectId: 'child-1' });

    expect(() =>
      machine.advance(state, {
        thirdPartyAuthorization: {
          relationship: 'parent',
          authorityStatus: 'CONFIRMED',
          consentStatus: 'UNKNOWN',
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: 'THIRD_PARTY_AUTHORIZATION_REQUIRED',
      }),
    );
  });

  it('allows third-party discovery only after the authorization gate passes', () => {
    let state = machine.advance(createSession());
    state = machine.advance(state, { subjectId: 'child-1' });

    state = machine.advance(state, {
      thirdPartyAuthorization: {
        relationship: 'parent',
        authorityStatus: 'CONFIRMED',
        consentStatus: 'CONFIRMED',
      },
    });

    expect(state.stage).toBe('S3');
    expect(state.subjectId).toBe('child-1');
    expect(state.respondentId).toBe('user-1');
  });

  it('does not enter S8 until the summary is confirmed', () => {
    const state = moveToSummaryReview();

    expect(state.stage).toBe('S7');

    expect(() => machine.advance(state)).toThrow(
      expect.objectContaining({
        code: 'SUMMARY_CONFIRMATION_REQUIRED',
      }),
    );
  });

  it('keeps rejected summaries separate from confirmed summaries', () => {
    let state = moveToSummaryReview();

    state = machine.setSummaryReview(state, 'REJECTED');

    expect(state.summaryReview).toBe('REJECTED');
    expect(() => machine.advance(state)).toThrow(
      expect.objectContaining({
        code: 'SUMMARY_CONFIRMATION_REQUIRED',
      }),
    );

    state = machine.setSummaryReview(state, 'CONFIRMED');
    state = machine.advance(state);

    expect(state.stage).toBe('S8');
  });

  it('completes the session after S8', () => {
    let state = moveToSummaryReview();

    state = machine.setSummaryReview(state, 'CONFIRMED');
    state = machine.advance(state); // S7 -> S8
    state = machine.advance(state); // S8 -> COMPLETED

    expect(state.status).toBe('COMPLETED');
    expect(state.stage).toBe('S8');
  });

  it('cancels an active session without changing its current stage', () => {
    const state = machine.advance(createSession());
    const cancelled = machine.cancel(state);

    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.stage).toBe('S1');
  });

  it('does not allow transitions after cancellation', () => {
    const state = machine.cancel(createSession());

    expect(() => machine.advance(state)).toThrow(
      expect.objectContaining({
        code: 'SESSION_NOT_ACTIVE',
      }),
    );
  });
});