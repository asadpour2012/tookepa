import { Injectable } from '@nestjs/common';
import type {
  AdvanceDiscoveryInput,
  CreateDiscoverySessionInput,
  DiscoverySessionState,
  DiscoveryStage,
  DiscoverySummaryReviewStatus,
  DiscoveryTransitionErrorCode,
  ThirdPartyAuthorization,
} from './discovery.types.js';

export class DiscoveryTransitionError extends Error {
  constructor(
    public readonly code: DiscoveryTransitionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DiscoveryTransitionError';
  }
}

@Injectable()
export class DiscoveryStateMachine {
  createInitialState(
    input: CreateDiscoverySessionInput,
  ): DiscoverySessionState {
    if (
      !input.sessionId?.trim() ||
      !input.respondentId?.trim() ||
      (input.subjectId !== undefined && !input.subjectId.trim())
    ) {
      throw new DiscoveryTransitionError(
        'INVALID_SESSION_INPUT',
        'شناسه جلسه، پاسخ‌دهنده و فرد مورد شناخت باید معتبر باشند.',
      );
    }

    return {
      sessionId: input.sessionId,
      stage: 'S0',
      status: 'ACTIVE',
      respondentId: input.respondentId,
      // Discovery is self-directed by default; third-party subjects must be explicit.
      subjectId: input.subjectId ?? input.respondentId,
      thirdPartyAuthorization: null,
      summaryReview: 'PENDING',
    };
  }

  advance(
    state: DiscoverySessionState,
    input: AdvanceDiscoveryInput = {},
  ): DiscoverySessionState {
    this.assertActive(state);

    switch (state.stage) {
      case 'S0':
        return this.withStage(state, 'S1');

      case 'S1':
        return this.resolveSubject(state, input, true);

      case 'S2':
        return this.resolveSubject(state, input, false);

      case 'S3':
        return this.withStage(state, 'S4');

      case 'S4':
        return this.withStage(state, 'S5');

      case 'S5':
        return this.withStage(state, 'S6');

      case 'S6':
        return this.withStage(state, 'S7');

      case 'S7':
        if (state.summaryReview !== 'CONFIRMED') {
          throw new DiscoveryTransitionError(
            'SUMMARY_CONFIRMATION_REQUIRED',
            'پیش از تولید خروجی اولیه، خلاصه باید تأیید شود.',
          );
        }
        return this.withStage(state, 'S8');

      case 'S8':
        return {
          ...state,
          status: 'COMPLETED',
        };
    }
  }

  setSummaryReview(
    state: DiscoverySessionState,
    review: DiscoverySummaryReviewStatus,
  ): DiscoverySessionState {
    this.assertActive(state);

    if (state.stage !== 'S7') {
      throw new DiscoveryTransitionError(
        'INVALID_SUMMARY_REVIEW_STAGE',
        'تأیید یا رد خلاصه فقط در مرحله S7 مجاز است.',
      );
    }

    return {
      ...state,
      summaryReview: review,
    };
  }

  pause(state: DiscoverySessionState): DiscoverySessionState {
    this.assertActive(state);
    return { ...state, status: 'PAUSED' };
  }

  resume(state: DiscoverySessionState): DiscoverySessionState {
    if (state.status !== 'PAUSED') {
      throw new DiscoveryTransitionError(
        'SESSION_NOT_ACTIVE',
        'فقط جلسه متوقف‌شده موقت قابل ادامه است.',
      );
    }

    return { ...state, status: 'ACTIVE' };
  }

  cancel(state: DiscoverySessionState): DiscoverySessionState {
    if (state.status === 'COMPLETED') {
      throw new DiscoveryTransitionError(
        'SESSION_ALREADY_COMPLETED',
        'جلسه تکمیل‌شده قابل لغو نیست.',
      );
    }

    if (state.status === 'CANCELLED') {
      return state;
    }

    return {
      ...state,
      status: 'CANCELLED',
    };
  }

  rewind(
    state: DiscoverySessionState,
    targetStage: DiscoveryStage,
  ): DiscoverySessionState {
    this.assertActive(state);

    const order: Record<DiscoveryStage, number> = {
      S0: 0,
      S1: 1,
      S2: 2,
      S3: 3,
      S4: 4,
      S5: 5,
      S6: 6,
      S7: 7,
      S8: 8,
    };

    if (
      !['S1', 'S3', 'S4', 'S5', 'S6'].includes(targetStage) ||
      order[targetStage] >= order[state.stage]
    ) {
      throw new Error('DISCOVERY_INVALID_REVISION_TARGET');
    }

    return {
      ...state,
      stage: targetStage,
      summaryReview: 'PENDING',
    };
  }

  private resolveSubject(
    state: DiscoverySessionState,
    input: AdvanceDiscoveryInput,
    allowSubjectStep: boolean,
  ): DiscoverySessionState {
    const subjectId = input.subjectId ?? state.subjectId;

    if (!subjectId) {
      if (allowSubjectStep) {
        return this.withStage(state, 'S2');
      }

      throw new DiscoveryTransitionError(
        'SUBJECT_REQUIRED',
        'پیش از ادامه باید فرد مورد شناخت مشخص شود.',
      );
    }

    if (subjectId === state.respondentId) {
      return {
        ...state,
        subjectId,
        thirdPartyAuthorization: null,
        stage: 'S3',
      };
    }

    const authorization =
      input.thirdPartyAuthorization ?? state.thirdPartyAuthorization;

    if (!authorization) {
      if (allowSubjectStep) {
        return {
          ...state,
          subjectId,
          stage: 'S2',
        };
      }

      throw new DiscoveryTransitionError(
        'THIRD_PARTY_AUTHORIZATION_REQUIRED',
        'رابطه، اختیار و رضایت لازم برای شناخت شخص دیگر احراز نشده است.',
      );
    }

    if (
      authorization.authorityStatus === 'DENIED' ||
      authorization.consentStatus === 'DENIED'
    ) {
      throw new DiscoveryTransitionError(
        'THIRD_PARTY_AUTHORIZATION_DENIED',
        'بدون مجوز و رضایت لازم، شناخت شخص دیگر امکان‌پذیر نیست.',
      );
    }

    if (
      !authorization.relationship.trim() ||
      authorization.authorityStatus !== 'CONFIRMED' ||
      authorization.consentStatus !== 'CONFIRMED'
    ) {
      throw new DiscoveryTransitionError(
        'THIRD_PARTY_AUTHORIZATION_REQUIRED',
        'رابطه، اختیار و رضایت باید پیش از ادامه به‌صورت مستقل تأیید شوند.',
      );
    }

    return {
      ...state,
      subjectId,
      thirdPartyAuthorization: authorization,
      stage: 'S3',
    };
  }

  private withStage(
    state: DiscoverySessionState,
    stage: DiscoveryStage,
  ): DiscoverySessionState {
    return {
      ...state,
      stage,
    };
  }

  private assertActive(state: DiscoverySessionState): void {
    if (state.status !== 'ACTIVE') {
      throw new DiscoveryTransitionError(
        'SESSION_NOT_ACTIVE',
        'جلسه فعال نیست و امکان انتقال مرحله وجود ندارد.',
      );
    }
  }
}