import { Injectable } from '@nestjs/common';
import type {
  DiscoveryNextAction,
} from './discovery-orchestrator.js';
import type {
  DiscoverySessionAggregate,
  DiscoverySessionState,
} from './discovery.types.js';

const QUESTION_BY_STAGE: Record<string, string | null> = {
  S0: null,
  S1: 'Q-INTENT-01',
  // Legacy subject-selection sessions are treated as the current context question.
  S2: 'Q-CONTEXT-01',
  S3: 'Q-CONTEXT-01',
  S4: 'Q-INTEREST-01',
  S5: 'Q-STRENGTH-01',
  S6: 'Q-GOAL-01',
  S7: 'Q-REFLECTION-01',
  S8: null,
};

@Injectable()
export class DiscoveryDialogueManager {
  currentQuestionId(state: DiscoverySessionState): string | null {
    return QUESTION_BY_STAGE[state.stage] ?? null;
  }

  nextAction(
    aggregate: DiscoverySessionAggregate,
  ): DiscoveryNextAction {
    const { state } = aggregate;

    if (state.status === 'CANCELLED') return 'NONE';
    if (state.status === 'PAUSED') return 'RESUME';
    if (state.status === 'COMPLETED' || state.stage === 'S8') {
      return 'PRESENT_INITIAL_OUTPUT';
    }

    switch (state.stage) {
      case 'S0':
        return 'INTRODUCE';
      case 'S1':
        return 'ASK_INTENT';
      case 'S2':
        return 'ASK_CURRENT_SITUATION';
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
    }
    return 'NONE';
  }
}