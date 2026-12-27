import { Injectable } from '@nestjs/common';
import { DiscoveryConversationEngine } from '../discovery/domain/discovery-conversation.engine.js';
import { DiscoverySessionStore } from '../discovery/domain/discovery-session.store.js';
import type {
  DiscoveryOrchestratorCommand,
  DiscoveryOrchestratorEvent,
} from '../discovery/domain/discovery-orchestrator.js';
import type { DiscoveryLocale } from '../discovery/domain/tookepa-ai.runtime.js';
import type { AssistantTurn } from './assistant-routing.service.js';

export interface AssistantDiscoveryTurnInput {
  conversationId: string;
  commandId: string;
  actorId: string;
  locale: DiscoveryLocale;
  message: string;
  accountFirstName?: string | null;
}

const GREETINGS: Record<DiscoveryLocale, string[]> = {
  fa: ['سلام', 'درود', 'سلام وقت بخیر', 'وقت بخیر'],
  en: ['hi', 'hello', 'hey', 'good morning', 'good afternoon'],
  ar: ['مرحبا', 'السلام عليكم', 'أهلا'],
  zh: ['你好', '您好', '嗨'],
};

const SELF_SUBJECT: Record<DiscoveryLocale, string[]> = {
  fa: ['خودم', 'برای خودم', 'شناخت خودم', 'می‌خواهم خودم را بشناسم'],
  en: ['myself', 'for myself', 'about myself', 'i want to understand myself'],
  ar: ['نفسي', 'عن نفسي', 'أريد فهم نفسي'],
  zh: ['我自己', '了解我自己', '关于我自己'],
};

const PAUSE: Record<DiscoveryLocale, string[]> = {
  fa: ['توقف', 'مکث', 'فعلاً متوقف کن'],
  en: ['pause', 'stop for now'],
  ar: ['إيقاف مؤقت', 'توقف مؤقت'],
  zh: ['暂停', '先暂停'],
};

const RESUME: Record<DiscoveryLocale, string[]> = {
  fa: ['ادامه', 'ادامه بده', 'از سر بگیر'],
  en: ['resume', 'continue', 'go on'],
  ar: ['استئناف', 'تابع'],
  zh: ['继续', '恢复'],
};

const CANCEL: Record<DiscoveryLocale, string[]> = {
  fa: ['لغو گفت‌وگو', 'لغو جلسه'],
  en: ['cancel conversation', 'cancel session'],
  ar: ['إلغاء المحادثة', 'إلغاء الجلسة'],
  zh: ['取消对话', '取消会话'],
};

const MESSAGES: Record<DiscoveryLocale, {
  subject: string;
  summary: string;
  closed: string;
  paused: string;
}> = {
  fa: {
    subject: 'برای ادامه، لطفاً مشخص کن این گفت‌وگو درباره شناخت خودت است یا فرد دیگری. در حال حاضر فقط مسیر شناخت خودت از این گفت‌وگو پشتیبانی می‌شود.',
    summary: 'برای بررسی و تأیید جمع‌بندی، لازم است از جریان ساختاریافته شناخت فرد استفاده کنی؛ در این مرحله پیام آزاد را به تأیید جمع‌بندی تبدیل نمی‌کنم.',
    closed: 'این گفت‌وگو پایان یافته است. برای شروع دوباره، یک گفت‌وگوی تازه باز کن.',
    paused: 'این گفت‌وگو متوقف است. اگر می‌خواهی ادامه بدهی، عبارت «ادامه بده» را بفرست.',
  },
  en: {
    subject: 'Please clarify whether this conversation is about understanding yourself or another person. This chat currently supports self-discovery only.',
    summary: 'Summary review must use the structured discovery flow. I will not interpret free text as summary approval.',
    closed: 'This conversation has ended. Start a new conversation to begin again.',
    paused: 'This conversation is paused. Send “resume” when you are ready to continue.',
  },
  ar: {
    subject: 'يرجى توضيح ما إذا كانت المحادثة لفهم نفسك أم شخص آخر. تدعم هذه المحادثة حالياً اكتشاف الذات فقط.',
    summary: 'يجب مراجعة الملخص عبر مسار الاستكشاف المنظم. لن أفسر النص الحر على أنه موافقة على الملخص.',
    closed: 'انتهت هذه المحادثة. ابدأ محادثة جديدة للبدء من جديد.',
    paused: 'هذه المحادثة متوقفة مؤقتاً. أرسل «استئناف» عندما تكون مستعداً للمتابعة.',
  },
  zh: {
    subject: '请说明本次交流是为了了解你自己还是另一个人。目前此聊天仅支持自我探索。',
    summary: '总结审核必须通过结构化探索流程完成。我不会将自由文本直接解释为总结批准。',
    closed: '本次对话已结束。请开启新对话以重新开始。',
    paused: '本次对话已暂停。准备继续时，请发送“继续”。',
  },
};

@Injectable()
export class AssistantDiscoveryBridge {
  constructor(
    private readonly engine: DiscoveryConversationEngine,
    private readonly sessions: DiscoverySessionStore,
  ) {}

