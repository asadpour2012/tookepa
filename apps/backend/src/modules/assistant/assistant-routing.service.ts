import { Injectable } from '@nestjs/common';
import type { StoredAssistantAttachment } from './assistant-media.store.js';

export type AssistantLocale = 'fa' | 'en' | 'ar' | 'zh';
export type AssistantExpertId =
  | 'general'
  | 'discovery-male'
  | 'discovery-female';
export type AssistantRoute = 'GENERAL' | 'DISCOVERY' | 'CLARIFY';

export interface AssistantConversationContext {
  specialistId: string | null;
  recentMessages: Array<{ role: 'USER' | 'ASSISTANT'; content: string }>;
  firstName?: string | null;
}

export interface AssistantTurn {
  conversationId: string;
  conversationKind: 'EXPERT';
  route: AssistantRoute;
  expertId: AssistantExpertId;
  expert: string;
  assistantMessage: string;
  availableExperts?: AssistantExpertId[];
  sender: { type: 'USER'; id: null };
  recipient: { type: 'EXPERT'; id: AssistantExpertId };
  attachments: StoredAssistantAttachment[];
  engine: 'tookepa';
  generationMode: 'controlled-template' | 'consent-required' | 'policy-fallback' | 'provider-unavailable' | 'provider' | 'local-model';
  aiProvider?: 'avalai' | 'gapgpt' | 'local';
  aiModel?: string;
}

const COPY = {
  fa: {
    generalName: 'کارشناس عمومی توکپا',
    maleName: 'آرمان',
    femaleName: 'نیلوفر',
    general: 'پیامت را دریافت کردم. لطفاً سؤال یا موضوعت را کمی دقیق‌تر توضیح بده تا بهتر راهنمایی‌ات کنم.',
    discovery: 'من متخصص شناخت فرد در توکپا هستم. می‌توانیم درباره علایق، توانمندی‌ها، ویژگی‌های فردی و مسیر رشدت گفت‌وگو کنیم. دوست داری از کدام بخش شروع کنیم؟',
    choose: 'برای گفت‌وگو درباره شناخت فرد، یکی از کارشناسان تخصصی را انتخاب کن.',
    attachment: 'فایل یا پیام صوتی‌ات دریافت شد. می‌توانی توضیحت را هم بنویسی تا بهتر راهنمایی‌ات کنم.',
  },
  en: {
    generalName: 'Tookepa General Expert',
    maleName: 'Arman',
    femaleName: 'Niloufar',
    general: 'I received your message. Please describe your question or topic a little more clearly so I can guide you.',
    discovery: 'I am a Tookepa personal discovery specialist. We can explore your interests, strengths, personal traits, and growth direction. Where would you like to begin?',
    choose: 'Please choose a discovery specialist to discuss your interests, strengths, and personal direction.',
    attachment: 'Your file or voice message was received. You can also add a written note.',
  },
  ar: {
    generalName: 'خبير توكپا العام',
    maleName: 'آرمان',
    femaleName: 'نیلوفر',
    general: 'وصلتني رسالتك. يرجى توضيح سؤالك أو موضوعك بمزيد من التفصيل حتى أتمكن من إرشادك.',
    discovery: 'أنا متخصص في اكتشاف الذات في توكپا. يمكننا التحدث عن اهتماماتك وقدراتك وسماتك الشخصية واتجاه نموك. من أين تود أن نبدأ؟',
    choose: 'يرجى اختيار أحد المختصين لمناقشة اهتماماتك وقدراتك ومسارك الشخصي.',
    attachment: 'تم استلام الملف أو الرسالة الصوتية. يمكنك إضافة توضيح مكتوب أيضًا.',
  },
  zh: {
    generalName: 'Tookepa 通用专家',
    maleName: 'Arman',
    femaleName: 'Niloufar',
    general: '我已收到你的消息。请更具体地描述你的问题或主题，以便我为你提供帮助。',
    discovery: '我是 Tookepa 的个人探索专家。我们可以一起探讨你的兴趣、优势、个人特质和成长方向。你想从哪里开始？',
    choose: '请选择一位个人探索专家，继续讨论你的兴趣、优势和个人发展方向。',
    attachment: '已收到你的文件或语音消息。你也可以补充文字说明。',
  },
} as const;

const DISCOVERY_TERMS: Record<AssistantLocale, string[]> = {
  fa: [
    'استعداد', 'علاقه', 'علاقه‌مندی', 'توانمندی', 'توانایی',
    'شخصیت', 'شناخت خود', 'خودشناسی', 'شناخت فرد', 'مسیر شغلی',
    'مسیر تحصیلی', 'نقاط قوت', 'نقطه قوت',
  ],
  en: [
    'talent', 'interest', 'strength', 'personality',
    'know myself', 'self discovery', 'career path',
    'study path', 'my abilities',
  ],
  ar: [
    'الموهبة', 'اهتماماتي', 'قدراتي', 'شخصيتي',
    'اكتشاف الذات', 'مساري المهني', 'نقاط قوتي',
  ],
  zh: [
    '天赋', '兴趣', '优势', '能力', '认识自己',
    '自我探索', '职业方向', '学习方向',
  ],
};

