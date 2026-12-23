import { Injectable } from '@nestjs/common';
import { DiscoveryStateMachine } from './discovery-state-machine.js';
import { DiscoverySessionRepository } from './discovery-session.repository.js';
import { DiscoveryDialogueManager } from './discovery-dialogue-manager.js';
import { DiscoveryContextManager } from './discovery-context-manager.js';
import type {
  CreateDiscoverySessionInput,
  DiscoveryAnswerStatus,
  DiscoverySessionAggregate,
  DiscoverySessionState,
  DiscoverySummarySectionId,
  DiscoverySummarySectionStatus,
  DiscoverySummaryReviewAggregate,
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
  | 'RESUME'
  | 'NONE';

export type DiscoverySummarySectionDecision = 'CONFIRMED' | 'REJECTED';

export type DiscoveryOrchestratorEvent =
  | { type: 'CONTINUE' }
  | { type: 'ANSWER'; value: string | string[] }
  | { type: 'SKIP' }
  | { type: 'UNKNOWN' }
  | { type: 'OMITTED' }
  | { type: 'NEEDS_CLARIFICATION'; value?: string | string[] }
  | { type: 'SET_SUBJECT'; subjectId: string }
  | {
      type: 'REVISE_ANSWER';
      questionId: string;
      status: Exclude<DiscoveryAnswerStatus, 'NEEDS_CLARIFICATION'>;
      value?: string | string[];
    }
  | { type: 'SUBMIT_SUMMARY_REVISION'; revisionId: string }
  | {
      type: 'REVIEW_SUMMARY_SECTION';
      revisionId: string;
      sectionId: DiscoverySummarySectionId;
      decision: DiscoverySummarySectionDecision;
    }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'CANCEL' };

export type DiscoveryOrchestratorCommand =
  | {
      type: 'START';
      commandId: string;
      actorId: string;
      input: CreateDiscoverySessionInput;
    }
  | {
      type: 'EVENT';
      commandId: string;
      actorId: string;
      sessionId: string;
      event: DiscoveryOrchestratorEvent;
    };

export type DiscoveryOrchestrationOutcome =
  | 'SESSION_STARTED'
  | 'STATE_ADVANCED'
  | 'ANSWER_RECORDED'
  | 'QUESTION_SKIPPED'
  | 'ANSWER_MARKED_UNKNOWN'
  | 'ANSWER_OMITTED'
  | 'CLARIFICATION_REQUESTED'
  | 'ANSWER_REVISED'
  | 'SUMMARY_REVISION_SUBMITTED'
  | 'SUMMARY_SECTION_REVIEWED'
  | 'SESSION_PAUSED'
  | 'SESSION_RESUMED'
  | 'SESSION_CANCELLED'
  | 'INITIAL_OUTPUT_READY'
  | 'SESSION_COMPLETED';

export interface DiscoveryOrchestrationResult {
  state: DiscoverySessionState;
  answers: DiscoverySessionAggregate['answers'];
  summary: DiscoverySummaryReviewAggregate | null;
  outcome: DiscoveryOrchestrationOutcome;
  nextAction: DiscoveryNextAction;
  currentQuestionId: string | null;
}

const SUMMARY_SECTIONS: DiscoverySummarySectionId[] = [
  'OVERVIEW',
  'INTERESTS',
  'STRENGTHS',
  'GOAL',
  'NEXT_STEP',
];

const QUESTION_STAGE: Record<string, DiscoverySessionState['stage']> = {
  'Q-INTENT-01': 'S1',
  'Q-CONTEXT-01': 'S3',
  'Q-INTEREST-01': 'S4',
  'Q-STRENGTH-01': 'S5',
  'Q-GOAL-01': 'S6',
};

const ANSWER_EVENTS: Record<
  'ANSWER' | 'SKIP' | 'UNKNOWN' | 'OMITTED',
  DiscoveryAnswerStatus
> = {
  ANSWER: 'ANSWERED',
  SKIP: 'SKIPPED',
  UNKNOWN: 'UNKNOWN',
  OMITTED: 'OMITTED',
};

/**
 * Internal application service, not an HTTP/API contract.
 *
 * actorId MUST be supplied by a trusted backend caller from the authenticated
 * principal. It must never be copied from an untrusted request body.
 *
 * The repository is process-local and non-durable. A restart loses sessions
 * and receipts; multi-instance and transactional persistence are not provided.
 */
