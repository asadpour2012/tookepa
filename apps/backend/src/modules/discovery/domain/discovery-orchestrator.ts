import { Injectable } from '@nestjs/common';
import { DiscoveryStateMachine } from './discovery-state-machine.js';
import type {
  AdvanceDiscoveryInput,
  CreateDiscoverySessionInput,
  DiscoverySessionState,
  DiscoverySummaryReviewStatus,
} from './discovery.types.js';

export type DiscoveryNextAction =
  | 'INTRODUCE'
  | 'ASK_INTENT'
  | 'IDENTIFY_SUBJECT_AND_RESPONDENT'
  | 'ASK_CURRENT_SITUATION'
  | 'ASK_INTERESTS'
  | 'ASK_STRENGTHS'
  | 'ASK_GOAL_OR_PRIORITY'
  | 'REQUEST_SUMMARY_REVIEW'
  | 'REVISE_SUMMARY'
  | 'PRESENT_INITIAL_OUTPUT'
  | 'NONE';

export type DiscoveryOrchestratorCommand =
  | {
      type: 'START';
      input: CreateDiscoverySessionInput;
    }
  | {
      type: 'ADVANCE';
      state: DiscoverySessionState;
      input?: AdvanceDiscoveryInput;
    }
  | {
      type: 'REVIEW_SUMMARY';
      state: DiscoverySessionState;
      review: DiscoverySummaryReviewStatus;
    }
  | {
      type: 'CANCEL';
      state: DiscoverySessionState;
    };

export type DiscoveryOrchestrationOutcome =
  | 'SESSION_STARTED'
  | 'STATE_ADVANCED'
  | 'SUMMARY_REVIEWED'
  | 'SESSION_CANCELLED';

export interface DiscoveryOrchestrationResult {
  state: DiscoverySessionState;
  outcome: DiscoveryOrchestrationOutcome;
  nextAction: DiscoveryNextAction;
}

/**
 * Coordinates deterministic Discovery lifecycle operations.
 *
 * Behavioral boundaries:
 * - The StateMachine is the sole authority for state transitions.
 * - The Orchestrator never lets an AI/provider choose or mutate a stage.
 * - Summary confirmation is delegated to the StateMachine.
 * - Cancellation is distinct from skipping or answering a question.
 * - No persistence, HTTP API, consent policy, or model provider is implied here.
 *
 * The caller must supply state loaded from a trusted server-side source.
 * Client-submitted state must never be trusted as the source of truth.
 */
@Injectable()
export class DiscoveryOrchestrator {
  constructor(
    private readonly stateMachine: DiscoveryStateMachine,
  ) {}

  execute(
    command: DiscoveryOrchestratorCommand,
  ): DiscoveryOrchestrationResult {
    switch (command.type) {
      case 'START':
        return this.createResult(
          this.stateMachine.createInitialState(command.input),
          'SESSION_STARTED',
        );

      case 'ADVANCE':
        return this.createResult(
          this.stateMachine.advance(command.state, command.input),
          'STATE_ADVANCED',
        );

      case 'REVIEW_SUMMARY':
        return this.createResult(
          this.stateMachine.setSummaryReview(
            command.state,
            command.review,
          ),
          'SUMMARY_REVIEWED',
        );

      case 'CANCEL':
        return this.createResult(
          this.stateMachine.cancel(command.state),
          'SESSION_CANCELLED',
        );
    }
  }

  private createResult(
    state: DiscoverySessionState,
    outcome: DiscoveryOrchestrationOutcome,
  ): DiscoveryOrchestrationResult {
    return {
      state,
      outcome,
      nextAction: this.resolveNextAction(state),
    };
  }

  private resolveNextAction(
    state: DiscoverySessionState,
  ): DiscoveryNextAction {
    if (state.status === 'CANCELLED') {
      return 'NONE';
    }

    if (state.status === 'COMPLETED') {
      return 'PRESENT_INITIAL_OUTPUT';
    }

    switch (String(state.stage)) {
      case 'S0':
        return 'INTRODUCE';
      case 'S1':
        return 'ASK_INTENT';
      case 'S2':
        return 'IDENTIFY_SUBJECT_AND_RESPONDENT';
      case 'S3':
        return 'ASK_CURRENT_SITUATION';
      case 'S4':
        return 'ASK_INTERESTS';
      case 'S5':
        return 'ASK_STRENGTHS';
      case 'S6':
        return 'ASK_GOAL_OR_PRIORITY';
      case 'S7':
        return state.summaryReview === 'REJECTED'
          ? 'REVISE_SUMMARY'
          : 'REQUEST_SUMMARY_REVIEW';
      case 'S8':
        return 'PRESENT_INITIAL_OUTPUT';
      default:
        return 'NONE';
    }
  }
}