const GENERAL_TERMS: Record<AssistantLocale, string[]> = {
  fa: [
    'سؤال عمومی', 'سوال عمومی', 'سایت', 'قیمت',
    'پرداخت', 'ثبت نام', 'ثبت‌نام', 'ورود به حساب',
    'خدمات توکپا', 'توکپا چیست', 'معنی', 'تعریف',
    'راهنمای سایت',
  ],
  en: [
    'general question', 'website', 'pricing', 'payment',
    'sign up', 'login', 'what is tookepa', 'definition',
    'explain the website',
  ],
  ar: [
    'سؤال عام', 'الموقع', 'السعر', 'الدفع',
    'التسجيل', 'تسجيل الدخول', 'ما هو توكپا',
  ],
  zh: [
    '一般问题', '网站', '价格', '付款',
    '注册', '登录', '什么是Tookepa', '解释',
  ],
};

@Injectable()
export class AssistantRoutingService {
  route(
    message: string,
    locale: AssistantLocale,
    conversationId: string,
    selectedExpertId: AssistantExpertId,
    attachments: StoredAssistantAttachment[] = [],
    context?: AssistantConversationContext,
  ): AssistantTurn {
    const normalized = message.trim().toLocaleLowerCase();

    if (!normalized && attachments.length === 0) {
      throw new Error('ASSISTANT_MESSAGE_REQUIRED');
    }

    const discoveryMatch = DISCOVERY_TERMS[locale].some((term) =>
      normalized.includes(term.toLocaleLowerCase()),
    );
    const generalMatch = GENERAL_TERMS[locale].some((term) => normalized.includes(term.toLocaleLowerCase()));
    const followUps: Record<AssistantLocale, string[]> = {
      fa: ['بیشتر بگو', 'ادامه بده', 'چرا', 'چطور', 'مثال بزن', 'منظورت', 'این موضوع', 'همین', 'بله', 'آره'],
      en: ['tell me more', 'continue', 'why', 'how', 'give an example', 'what do you mean', 'that topic', 'yes'],
      ar: ['أخبرني المزيد', 'تابع', 'لماذا', 'كيف', 'أعطني مثالاً', 'ماذا تقصد', 'نعم'],
      zh: ['继续说', '多说一点', '为什么', '怎么做', '举个例子', '你的意思', '是的'],
    };
    const contextualFollowUp =
      context !== undefined &&
      (context.specialistId === 'discovery-male' || context.specialistId === 'discovery-female') &&
      context.recentMessages.some((item) => item.role === 'ASSISTANT') &&
      followUps[locale].some((term) => normalized.includes(term.toLocaleLowerCase()));

    const lastAssistantMessage = [...(context?.recentMessages ?? [])]
      .reverse()
      .find((item) => item.role === 'ASSISTANT')?.content.toLocaleLowerCase() ?? '';
    const subjectPromptMarkers: Record<AssistantLocale, string[]> = {
      fa: ['این گفت‌وگو درباره شناخت خودت است', 'این گفت‌وگو برای شناخت خودت است'],
      en: [
        'this conversation about understanding yourself',
        'whether this conversation is about understanding yourself',
      ],
      ar: ['هذه المحادثة لفهم نفسك', 'المحادثة لفهم نفسك'],
      zh: ['本次交流是为了了解你自己', '这次交流是为了了解你自己'],
    };
    const awaitingSubjectSelection =
      (context?.specialistId === 'discovery-male' || context?.specialistId === 'discovery-female') &&
      subjectPromptMarkers[locale].some((marker) => lastAssistantMessage.includes(marker));

    const ambiguous = discoveryMatch && generalMatch;
    const needsSpecialistChoice =
      discoveryMatch && selectedExpertId === 'general';

    let route: AssistantRoute;
    let expertId: AssistantExpertId;

    if (ambiguous || needsSpecialistChoice) {
      route = 'CLARIFY';
      expertId = 'general';
    } else if (generalMatch) {
      route = 'GENERAL';
      expertId = 'general';
    } else if (discoveryMatch || contextualFollowUp || awaitingSubjectSelection) {
      route = 'DISCOVERY';
      expertId = (contextualFollowUp || awaitingSubjectSelection) && context
        ? context.specialistId as AssistantExpertId
        : selectedExpertId;
    } else if (selectedExpertId !== 'general') {
      route = 'DISCOVERY';
      expertId = selectedExpertId;
    } else {
      route = 'GENERAL';
      expertId = 'general';
    }

    const words = COPY[locale];
    const expert =
      expertId === 'discovery-male'
        ? words.maleName
        : expertId === 'discovery-female'
          ? words.femaleName
          : words.generalName;

    const baseMessage =
      attachments.length > 0 && !normalized
        ? words.attachment
        : route === 'DISCOVERY'
          ? words.discovery
          : route === 'CLARIFY'
            ? words.choose
            : words.general;

    const firstName = context?.firstName?.trim();
    const isFirstAssistantTurn =
      firstName &&
      !context?.recentMessages.some((item) => item.role === 'ASSISTANT');
    const assistantMessage = isFirstAssistantTurn
      ? locale === 'fa'
        ? `سلام ${firstName}، ${baseMessage}`
        : locale === 'en'
          ? `Hi ${firstName}, ${baseMessage}`
          : locale === 'ar'
            ? `مرحباً ${firstName}، ${baseMessage}`
            : `${firstName}，${baseMessage}`
      : baseMessage;

    return {
      conversationId,
      conversationKind: 'EXPERT',
      route,
      expertId,
      expert,
      assistantMessage,
      ...(route === 'CLARIFY'
        ? { availableExperts: ['discovery-male', 'discovery-female'] as AssistantExpertId[] }
        : {}),
      sender: { type: 'USER', id: null },
      recipient: { type: 'EXPERT', id: expertId },
      attachments,
      engine: 'tookepa',
      generationMode: 'controlled-template',
    };
  }
}