@Injectable()
export class DiscoveryOrchestrator {
  constructor(
    private readonly stateMachine: DiscoveryStateMachine,
    private readonly repository: DiscoverySessionRepository,
    private readonly dialogue: DiscoveryDialogueManager,
    private readonly context: DiscoveryContextManager,
  ) {}

  execute(
    command: DiscoveryOrchestratorCommand,
  ): DiscoveryOrchestrationResult {
    if (!command.commandId?.trim() || !command.actorId?.trim()) {
      throw new Error('DISCOVERY_COMMAND_IDENTITY_REQUIRED');
    }

    if (command.type === 'START') {
      return this.start(command);
    }

    return this.handleEvent(command);
  }

  private start(
    command: Extract<DiscoveryOrchestratorCommand, { type: 'START' }>,
  ): DiscoveryOrchestrationResult {
    const sessionId = command.input.sessionId;
    const fingerprint = JSON.stringify(command);
    const previous =
      this.repository.getReceipt<DiscoveryOrchestrationResult>(
        sessionId,
        command.commandId,
      );

    if (previous) {
      return this.replay(previous, fingerprint);
    }

    if (command.actorId !== command.input.respondentId) {
      throw new Error('DISCOVERY_RESPONDENT_MISMATCH');
    }

    const state = this.stateMachine.createInitialState(command.input);
    const aggregate: DiscoverySessionAggregate = {
      state,
      answers: [],
      clarificationCount: 0,
      summary: null,
    };

    this.repository.create(aggregate);
    const result = this.result(aggregate, 'SESSION_STARTED');

    this.repository.saveReceipt(sessionId, {
      commandId: command.commandId,
      fingerprint,
      result,
    });

    return result;
  }

  private handleEvent(
    command: Extract<DiscoveryOrchestratorCommand, { type: 'EVENT' }>,
  ): DiscoveryOrchestrationResult {
    const fingerprint = JSON.stringify(command);
    const previous =
      this.repository.getReceipt<DiscoveryOrchestrationResult>(
        command.sessionId,
        command.commandId,
      );

    if (previous) {
      return this.replay(previous, fingerprint);
    }

    const aggregate = this.repository.get(command.sessionId);
    if (!aggregate) {
      throw new Error('DISCOVERY_SESSION_NOT_FOUND');
    }

    if (aggregate.state.respondentId !== command.actorId) {
      throw new Error('DISCOVERY_ACTOR_NOT_AUTHORIZED');
    }

    const updated = this.applyEvent(aggregate, command);
    this.repository.save(updated);

    const result = this.result(updated, this.outcomeFor(command.event));

    this.repository.saveReceipt(command.sessionId, {
      commandId: command.commandId,
      fingerprint,
      result,
    });

    return result;
  }

