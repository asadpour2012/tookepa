import { describe, expect, it, vi } from 'vitest';
import { DiscoveryOrchestrator } from './discovery-orchestrator.js';
import { DiscoveryStateMachine } from './discovery-state-machine.js';
import type {
  CreateDiscoverySessionInput,
  DiscoverySessionState,
} from './discovery.types.js';

describe('DiscoveryOrchestrator', () => {
  const createState = (
    stage: string,
    status = 'ACTIVE',
    summaryReview = 'PENDING',
  ): DiscoverySessionState =>
    ({
      stage,
      status,
      summaryReview,
    }) as DiscoverySessionState;

  function createOrchestrator(state: DiscoverySessionState) {
    const stateMachine = {
      createInitialState: vi.fn().mockReturnValue(state),
      advance: vi.fn().mockReturnValue(state),
      setSummaryReview: vi.fn().mockReturnValue(state),
      cancel: vi.fn().mockReturnValue(state),
    } as unknown as DiscoveryStateMachine;

    return {
      orchestrator: new DiscoveryOrchestrator(stateMachine),
      stateMachine,
    };
  }

  it('starts a session through the StateMachine', () => {
    const state = createState('S0');
    const { orchestrator, stateMachine } = createOrchestrator(state);
    const input = {} as CreateDiscoverySessionInput;

    const result = orchestrator.execute({
      type: 'START',
      input,
    });

    expect(stateMachine.createInitialState).toHaveBeenCalledWith(input);
    expect(result).toEqual({
      state,
      outcome: 'SESSION_STARTED',
      nextAction: 'INTRODUCE',
    });
  });

  it('delegates advancement and resolves the next action', () => {
    const state = createState('S2');
    const { orchestrator, stateMachine } = createOrchestrator(state);
    const input = { subjectId: 'subject-1' };

    const result = orchestrator.execute({
      type: 'ADVANCE',
      state: createState('S1'),
      input,
    });

    expect(stateMachine.advance).toHaveBeenCalledWith(
      expect.objectContaining({ stage: 'S1' }),
      input,
    );
    expect(result.nextAction).toBe(
      'IDENTIFY_SUBJECT_AND_RESPONDENT',
    );
    expect(result.outcome).toBe('STATE_ADVANCED');
  });

  it('delegates summary review without bypassing the StateMachine', () => {
    const state = createState('S7', 'ACTIVE', 'REJECTED');
    const { orchestrator, stateMachine } = createOrchestrator(state);
    const previousState = createState('S7');

    const result = orchestrator.execute({
      type: 'REVIEW_SUMMARY',
      state: previousState,
      review: 'REJECTED',
    });

    expect(stateMachine.setSummaryReview).toHaveBeenCalledWith(
      previousState,
      'REJECTED',
    );
    expect(result.nextAction).toBe('REVISE_SUMMARY');
  });

  it('does not treat cancellation as a question skip', () => {
    const state = createState('S4', 'CANCELLED');
    const { orchestrator, stateMachine } = createOrchestrator(state);
    const previousState = createState('S4');

    const result = orchestrator.execute({
      type: 'CANCEL',
      state: previousState,
    });

    expect(stateMachine.cancel).toHaveBeenCalledWith(previousState);
    expect(result.outcome).toBe('SESSION_CANCELLED');
    expect(result.nextAction).toBe('NONE');
  });

  it('routes S8 to the initial output action', () => {
    const state = createState('S8', 'COMPLETED');
    const { orchestrator } = createOrchestrator(state);

    const result = orchestrator.execute({
      type: 'ADVANCE',
      state: createState('S7'),
    });

    expect(result.nextAction).toBe('PRESENT_INITIAL_OUTPUT');
  });

  it('requests summary review while the summary is pending', () => {
    const state = createState('S7', 'ACTIVE', 'PENDING');
    const { orchestrator } = createOrchestrator(state);

    const result = orchestrator.execute({
      type: 'ADVANCE',
      state: createState('S6'),
    });

    expect(result.nextAction).toBe('REQUEST_SUMMARY_REVIEW');
  });
});