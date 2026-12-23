import { Injectable } from '@nestjs/common';
import type { DiscoveryOrchestrationResult } from './discovery-orchestrator.js';

export type DiscoveryLocale = 'fa' | 'en' | 'ar' | 'zh';

export interface TookepaAiTurn {
  message: string;
  engine: 'tookepa';
  generationMode: 'controlled-template';
}

const MESSAGES = {
  fa: {
    INTRODUCE:
      'سلام! به توکپا خوش آمدی. در این گفت‌وگو قدم‌به‌قدم کمک می‌کنیم شناخت روشن‌تری از مسیر و توانایی‌هایت پیدا کنی.',
    ASK_INTENT:
      'دوست داری در این گفت‌وگو چه چیزی را درباره خودت بهتر بشناسی؟',
    IDENTIFY_SUBJECT_AND_RESPONDENT:
      'این گفت‌وگو برای شناخت خودت است یا می‌خواهی درباره فرد دیگری صحبت کنی؟',
    ASK_CURRENT_SITUATION:
      'این روزها مهم‌ترین موضوع یا شرایطی که در زندگی‌ات با آن روبه‌رو هستی چیست؟',
    ASK_INTERESTS:
      'چه فعالیت‌ها یا موضوعاتی واقعاً برایت جذاب هستند و از انجام آن‌ها لذت می‌بری؟',
    ASK_STRENGTHS:
      'فکر می‌کنی در چه کارهایی توانمند هستی یا دیگران معمولاً برای چه چیزی از تو کمک می‌گیرند؟',
    ASK_GOAL_OR_PRIORITY:
      'اگر قرار باشد در آینده نزدیک روی یک موضوع تمرکز کنی، دوست داری آن موضوع چه باشد؟',
    REQUEST_SUMMARY_REVIEW:
      'حالا می‌توانیم برداشت اولیه خودمان از پاسخ‌هایت را مرور کنیم. لطفاً بررسی کن که این جمع‌بندی تا چه اندازه بازتاب‌دهنده دیدگاه توست.',
    REVISE_SUMMARY:
      'کدام بخش از جمع‌بندی نیاز به اصلاح دارد؟ می‌توانیم آن را با نظر تو بازبینی کنیم.',
    PRESENT_INITIAL_OUTPUT:
      'شناخت اولیه تو آماده است. این نتیجه نقطه شروعی برای شناخت بهتر علایق، توانمندی‌ها و مسیرهای پیش روی توست.',
    RESUME:
      'خوش برگشتی! می‌توانیم گفت‌وگو را از همان مرحله‌ای که متوقف شده بود ادامه دهیم.',
    NONE:
      'این گفت‌وگو در حال حاضر به مرحله فعال دیگری برای ادامه نیاز ندارد.',
  },
  en: {
    INTRODUCE:
      'Hello! Welcome to Tookepa. We will take this conversation step by step to help you better understand your interests, strengths, and direction.',
    ASK_INTENT:
      'What would you like to understand better about yourself in this conversation?',
    IDENTIFY_SUBJECT_AND_RESPONDENT:
      'Is this conversation about understanding yourself, or would you like to talk about another person?',
    ASK_CURRENT_SITUATION:
      'What is the most important situation or challenge you are facing these days?',
    ASK_INTERESTS:
      'What activities or subjects genuinely interest you and bring you enjoyment?',
    ASK_STRENGTHS:
      'What do you think you are good at, or what do people usually ask you for help with?',
    ASK_GOAL_OR_PRIORITY:
      'If you could focus on one thing in the near future, what would you choose?',
    REQUEST_SUMMARY_REVIEW:
      'Let us review an initial summary of your answers. Please check how accurately it reflects your perspective.',
    REVISE_SUMMARY:
      'Which part of the summary would you like to revise? We can review it together.',
    PRESENT_INITIAL_OUTPUT:
      'Your initial discovery result is ready. It is a starting point for understanding your interests, strengths, and possible directions.',
    RESUME:
      'Welcome back! We can continue from where the conversation was paused.',
    NONE:
      'There is no active conversation step to continue at the moment.',
  },
  ar: {
    INTRODUCE:
      'مرحباً بك في توكپا. سنتقدم في هذه المحادثة خطوة بخطوة لمساعدتك على فهم اهتماماتك وقدراتك واتجاهك بصورة أوضح.',
    ASK_INTENT:
      'ما الذي ترغب في فهمه عن نفسك بشكل أفضل خلال هذه المحادثة؟',
    IDENTIFY_SUBJECT_AND_RESPONDENT:
      'هل هذه المحادثة لفهم نفسك أم ترغب في الحديث عن شخص آخر؟',
    ASK_CURRENT_SITUATION:
      'ما أهم ظرف أو تحدٍ تواجهه هذه الأيام؟',
    ASK_INTERESTS:
      'ما الأنشطة أو الموضوعات التي تثير اهتمامك وتستمتع بها حقاً؟',
    ASK_STRENGTHS:
      'ما الأمور التي ترى أنك تجيدها، أو التي يطلب الآخرون مساعدتك فيها عادةً؟',
    ASK_GOAL_OR_PRIORITY:
      'إذا كان بإمكانك التركيز على أمر واحد في المستقبل القريب، فما هو؟',
    REQUEST_SUMMARY_REVIEW:
      'يمكننا الآن مراجعة ملخص أولي لإجاباتك. يرجى التحقق من مدى تعبير هذا الملخص عن وجهة نظرك.',
    REVISE_SUMMARY:
      'أي جزء من الملخص ترغب في تعديله؟ يمكننا مراجعته معاً.',
    PRESENT_INITIAL_OUTPUT:
      'أصبحت نتيجة الاستكشاف الأولية جاهزة. وهي نقطة بداية لفهم اهتماماتك وقدراتك والاتجاهات الممكنة أمامك.',
    RESUME:
      'مرحباً بعودتك! يمكننا متابعة المحادثة من المرحلة التي توقفت عندها.',
    NONE:
      'لا توجد حالياً خطوة نشطة أخرى لمتابعة هذه المحادثة.',
  },
  zh: {
    INTRODUCE:
      '你好，欢迎来到 Tookepa。我们将循序渐进地交流，帮助你更清楚地认识自己的兴趣、优势和发展方向。',
    ASK_INTENT:
      '在这次交流中，你最希望进一步了解自己的哪一方面？',
    IDENTIFY_SUBJECT_AND_RESPONDENT:
      '这次交流是为了了解你自己，还是你想谈谈另一个人？',
    ASK_CURRENT_SITUATION:
      '最近你正在面对的最重要的情况或挑战是什么？',
    ASK_INTERESTS:
      '哪些活动或主题真正让你感兴趣，并使你感到愉快？',
    ASK_STRENGTHS:
      '你认为自己擅长什么？别人通常会因为什么事情向你寻求帮助？',
    ASK_GOAL_OR_PRIORITY:
      '如果近期只能专注于一件事，你希望那会是什么？',
    REQUEST_SUMMARY_REVIEW:
      '现在我们可以一起查看对你回答的初步总结。请确认这份总结在多大程度上反映了你的想法。',
    REVISE_SUMMARY:
      '你希望修改总结中的哪一部分？我们可以根据你的意见进行调整。',
    PRESENT_INITIAL_OUTPUT:
      '你的初步探索结果已经准备好。这是进一步了解兴趣、优势和发展方向的起点。',
    RESUME:
      '欢迎回来！我们可以从上次暂停的阶段继续交流。',
    NONE:
      '目前没有需要继续执行的活动对话步骤。',
  },
} as const;

type SupportedAction = keyof (typeof MESSAGES)['fa'];

@Injectable()
export class TookepaAiRuntime {
  generate(
    result: DiscoveryOrchestrationResult,
    locale: DiscoveryLocale = 'fa',
  ): TookepaAiTurn {
    const messages = MESSAGES[locale];

    if (!messages) {
      throw new Error('DISCOVERY_AI_LOCALE_NOT_SUPPORTED');
    }

    const action = result.nextAction as SupportedAction;

    if (!Object.prototype.hasOwnProperty.call(messages, action)) {
      throw new Error('DISCOVERY_AI_ACTION_NOT_SUPPORTED');
    }

    return {
      message: messages[action],
      engine: 'tookepa',
      generationMode: 'controlled-template',
    };
  }
}