  private applyEvent(
    aggregate: DiscoverySessionAggregate,
    command: Extract<DiscoveryOrchestratorCommand, { type: 'EVENT' }>,
  ): DiscoverySessionAggregate {
    const { state } = aggregate;
    const event = command.event;

    switch (event.type) {
      case 'CONTINUE': {
        if (!['S0', 'S7', 'S8'].includes(state.stage)) {
          throw new Error('DISCOVERY_CONTINUE_NOT_ALLOWED');
        }

        return {
          ...aggregate,
          state: this.stateMachine.advance(state),
        };
      }

      case 'ANSWER':
      case 'SKIP':
      case 'UNKNOWN':
      case 'OMITTED': {
        this.assertAnswerStage(state);

        if (
          event.type === 'ANSWER' &&
          !this.hasAnswerValue(event.value)
        ) {
          throw new Error('DISCOVERY_ANSWER_VALUE_REQUIRED');
        }

        const recorded = this.context.record(aggregate, {
          commandId: command.commandId,
          actorId: command.actorId,
          status: ANSWER_EVENTS[event.type],
          ...(event.type === 'ANSWER' ? { value: event.value } : {}),
        });

        return {
          ...recorded,
          state: this.stateMachine.advance(state),
        };
      }

      case 'NEEDS_CLARIFICATION': {
        this.assertAnswerStage(state);

        if (aggregate.clarificationCount >= 2) {
          throw new Error('DISCOVERY_CLARIFICATION_LIMIT_REACHED');
        }

        const recorded = this.context.record(aggregate, {
          commandId: command.commandId,
          actorId: command.actorId,
          status: 'NEEDS_CLARIFICATION',
          ...(event.value === undefined ? {} : { value: event.value }),
        });

        return {
          ...recorded,
          clarificationCount: aggregate.clarificationCount + 1,
        };
      }

      case 'SET_SUBJECT': {
        if (state.stage !== 'S2') {
          throw new Error('DISCOVERY_SUBJECT_SELECTION_NOT_ALLOWED');
        }

        if (event.subjectId !== command.actorId) {
          throw new Error('DISCOVERY_THIRD_PARTY_GATE_CLOSED');
        }

        return {
          ...aggregate,
          state: this.stateMachine.advance(state, {
            subjectId: command.actorId,
          }),
        };
      }

      case 'REVISE_ANSWER': {
        const targetStage = QUESTION_STAGE[event.questionId];

        if (
          !targetStage ||
          state.stage === 'S0' ||
          state.stage === 'S1' ||
          state.stage === 'S2' ||
          state.stage === 'S3' && targetStage !== 'S1' ||
          state.stage === 'S4' && !['S1', 'S3'].includes(targetStage) ||
          state.stage === 'S5' &&
            !['S1', 'S3', 'S4'].includes(targetStage) ||
          state.stage === 'S6' &&
            !['S1', 'S3', 'S4', 'S5'].includes(targetStage) ||
          state.stage === 'S7' &&
            !['S1', 'S3', 'S4', 'S5', 'S6'].includes(targetStage) ||
          state.stage === 'S8'
        ) {
          throw new Error('DISCOVERY_INVALID_REVISION_TARGET');
        }

        if (
          !aggregate.answers.some(
            (answer) =>
              answer.questionId === event.questionId &&
              answer.validity === 'CURRENT',
          )
        ) {
          throw new Error('DISCOVERY_REVISION_SOURCE_NOT_FOUND');
        }

        if (
          event.status === 'ANSWERED' &&
          !this.hasAnswerValue(event.value)
        ) {
          throw new Error('DISCOVERY_ANSWER_VALUE_REQUIRED');
        }

        const rewound = this.stateMachine.rewind(state, targetStage);
        const base = {
          ...aggregate,
          state: rewound,
          summary: null,
        };

        const recorded = this.context.record(base, {
          commandId: command.commandId,
          actorId: command.actorId,
          status: event.status,
          ...(event.value === undefined ? {} : { value: event.value }),
        });

        return {
          ...recorded,
          state: this.stateMachine.advance(rewound),
        };
      }

      case 'SUBMIT_SUMMARY_REVISION': {
        if (state.stage !== 'S7') {
          throw new Error('DISCOVERY_SUMMARY_STAGE_REQUIRED');
        }

        if (!event.revisionId?.trim()) {
          throw new Error('DISCOVERY_SUMMARY_REVISION_ID_REQUIRED');
        }

        if (aggregate.summary && !aggregate.summary.requiresRevision) {
          throw new Error('DISCOVERY_SUMMARY_REVISION_NOT_REQUIRED');
        }

        if (aggregate.summary?.revisionId === event.revisionId) {
          throw new Error('DISCOVERY_SUMMARY_REVISION_MUST_CHANGE');
        }

        const sections = Object.fromEntries(
          SUMMARY_SECTIONS.map((section) => [section, 'PENDING']),
        ) as Record<DiscoverySummarySectionId, DiscoverySummarySectionStatus>;

        return {
          ...aggregate,
          state: this.stateMachine.setSummaryReview(state, 'PENDING'),
          summary: {
            revisionId: event.revisionId,
            sections,
            requiresRevision: false,
          },
        };
      }

      case 'REVIEW_SUMMARY_SECTION': {
        if (state.stage !== 'S7' || !aggregate.summary) {
          throw new Error('DISCOVERY_SUMMARY_REVISION_NOT_FOUND');
        }

        if (
          aggregate.summary.revisionId !== event.revisionId ||
          aggregate.summary.requiresRevision
        ) {
          throw new Error('DISCOVERY_SUMMARY_REVISION_NOT_CURRENT');
        }

        if (!SUMMARY_SECTIONS.includes(event.sectionId)) {
          throw new Error('DISCOVERY_SUMMARY_SECTION_INVALID');
        }

        const sections = {
          ...aggregate.summary.sections,
          [event.sectionId]: event.decision,
        };

        const requiresRevision = event.decision === 'REJECTED';
        const allConfirmed = SUMMARY_SECTIONS.every(
          (section) => sections[section] === 'CONFIRMED',
        );

        const reviewStatus = requiresRevision
          ? 'REJECTED'
          : allConfirmed
            ? 'CONFIRMED'
            : 'PENDING';

        return {
          ...aggregate,
          state: this.stateMachine.setSummaryReview(state, reviewStatus),
          summary: {
            ...aggregate.summary,
            sections,
            requiresRevision,
          },
        };
      }

      case 'PAUSE':
        return {
          ...aggregate,
          state: this.stateMachine.pause(state),
        };

      case 'RESUME':
        return {
          ...aggregate,
          state: this.stateMachine.resume(state),
        };

      case 'CANCEL':
        return {
          ...aggregate,
          state: this.stateMachine.cancel(state),
        };
    }
  }