  async execute(input: AssistantDiscoveryTurnInput, baseTurn: AssistantTurn): Promise<AssistantTurn> {
    // A bridge turn may issue multiple Discovery commands. Keep the whole
    // sequence and its bridge receipt inside one isolated session transaction.
    return this.sessions.withTransaction(input.conversationId, async () => {
      const fingerprint = JSON.stringify({ input, baseTurn });
      const previous = this.sessions.getReceipt<AssistantTurn>(input.conversationId, input.commandId);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new Error('DISCOVERY_BRIDGE_COMMAND_ID_CONFLICT');
        return structuredClone(previous.result);
      }

      const result = await this.executeOnce(input, baseTurn);
      this.sessions.saveReceipt(input.conversationId, {
        commandId: input.commandId,
        fingerprint,
        result: structuredClone(result),
      });
      return result;
    });
  }

  private async executeOnce(input: AssistantDiscoveryTurnInput, baseTurn: AssistantTurn): Promise<AssistantTurn> {
    const normalized = input.message.trim().toLocaleLowerCase();
    const existing = this.sessions.get(input.conversationId);

    if (!existing) {
      const start: DiscoveryOrchestratorCommand = {
        type: 'START',
        commandId: this.command(input.commandId, 'start'),
        actorId: input.actorId,
        input: {
          sessionId: input.conversationId,
          respondentId: input.actorId,
        },
      };
      let result = await this.engine.execute(start, input.locale);

      if (!this.matches(input.locale, GREETINGS, normalized) && normalized) {
        result = await this.engine.execute(this.event(
          input, 'continue', { type: 'CONTINUE' },
        ), input.locale);
        result = await this.engine.execute(this.event(
          input, 'answer', { type: 'ANSWER', value: input.message.trim() },
        ), input.locale);
      }

      const firstName = input.accountFirstName?.trim();
      const assistantMessage = firstName
        ? input.locale === 'fa'
          ? `سلام ${firstName}، ${result.assistantMessage}`
          : input.locale === 'en'
            ? `Hi ${firstName}, ${result.assistantMessage}`
            : input.locale === 'ar'
              ? `مرحباً ${firstName}، ${result.assistantMessage}`
              : `${firstName}，${result.assistantMessage}`
        : result.assistantMessage;
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage };
    }

    if (existing.state.respondentId !== input.actorId) {
      throw new Error('DISCOVERY_ACTOR_NOT_AUTHORIZED');
    }

    if (existing.state.status === 'COMPLETED' || existing.state.status === 'CANCELLED') {
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage: MESSAGES[input.locale].closed };
    }

    if (existing.state.status === 'PAUSED') {
      if (!this.matches(input.locale, RESUME, normalized)) {
        return { ...baseTurn, route: 'DISCOVERY', assistantMessage: MESSAGES[input.locale].paused };
      }
      const result = await this.engine.execute(
        this.event(input, 'resume', { type: 'RESUME' }),
        input.locale,
      );
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage: result.assistantMessage };
    }

    if (this.matches(input.locale, PAUSE, normalized)) {
      const result = await this.engine.execute(
        this.event(input, 'pause', { type: 'PAUSE' }),
        input.locale,
      );
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage: result.assistantMessage };
    }

    if (this.matches(input.locale, CANCEL, normalized)) {
      const result = await this.engine.execute(
        this.event(input, 'cancel', { type: 'CANCEL' }),
        input.locale,
      );
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage: result.assistantMessage };
    }

    if (existing.state.stage === 'S2') {
      if (!this.matches(input.locale, SELF_SUBJECT, normalized)) {
        return { ...baseTurn, route: 'DISCOVERY', assistantMessage: MESSAGES[input.locale].subject };
      }
      const result = await this.engine.execute(
        this.event(input, 'subject', {
          type: 'SET_SUBJECT',
          subjectId: input.actorId,
        }),
        input.locale,
      );
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage: result.assistantMessage };
    }

    if (existing.state.stage === 'S0') {
      const advanced = await this.engine.execute(
        this.event(input, 'continue', { type: 'CONTINUE' }),
        input.locale,
      );
      if (!input.message.trim()) {
        return { ...baseTurn, route: 'DISCOVERY', assistantMessage: advanced.assistantMessage };
      }
    }

    const current = this.sessions.get(input.conversationId);
    if (current?.state.stage === 'S1' || ['S3', 'S4', 'S5', 'S6'].includes(current?.state.stage ?? '')) {
      const result = await this.engine.execute(
        this.event(input, 'answer', { type: 'ANSWER', value: input.message.trim() }),
        input.locale,
      );
      return { ...baseTurn, route: 'DISCOVERY', assistantMessage: result.assistantMessage };
    }

    return { ...baseTurn, route: 'DISCOVERY', assistantMessage: MESSAGES[input.locale].summary };
  }

  private event(
    input: AssistantDiscoveryTurnInput,
    suffix: string,
    event: DiscoveryOrchestratorEvent,
  ): DiscoveryOrchestratorCommand {
    return {
      type: 'EVENT',
      commandId: this.command(input.commandId, suffix),
      actorId: input.actorId,
      sessionId: input.conversationId,
      event,
    };
  }

  private command(commandId: string, suffix: string): string {
    return commandId + ':' + suffix;
  }

  private matches(
    locale: DiscoveryLocale,
    dictionary: Record<DiscoveryLocale, string[]>,
    value: string,
  ): boolean {
    return dictionary[locale].some((item) => item.toLocaleLowerCase() === value);
  }
}