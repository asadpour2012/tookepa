import { Injectable } from '@nestjs/common';
import type {
  DiscoveryAnswerRecord,
  DiscoveryAnswerStatus,
  DiscoverySessionAggregate,
} from './discovery.types.js';
import { DiscoveryDialogueManager } from './discovery-dialogue-manager.js';

const QUESTION_STAGE: Record<string, number> = {
  'Q-INTENT-01': 1,
  'Q-SUBJECT-01': 2,
  'Q-CONTEXT-01': 3,
  'Q-INTEREST-01': 4,
  'Q-STRENGTH-01': 5,
  'Q-GOAL-01': 6,
  'Q-REFLECTION-01': 7,
};

@Injectable()
export class DiscoveryContextManager {
  constructor(
    private readonly dialogue: DiscoveryDialogueManager,
  ) {}

  record(
    aggregate: DiscoverySessionAggregate,
    input: {
      commandId: string;
      actorId: string;
      status: DiscoveryAnswerStatus;
      value?: string | string[];
    },
  ): DiscoverySessionAggregate {
    const questionId = this.dialogue.currentQuestionId(aggregate.state);
    if (!questionId) {
      throw new Error('DISCOVERY_QUESTION_NOT_AVAILABLE');
    }

    const previous = [...aggregate.answers]
      .reverse()
      .find(
        (answer) =>
          answer.questionId === questionId &&
          answer.validity !== 'SUPERSEDED',
      );

    // The intent and subject-selection questions concern the respondent's
    // own request, not the third-party subject of a possible later assessment.
    const respondentScoped =
      questionId === 'Q-INTENT-01' ||
      questionId === 'Q-SUBJECT-01';

    const answerSubjectId = respondentScoped
      ? aggregate.state.respondentId
      : aggregate.state.subjectId;

    // Account/Actor IDs and Profile Subject IDs belong to different
    // identity domains. Never infer profile attribution by comparing them.
    // Respondent-scoped answers concern the authenticated respondent's own
    // request; profile-scoped answers remain unattributed until a trusted
    // identity/authorization resolver is introduced.
    const respondentSelfReport =
      respondentScoped &&
      aggregate.state.respondentId === input.actorId;

    const sourceType = respondentSelfReport
      ? 'SELF_REPORTED'
      : 'UNKNOWN';

    const contributorId = respondentSelfReport
      ? input.actorId
      : null;

    const answers = aggregate.answers.map((answer) => {
      if (answer.questionId === questionId) {
        return answer.validity === 'SUPERSEDED'
          ? answer
          : { ...answer, validity: 'SUPERSEDED' as const };
      }

      const answerStage = QUESTION_STAGE[answer.questionId];
      const currentStage = QUESTION_STAGE[questionId];

      if (
        answer.validity === 'CURRENT' &&
        answerStage !== undefined &&
        currentStage !== undefined &&
        answerStage > currentStage
      ) {
        return {
          ...answer,
          validity: 'REVIEW_REQUIRED' as const,
        };
      }

      return answer;
    });

    const record: DiscoveryAnswerRecord = {
      id: input.commandId,
      sessionId: aggregate.state.sessionId,
      questionId,
      subjectId: answerSubjectId,
      respondentId: aggregate.state.respondentId,
      actorId: input.actorId,
      contributorId,
      status: input.status,
      ...(input.value === undefined
        ? {}
        : { value: structuredClone(input.value) }),
      sourceType,
      recordedAt: new Date().toISOString(),
      revision: previous ? previous.revision + 1 : 1,
      supersedesId: previous?.id ?? null,
      validity: 'CURRENT',
    };

    return {
      ...aggregate,
      answers: [...answers, record],
    };
  }
}