  private assertAnswerStage(state: DiscoverySessionState): void {
    if (
      state.status !== 'ACTIVE' ||
      !['S1', 'S3', 'S4', 'S5', 'S6'].includes(state.stage)
    ) {
      throw new Error('DISCOVERY_ANSWER_NOT_ALLOWED_AT_STAGE');
    }
  }

  private hasAnswerValue(value: string | string[] | undefined): boolean {
    if (typeof value === 'string') return value.trim().length > 0;
    return Array.isArray(value) &&
      value.length > 0 &&
      value.every((item) => typeof item === 'string' && item.trim().length > 0);
  }

  private outcomeFor(
    event: DiscoveryOrchestratorEvent,
  ): DiscoveryOrchestrationOutcome {
    switch (event.type) {
      case 'CONTINUE':
        return 'STATE_ADVANCED';
      case 'ANSWER':
        return 'ANSWER_RECORDED';
      case 'SKIP':
        return 'QUESTION_SKIPPED';
      case 'UNKNOWN':
        return 'ANSWER_MARKED_UNKNOWN';
      case 'OMITTED':
        return 'ANSWER_OMITTED';
      case 'NEEDS_CLARIFICATION':
        return 'CLARIFICATION_REQUESTED';
      case 'SET_SUBJECT':
        return 'STATE_ADVANCED';
      case 'REVISE_ANSWER':
        return 'ANSWER_REVISED';
      case 'SUBMIT_SUMMARY_REVISION':
        return 'SUMMARY_REVISION_SUBMITTED';
      case 'REVIEW_SUMMARY_SECTION':
        return 'SUMMARY_SECTION_REVIEWED';
      case 'PAUSE':
        return 'SESSION_PAUSED';
      case 'RESUME':
        return 'SESSION_RESUMED';
      case 'CANCEL':
        return 'SESSION_CANCELLED';
    }
  }

  private result(
    aggregate: DiscoverySessionAggregate,
    outcome: DiscoveryOrchestrationOutcome,
  ): DiscoveryOrchestrationResult {
    return structuredClone({
      state: aggregate.state,
      answers: aggregate.answers,
      summary: aggregate.summary,
      outcome:
        aggregate.state.status === 'COMPLETED'
          ? 'SESSION_COMPLETED'
          : aggregate.state.stage === 'S8'
            ? 'INITIAL_OUTPUT_READY'
            : outcome,
      nextAction: this.dialogue.nextAction(aggregate),
      currentQuestionId:
        aggregate.state.status === 'ACTIVE'
          ? this.dialogue.currentQuestionId(aggregate.state)
          : null,
    });
  }

  private replay(
    receipt: {
      fingerprint: string;
      result: DiscoveryOrchestrationResult;
    },
    fingerprint: string,
  ): DiscoveryOrchestrationResult {
    if (receipt.fingerprint !== fingerprint) {
      throw new Error('DISCOVERY_COMMAND_ID_CONFLICT');
    }

    return structuredClone(receipt.result);
  }
}