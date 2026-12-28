'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { apiFetch, apiFetchBlob, ApiError } from '@/lib/api';
import { getToken, getUser, saveUser, type AuthUser } from '@/lib/auth';
import { UserMemoryPanel, memoryButtonLabel } from './UserMemoryPanel';


type Locale = 'fa' | 'en' | 'ar' | 'zh';
type ExpertId = 'general' | 'discovery-male' | 'discovery-female';
type IdentityField = 'firstName' | 'lastName';

interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'audio' | 'file';
  url: string;
}

interface UploadedAttachment extends Attachment {
  accessToken: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  expertId?: ExpertId;
  attachments?: Attachment[];
  availableExperts?: ExpertId[];
  createdAt: number;
  identityField?: IdentityField;
}

interface Thread {
  id: string;
  conversationId?: string;
  expertId: ExpertId;
  selectedExpertId: ExpertId;
  messages: Message[];
  updatedAt: number;
  archived: boolean;
}

interface AssistantResponse {
  conversationId: string;
  expertId: ExpertId;
  assistantMessage: string;
  availableExperts?: ExpertId[];
}

interface UserProfileResponse {
  user: AuthUser;
  identityStatus: { missingFields: IdentityField[] };
}

interface IdentityAnswerResponse {
  user: AuthUser;
  accepted: boolean;
  missingFields: IdentityField[];
}

interface ConsentAuditStatus {
  auditEnabled: boolean;
  perTurnConsentRequired: true;
  lastEvent: {
    decision: 'GRANTED' | 'REVOKED';
    locale: string;
    policyVersion: string;
    source: string;
    createdAt: string;
  } | null;
}


const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';
const USER_MEMORY_UI_ENABLED = process.env.NEXT_PUBLIC_USER_MEMORY_ENABLED === 'true';
const ASSISTANT_TTS_UI_ENABLED = process.env.NEXT_PUBLIC_ASSISTANT_TTS_ENABLED === 'true';

const COPY = {
  fa: {

    search: 'جست‌وجوی گفتگوها',


    general: 'دانا',
    generalRole: 'مشاور عمومی و پاسخ‌گوی پرسش‌های عمومی',
    male: 'آرمان',
    maleRole: 'مشاور بیزنسی و راهنمای رشد کسب‌وکار',
    female: 'مانا',
    femaleRole: 'مشاور تخصصی شناخت فردی، استعدادها و توانمندی‌ها',
    emptyList: 'هنوز گفتگویی نداری.',
    emptyChat: 'گفتگو را با نوشتن پیام آغاز کن.',
    identityFirstNamePrompt: 'برای شروع گفت‌وگو، لطفاً فقط نام کوچک‌تان را بفرمایید؛ نام خانوادگی را جداگانه می‌پرسم.',
    identityLastNamePrompt: 'سپاس. حالا لطفاً نام خانوادگی‌تان را بفرمایید.',
    identityFirstNameInput: 'نام کوچک‌تان را بنویسید...',
    identityLastNameInput: 'نام خانوادگی‌تان را بنویسید...',
    identityInvalidFirstName: 'این پیام شبیه نام نیست؛ لطفاً فقط نام کوچک‌تان را بنویسید.',
    identityInvalidLastName: 'این پیام شبیه نام خانوادگی نیست؛ لطفاً فقط نام خانوادگی‌تان را بنویسید.',
    identityComplete: 'سپاس، اطلاعات هویتی شما با موفقیت ثبت شد. حالا بفرمایید چطور می‌توانم کمکتان کنم.',
    identityCompleteWithPending: 'سپاس، اطلاعات هویتی شما ثبت شد. حالا می‌توانید درخواست قبلی‌تان را ارسال کنید.',
    select: 'یک گفتگو را انتخاب کن یا گفتگوی تازه‌ای بساز.',
    placeholder: 'پیامت را بنویس...',
    send: 'ارسال',
    attach: 'پیوست فایل',
    voice: 'ضبط پیام صوتی',
    stop: 'پایان ضبط',
    seconds: 'ثانیه',
    brandMark: 'T',
    typing: 'در حال نوشتن...',
    listen: 'شنیدن پاسخ',
    stopSpeech: 'توقف پخش',
    speechUnavailable: 'پخش صوتی پاسخ در دسترس نیست.',
    you: 'شما',
    archive: 'انتقال به بایگانی',
    restore: 'بازگرداندن از بایگانی',
    online: 'آماده پاسخ‌گویی',
    error: 'ارسال پیام انجام نشد. دوباره تلاش کن.',
    fileError: 'بارگذاری فایل انجام نشد.',
    micError: 'دسترسی به میکروفون ممکن نیست.',
    experts: 'کارشناسان',
    chooseSpecialist: 'برای ادامهٔ شناخت فرد، کارشناس تخصصی را انتخاب کن:',
    back: 'بازگشت به گفتگوها',
    temporary: 'گفتگوها در همین مرورگر ذخیره می‌شوند.',
    collapse: 'جمع کردن پنل گفتگو',
    expand: 'باز کردن پنل گفتگو',
    externalAiConsent: 'با ارسال پیام فعلی و بخش محدودی از پیام‌های مرتبط اخیر همین گفت‌وگو به ارائه‌دهنده بیرونی هوش مصنوعی موافقم. این مسیر فقط برای متن‌های غیرحساسِ واجد شرایط است؛ اطلاعات هویتی، حساس، مربوط به افراد زیر ۱۸ سال یا پیوست‌ها را وارد نکن.',
    consentAuditLoading: 'در حال بررسی وضعیت ثبت رضایت...',
    consentAuditDisabled: 'ثبت پایدار رضایت در این محیط غیرفعال است؛ پردازش بیرونی مجاز نیست.',
    consentAuditNoEvents: 'هنوز رویدادی ثبت نشده است. برای هر پیام، رضایت جداگانه لازم است.',
    consentAuditGranted: 'آخرین موافقت فقط برای همان پیام بوده و برای پیام‌های بعدی معتبر نیست.',
    consentAuditRevoked: 'لغو آخرین موافقت ثبت شده است. هر پیام جدید همچنان به رضایت جداگانه نیاز دارد.',
    consentAuditError: 'وضعیت ثبت رضایت در دسترس نیست؛ پردازش بیرونی غیرفعال می‌ماند.',
    revokeConsent: 'ثبت لغو موافقت قبلی',
  },
  en: {

    search: 'Search conversations',


    general: 'Dana',
    generalRole: 'General advisor for everyday questions',
    male: 'Arman',
    maleRole: 'Business advisor for business growth',
    female: 'Mana',
    femaleRole: 'Specialist advisor for personal discovery and strengths',
    emptyList: 'You have no conversations yet.',
    emptyChat: 'Start the conversation by writing a message.',
    identityFirstNamePrompt: 'Before we begin, please share just your first name. I’ll ask for your last name next.',
    identityLastNamePrompt: 'Thank you. May I have your last name?',
    identityFirstNameInput: 'Enter your first name...',
    identityLastNameInput: 'Enter your last name...',
    identityInvalidFirstName: 'That does not look like a name. Please enter your first name only.',
    identityInvalidLastName: 'That does not look like a surname. Please enter your last name only.',
    identityComplete: 'Thank you. Your account details have been saved. How can I help you?',
    identityCompleteWithPending: 'Thank you. Your account details are saved. You can now send your earlier request.',
    select: 'Select a conversation or start a new one.',
    placeholder: 'Write a message...',
    send: 'Send',
    attach: 'Attach a file',
    voice: 'Record a voice message',
    stop: 'Stop recording',
    seconds: 'sec',
    brandMark: 'T',
    typing: 'Typing...',
    listen: 'Listen to answer',
    stopSpeech: 'Stop playback',
    speechUnavailable: 'Audio playback is unavailable.',
    you: 'You',
    archive: 'Archive conversation',
    restore: 'Restore conversation',
    online: 'Ready to help',
    error: 'Message could not be sent. Please try again.',
    fileError: 'File upload failed.',
    micError: 'Microphone access is unavailable.',
    experts: 'Experts',
    chooseSpecialist: 'Choose a discovery specialist to continue:',
    back: 'Back to chats',
    temporary: 'Conversations are saved in this browser.',
    collapse: 'Collapse chat panel',
    expand: 'Expand chat panel',
    externalAiConsent: 'I consent to sending this message and a limited amount of relevant recent chat text to an external AI provider. This route is only for eligible non-sensitive text; do not include identifying, sensitive, under-18-related information, or attachments.',
    consentAuditLoading: 'Checking consent audit status...',
    consentAuditDisabled: 'Durable consent auditing is disabled here; external processing is unavailable.',
    consentAuditNoEvents: 'No consent event is recorded yet. Consent is required separately for every message.',
    consentAuditGranted: 'The latest grant applied only to that message; it does not carry over to future messages.',
    consentAuditRevoked: 'The latest grant was revoked. Every new message still requires separate consent.',
    consentAuditError: 'Consent audit status is unavailable; external processing remains disabled.',
    revokeConsent: 'Record revocation of the previous grant',
  },
  ar: {

    search: 'البحث في المحادثات',


    general: 'دانا',
    generalRole: 'مستشارة عامة للأسئلة والاستفسارات',
    male: 'أرمان',
    maleRole: 'مستشار أعمال ونمو المشاريع',
    female: 'مانا',
    femaleRole: 'مستشارة متخصصة في اكتشاف الذات والقدرات',
    emptyList: 'ليس لديك محادثات بعد.',
    emptyChat: 'ابدأ المحادثة بكتابة رسالة.',
    identityFirstNamePrompt: 'قبل أن نبدأ، يُرجى إخباري باسمك الأول فقط؛ سأسألك عن اسم العائلة بعد ذلك.',
    identityLastNamePrompt: 'شكراً لك. يُرجى إخباري باسم العائلة.',
    identityFirstNameInput: 'اكتب اسمك الأول...',
    identityLastNameInput: 'اكتب اسم العائلة...',
    identityInvalidFirstName: 'يبدو أن هذه ليست إجابة باسم. يُرجى كتابة اسمك الأول فقط.',
    identityInvalidLastName: 'يبدو أن هذه ليست إجابة باسم عائلة. يُرجى كتابة اسم العائلة فقط.',
    identityComplete: 'شكراً لك، تم حفظ معلومات حسابك بنجاح. كيف يمكنني مساعدتك؟',
    identityCompleteWithPending: 'شكراً لك، تم حفظ معلومات حسابك. يمكنك الآن إرسال طلبك السابق.',
    select: 'اختر محادثة أو ابدأ محادثة جديدة.',
    placeholder: 'اكتب رسالتك...',
    send: 'إرسال',
    attach: 'إرفاق ملف',
    voice: 'تسجيل رسالة صوتية',
    stop: 'إيقاف التسجيل',
    seconds: 'ثانية',
    brandMark: 'T',
    typing: 'يكتب الآن...',
    listen: 'استمع إلى الإجابة',
    stopSpeech: 'إيقاف التشغيل',
    speechUnavailable: 'التشغيل الصوتي غير متاح.',
    you: 'أنت',
    archive: 'نقل إلى الأرشيف',
    restore: 'استعادة من الأرشيف',
    online: 'جاهز للمساعدة',
    error: 'تعذر إرسال الرسالة. حاول مرة أخرى.',
    fileError: 'فشل رفع الملف.',
    micError: 'لا يمكن الوصول إلى الميكروفون.',
    experts: 'الخبراء',
    chooseSpecialist: 'اختر خبيرًا متخصصًا لمتابعة اكتشاف الذات:',
    back: 'العودة إلى المحادثات',
    temporary: 'يتم حفظ المحادثات في هذا المتصفح.',
    collapse: 'طي لوحة المحادثات',
    expand: 'فتح لوحة المحادثات',
    externalAiConsent: 'أوافق على إرسال هذه الرسالة ومقدار محدود من النصوص الحديثة ذات الصلة من المحادثة إلى مزوّد ذكاء اصطناعي خارجي. هذا المسار مخصص للنصوص المؤهلة غير الحساسة فقط؛ يُرجى عدم تضمين معلومات تعريفية أو حساسة أو متعلقة بمن هم دون 18 عاماً أو مرفقات.',
    consentAuditLoading: 'جارٍ التحقق من حالة سجل الموافقة...',
    consentAuditDisabled: 'تسجيل الموافقة الدائم غير مفعّل هنا؛ المعالجة الخارجية غير متاحة.',
    consentAuditNoEvents: 'لم يُسجّل أي حدث موافقة بعد. الموافقة مطلوبة بشكل مستقل لكل رسالة.',
    consentAuditGranted: 'تنطبق أحدث موافقة على تلك الرسالة فقط ولا تنتقل إلى الرسائل التالية.',
    consentAuditRevoked: 'تم تسجيل إلغاء أحدث موافقة. تظل كل رسالة جديدة بحاجة إلى موافقة منفصلة.',
    consentAuditError: 'حالة سجل الموافقة غير متاحة؛ ستظل المعالجة الخارجية معطّلة.',
    revokeConsent: 'تسجيل إلغاء الموافقة السابقة',
  },
  zh: {

    search: '搜索对话',


    general: 'Dana',
    generalRole: '通用顾问，解答一般问题',
    male: 'Arman',
    maleRole: '企业顾问与业务增长指导',
    female: 'Mana',
    femaleRole: '个人认知、兴趣与能力发展顾问',
    emptyList: '还没有对话。',
    emptyChat: '输入消息，开始对话。',
    identityFirstNamePrompt: '开始对话前，请先告诉我您的名字；我稍后会单独询问您的姓氏。',
    identityLastNamePrompt: '谢谢您。请再告诉我您的姓氏。',
    identityFirstNameInput: '请输入您的名字...',
    identityLastNameInput: '请输入您的姓氏...',
    identityInvalidFirstName: '这看起来不像姓名，请只填写您的名字。',
    identityInvalidLastName: '这看起来不像姓氏，请只填写您的姓氏。',
    identityComplete: '谢谢，您的账户信息已成功保存。现在有什么可以帮您？',
    identityCompleteWithPending: '谢谢，您的账户信息已保存。现在可以发送您之前的请求。',
    select: '选择一个对话或创建新对话。',
    placeholder: '输入消息...',
    send: '发送',
    attach: '添加文件',
    voice: '录制语音',
    stop: '停止录音',
    seconds: '秒',
    brandMark: 'T',
    typing: '正在输入...',
    listen: '收听回答',
    stopSpeech: '停止播放',
    speechUnavailable: '语音播放暂不可用。',
    you: '你',
    archive: '归档对话',
    restore: '恢复对话',
    online: '随时为你提供帮助',
    error: '发送失败，请重试。',
    fileError: '文件上传失败。',
    micError: '无法访问麦克风。',
    experts: '专家',
    chooseSpecialist: '请选择一位个人探索专家继续对话：',
    back: '返回对话列表',
    temporary: '对话记录保存在当前浏览器中。',
    collapse: '收起聊天面板',
    expand: '展开聊天面板',
    externalAiConsent: '我同意将当前消息及少量相关的近期对话文本发送给外部 AI 服务商。此路径仅适用于符合条件的非敏感文本；请勿包含身份信息、敏感信息、未满 18 岁者的信息或附件。',
    consentAuditLoading: '正在检查同意审计状态...',
    consentAuditDisabled: '当前环境未启用持久化同意审计；外部处理不可用。',
    consentAuditNoEvents: '尚无同意记录。每条消息都需要单独授权。',
    consentAuditGranted: '最近一次授权仅适用于当条消息，不会延续到后续消息。',
    consentAuditRevoked: '最近一次授权已记录撤销。每条新消息仍需单独授权。',
    consentAuditError: '无法获取同意审计状态；外部处理将保持禁用。',
    revokeConsent: '记录撤销此前的授权',
  },
} as const;

function identityPrompt(locale: Locale, field: IdentityField) {
  const copy = COPY[locale] ?? COPY.fa;
  return field === 'firstName'
    ? copy.identityFirstNamePrompt
    : copy.identityLastNamePrompt;
}

const EXPERTS: { id: ExpertId; name: keyof typeof COPY.fa; role: keyof typeof COPY.fa }[] = [
  { id: 'general', name: 'general', role: 'generalRole' },
  { id: 'discovery-male', name: 'male', role: 'maleRole' },
  { id: 'discovery-female', name: 'female', role: 'femaleRole' },
];

function makeId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function ExpertAvatar({ expertId }: { expertId: ExpertId }) {
  const female = expertId === 'discovery-female';
  const general = expertId === 'general';

  return (
    <span className={`tk-inbox__avatar tk-inbox__avatar--${expertId}`} aria-hidden="true">
      {general ? (
        <span className="tk-inbox__avatar-fallback">{String.fromCharCode(1583)}</span>
      ) : (
        <img
          className="tk-inbox__avatar-image"
          src={female ? '/images/tookepa-assistant-female.png' : '/images/tookepa-assistant-male.png'}
          alt=""
        />
      )}
    </span>
  );
}

function formatTime(timestamp: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

function mergeThreadsByContact(threads: Thread[]): Thread[] {
  const groups = new Map<ExpertId, Thread[]>();

  for (const thread of threads) {
    const contactId = thread.selectedExpertId ?? thread.expertId;
    const group = groups.get(contactId) ?? [];
    group.push(thread);
    groups.set(contactId, group);
  }

  return Array.from(groups.entries())
    .map(([contactId, group]) => {
      const ordered = [...group].sort((a, b) => b.updatedAt - a.updatedAt);
      const primary = ordered[0];
      const messages = new Map<string, Message>();

      for (const thread of group) {
        for (const message of thread.messages) {
          const previous = messages.get(message.id);
          if (!previous || message.createdAt >= previous.createdAt) {
            messages.set(message.id, message);
          }
        }
      }

      return {
        ...primary,
        selectedExpertId: contactId,
        messages: Array.from(messages.values()).sort(
          (a, b) => a.createdAt - b.createdAt,
        ),
        updatedAt: Math.max(...group.map((thread) => thread.updatedAt)),
        archived: false,
      };
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function MessagesWorkspace() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale as Locale] ?? COPY.fa;

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showExperts, setShowExperts] = useState(true);
  const [isCompact, setIsCompact] = useState(false);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [historyReady, setHistoryReady] = useState(false);
  const [draft, setDraft] = useState('');
  const [externalAiConsent, setExternalAiConsent] = useState(false);
  const [consentAuditStatus, setConsentAuditStatus] = useState<ConsentAuditStatus | null>(null);
  const [consentAuditBusy, setConsentAuditBusy] = useState(false);
  const [consentAuditError, setConsentAuditError] = useState('');
  const [showMemory, setShowMemory] = useState(false);
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState('');
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [identityField, setIdentityField] = useState<IdentityField | null>(null);
  const [identityChecking, setIdentityChecking] = useState(false);
  const [identityReady, setIdentityReady] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const speechAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechUrlRef = useRef<string | null>(null);
  const speechRequestRef = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const refreshConsentAuditStatus = useCallback(async () => {
    try {
      const status = await apiFetch<ConsentAuditStatus>('/assistant/consent/status');
      setConsentAuditStatus(status);
      setConsentAuditError('');
    } catch {
      setConsentAuditStatus(null);
      setConsentAuditError(copy.consentAuditError);
    }
  }, [copy.consentAuditError]);

  useEffect(() => {
    void refreshConsentAuditStatus();
  }, [refreshConsentAuditStatus]);

  const activeThread = threads.find((thread) => thread.id === activeId) ?? null;
  const activeExpert = EXPERTS.find((expert) => expert.id === activeThread?.expertId) ?? EXPERTS[0];

  const visibleThreads = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const sortedThreads = threads
      .filter((thread) => thread.archived === showArchived)
      .filter((thread) => {
        if (!query) return true;
        const expert = EXPERTS.find((item) => item.id === thread.expertId) ?? EXPERTS[0];
        const name = String(copy[expert.name]);
        const last = thread.messages.at(-1)?.content ?? '';
        return `${name} ${last}`.toLocaleLowerCase().includes(query);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const uniqueContacts = new Map<ExpertId, Thread>();
    for (const thread of sortedThreads) {
      if (!uniqueContacts.has(thread.expertId)) {
        uniqueContacts.set(thread.expertId, thread);
      }
    }

    return Array.from(uniqueContacts.values()).slice(0, 3);
  }, [threads, showArchived, search, copy]);

  useEffect(() => () => {
    speechRequestRef.current += 1;
    speechAudioRef.current?.pause();
    speechAudioRef.current = null;
    if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
    speechUrlRef.current = null;
  }, []);

  useEffect(() => {
    const user = getUser();

    if (!user?.id) {
      setHistoryReady(true);
      return;
    }

    const key = `tookepa.messages.v1:${user.id}`;
    setStorageKey(key);

    try {
      const raw = window.localStorage.getItem(key);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          setThreads(parsed as Thread[]);
        }
      }
    } catch {
      window.localStorage.removeItem(key);
    }

    setHistoryReady(true);
  }, []);

  useEffect(() => {
    if (!historyReady || !storageKey) return;

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(threads));
    } catch {
      setError(copy.error);
    }
  }, [threads, historyReady, storageKey]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeThread?.messages, sending]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setRecordingSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    const merged = mergeThreadsByContact(threads);

    if (merged.length !== threads.length) {
      const activeThread = threads.find((thread) => thread.id === activeId);
      const activeContact = activeThread
        ? activeThread.selectedExpertId ?? activeThread.expertId
        : null;
      const mergedActive = activeContact
        ? merged.find(
            (thread) =>
              (thread.selectedExpertId ?? thread.expertId) === activeContact,
          )
        : null;

      setThreads(merged);

      if (mergedActive) {
        setActiveId(mergedActive.id);
        setShowArchived(false);
      }
    }
  }, [threads, activeId]);

  useEffect(() => {
    if (!activeId) {
      setIdentityField(null);
      setIdentityReady(false);
      setIdentityChecking(false);
      return;
    }

    let current = true;
    setIdentityChecking(true);
    setIdentityReady(false);
    setError('');

    apiFetch<UserProfileResponse>('/users/me')
      .then(({ user, identityStatus }) => {
        if (!current) return;
        saveUser(user);
        const field: IdentityField | null = identityStatus.missingFields[0] ?? null;

        setIdentityField(field);
        setIdentityReady(true);

        if (field) {
          setThreads((currentThreads) =>
            currentThreads.map((thread) => {
              if (thread.id !== activeId) return thread;
              const lastMessage = thread.messages.at(-1);
              if (
                lastMessage?.role === 'assistant' &&
                lastMessage.identityField === field
              ) {
                return thread;
              }

              return {
                ...thread,
                messages: [
                  ...thread.messages,
                  {
                    id: makeId(),
                    role: 'assistant',
                    content: identityPrompt(locale, field),
                    identityField: field,
                    createdAt: Date.now(),
                  },
                ],
                updatedAt: Date.now(),
              };
            }),
          );
        }
      })
      .catch(() => {
        if (current) setError(copy.error);
      })
      .finally(() => {
        if (current) setIdentityChecking(false);
      });

    return () => {
      current = false;
    };
  }, [activeId, locale, copy]);

  function startConversation(expertId: ExpertId) {
    const merged = mergeThreadsByContact(threads);
    const existingThread = merged.find(
      (thread) =>
        (thread.selectedExpertId ?? thread.expertId) === expertId,
    );

    if (existingThread) {
      setThreads(merged);
      setActiveId(existingThread.id);
      setShowArchived(false);
      setShowExperts(false);
      setDraft('');
      setExternalAiConsent(false);
      setError('');
      return;
    }

    const thread: Thread = {
      id: makeId(),
      expertId,
      selectedExpertId: expertId,
      messages: [],
      updatedAt: Date.now(),
      archived: false,
    };

    setThreads((current) => mergeThreadsByContact([thread, ...current]));
    setActiveId(thread.id);
    setShowArchived(false);
    setShowExperts(false);
    setDraft('');
    setExternalAiConsent(false);
    setError('');
  }

  function updateThread(threadId: string, updater: (thread: Thread) => Thread) {
    setThreads((current) => current.map((thread) => thread.id === threadId ? updater(thread) : thread));
  }

  function toggleArchive(thread: Thread) {
    updateThread(thread.id, (current) => ({ ...current, archived: !current.archived }));
    setActiveId(null);
    setDraft('');
  }

  function chooseSpecialist(threadId: string, expertId: ExpertId) {
    if (expertId === 'general') return;

    updateThread(threadId, (current) => ({
      ...current,
      expertId,
      selectedExpertId: expertId,
      updatedAt: Date.now(),
    }));
    setError('');
  }

  async function uploadFile(file: File, conversationId: string): Promise<UploadedAttachment> {
    const data = new FormData();
    data.append('file', file);
    data.append('conversationId', conversationId);
    return apiFetch<UploadedAttachment>('/assistant/attachments', {
      method: 'POST',
      body: data,
    });
  }

  async function openAttachment(attachment: Attachment, conversationId: string) {
    const popup = window.open('about:blank', '_blank');
    if (!popup) {
      setError(copy.fileError);
      return;
    }
    try {
      const headers: Record<string, string> = {
        'X-Assistant-Conversation-Id': conversationId,
      };
      const authToken = getToken();
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const response = await fetch(`${API_URL}${attachment.url}`, { headers });
      if (response.status === 401) {
        window.dispatchEvent(new Event('tookepa-auth-required'));
      }
      if (!response.ok) throw new Error('ASSISTANT_ATTACHMENT_DOWNLOAD_FAILED');
      const objectUrl = URL.createObjectURL(await response.blob());
      popup.location.href = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch {
      popup.close();
      setError(copy.fileError);
    }
  }

  function handleAttachmentOpen(attachment: Attachment) {
    const conversationId = activeThread?.conversationId;
    if (!conversationId) {
      setError(copy.fileError);
      return;
    }
    void openAttachment(attachment, conversationId);
  }

  async function playAssistantSpeech(message: Message) {
    if (!ASSISTANT_TTS_UI_ENABLED || message.role !== 'assistant' || !message.content.trim()) return;
    if (speakingMessageId === message.id && speechAudioRef.current) {
      speechAudioRef.current.pause();
      speechAudioRef.current = null;
      if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
      speechUrlRef.current = null;
      speechRequestRef.current += 1;
      setSpeakingMessageId(null);
      return;
    }

    speechAudioRef.current?.pause();
    if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
    speechAudioRef.current = null;
    speechUrlRef.current = null;
    const requestId = ++speechRequestRef.current;
    setSpeakingMessageId(message.id);
    setError('');

    try {
      const blob = await apiFetchBlob('/assistant/speech', {
        method: 'POST',
        body: JSON.stringify({ text: message.content, locale }),
      });
      if (requestId !== speechRequestRef.current) return;
      const objectUrl = URL.createObjectURL(blob);
      speechUrlRef.current = objectUrl;
      const audio = new Audio(objectUrl);
      speechAudioRef.current = audio;
      audio.onended = () => {
        if (speechUrlRef.current === objectUrl) URL.revokeObjectURL(objectUrl);
        if (speechUrlRef.current === objectUrl) speechUrlRef.current = null;
        if (speechAudioRef.current === audio) speechAudioRef.current = null;
        setSpeakingMessageId(null);
      };
      audio.onerror = () => {
        if (speechUrlRef.current === objectUrl) URL.revokeObjectURL(objectUrl);
        if (speechUrlRef.current === objectUrl) speechUrlRef.current = null;
        if (speechAudioRef.current === audio) speechAudioRef.current = null;
        setSpeakingMessageId(null);
        setError(copy.speechUnavailable);
      };
      await audio.play();
    } catch {
      if (requestId === speechRequestRef.current) {
        speechAudioRef.current?.pause();
        speechAudioRef.current = null;
        if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
        speechUrlRef.current = null;
        setSpeakingMessageId(null);
        setError(copy.speechUnavailable);
      }
    }
  }

  function appendAssistantMessage(
    threadId: string,
    content: string,
    field?: IdentityField,
  ) {
    updateThread(threadId, (current) => ({
      ...current,
      messages: [
        ...current.messages,
        {
          id: makeId(),
          role: 'assistant',
          content,
          ...(field ? { identityField: field } : {}),
          createdAt: Date.now(),
        },
      ],
      updatedAt: Date.now(),
    }));
  }

  async function revokeConsent() {
    if (
      !consentAuditStatus?.auditEnabled ||
      consentAuditStatus.lastEvent?.decision !== 'GRANTED' ||
      consentAuditBusy
    ) return;

    setConsentAuditBusy(true);
    setConsentAuditError('');
    try {
      await apiFetch('/assistant/consent/revoke', {
        method: 'POST',
        body: JSON.stringify({ locale }),
      });
      setExternalAiConsent(false);
      await refreshConsentAuditStatus();
    } catch {
      setConsentAuditError(copy.consentAuditError);
    } finally {
      setConsentAuditBusy(false);
    }
  }

  async function sendMessage(text: string, files: File[] = []) {
    const message = text.trim();
    const thread = activeThread;
    if (!thread || (!message && files.length === 0) || sending || !identityReady) return;

    if (identityField) {
      if (!message || files.length > 0) return;
      setSending(true);
      setError('');

      const userMessage: Message = {
        id: makeId(),
        role: 'user',
        content: message,
        createdAt: Date.now(),
      };
      updateThread(thread.id, (current) => ({
        ...current,
        messages: [...current.messages, userMessage],
        updatedAt: Date.now(),
      }));
      setDraft('');

      try {
        const response = await apiFetch<IdentityAnswerResponse>(
          '/users/me/identity-answer',
          {
            method: 'POST',
            body: JSON.stringify({
              field: identityField,
              answer: message,
              context: {
                locale,
                turns: thread.messages.slice(-8).map(({ role, content }) => ({ role, content })),
              },
            }),
          },
        );
        saveUser(response.user);
        const nextField = response.missingFields[0] ?? null;
        setIdentityField(nextField);

        if (nextField) {
          appendAssistantMessage(thread.id, identityPrompt(locale, nextField), nextField);
        } else {
          appendAssistantMessage(
            thread.id,
            pendingMessage
              ? copy.identityCompleteWithPending
              : copy.identityComplete,
          );
          if (pendingMessage) {
            setDraft(pendingMessage);
            setPendingMessage(null);
          }
        }
      } catch (requestError) {
        if (
          requestError instanceof ApiError &&
          requestError.status === 400 &&
          (requestError.body?.code === 'USER_IDENTITY_ANSWER_INVALID' ||
            requestError.body?.message === 'USER_IDENTITY_ANSWER_INVALID')
        ) {
          appendAssistantMessage(
            thread.id,
            identityField === 'firstName'
              ? copy.identityInvalidFirstName
              : copy.identityInvalidLastName,
            identityField,
          );
        } else {
          setError(copy.error);
          setDraft(message);
        }
      } finally {
        setSending(false);
      }
      return;
    }

    setSending(true);
    setError('');

    let displayedMessageId: string | null = null;
    try {
      const conversationId = thread.conversationId ?? makeId();
      if (!thread.conversationId) {
        updateThread(thread.id, (current) => ({ ...current, conversationId }));
      }
      const uploadedAttachments: UploadedAttachment[] = [];
      for (const file of files) uploadedAttachments.push(await uploadFile(file, conversationId));
      const attachments: Attachment[] = uploadedAttachments.map((uploaded) => ({
        id: uploaded.id,
        name: uploaded.name,
        mimeType: uploaded.mimeType,
        size: uploaded.size,
        kind: uploaded.kind,
        url: uploaded.url,
      }));

      const userMessage: Message = {
        id: makeId(),
        role: 'user',
        content: message,
        attachments,
        createdAt: Date.now(),
      };
      displayedMessageId = userMessage.id;

      updateThread(thread.id, (current) => ({
        ...current,
        messages: [...current.messages, userMessage],
        updatedAt: Date.now(),
      }));
      setDraft('');

      await new Promise((resolve) => window.setTimeout(resolve, 750));

      const response = await apiFetch<AssistantResponse>('/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          locale,
          expertId: thread.selectedExpertId,
          conversationId,
          attachmentIds: attachments.map((attachment) => attachment.id),
          externalAiConsent,
        }),
      });
      void refreshConsentAuditStatus();

      const assistantMessage: Message = {
        id: makeId(),
        role: 'assistant',
        content: response.assistantMessage,
        expertId: response.expertId,
        availableExperts: response.availableExperts,
        createdAt: Date.now(),
      };

      updateThread(thread.id, (current) => ({
        ...current,
        conversationId: response.conversationId,
        expertId: response.expertId,
        selectedExpertId: current.selectedExpertId,
        messages: [...current.messages, assistantMessage],
        updatedAt: Date.now(),
      }));
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 428 &&
        requestError.body?.code === 'IDENTITY_PROFILE_INCOMPLETE'
      ) {
        const fields = Array.isArray(requestError.body.missingFields)
          ? requestError.body.missingFields.filter(
              (field): field is IdentityField =>
                field === 'firstName' || field === 'lastName',
            )
          : [];
        const nextField = fields[0] ?? null;
        if (nextField) {
          if (displayedMessageId) {
            updateThread(thread.id, (current) => ({
              ...current,
              messages: current.messages.filter(
                (item) => item.id !== displayedMessageId,
              ),
            }));
          }
          setPendingMessage(message || null);
          setDraft('');
          setIdentityField(nextField);
          setIdentityReady(true);
          appendAssistantMessage(thread.id, identityPrompt(locale, nextField), nextField);
          if (files.length > 0) setError(copy.fileError);
          return;
        }
      }

      setError(files.length ? copy.fileError : copy.error);
      if (message) setDraft(message);
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length) void sendMessage(draft, files);
  }

  async function startRecording() {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error('MIC_NOT_SUPPORTED');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
        setRecordingSeconds(0);
        if (blob.size) {
          const file = new File([blob], `tookepa-voice-${Date.now()}.webm`, { type: blob.type });
          void sendMessage('', [file]);
        }
      };
      recorder.start();
      setRecording(true);
      setRecordingSeconds(0);
    } catch {
      setError(copy.micError);
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }

  function expertName(expertId: ExpertId) {
    const expert = EXPERTS.find((item) => item.id === expertId) ?? EXPERTS[0];
    return String(copy[expert.name]);
  }

  function expertRole(expertId: ExpertId) {
    const expert = EXPERTS.find((item) => item.id === expertId) ?? EXPERTS[0];
    return String(copy[expert.role]);
  }

  const mobileChatOpen = Boolean(activeThread);

  return (
    <>
    <section className={`tk-inbox${isCompact ? ' tk-inbox--compact' : ''}`} dir={direction}>
      <button
        type="button"
        className="tk-inbox__collapse-toggle"
        aria-label={isCompact ? copy.expand : copy.collapse}
        title={isCompact ? copy.expand : copy.collapse}
        aria-expanded={!isCompact}
        onClick={() => setIsCompact((compact) => !compact)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={isCompact ? 'm9 18 6-6-6-6' : 'm15 18-6-6 6-6'}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <aside className={`tk-inbox__sidebar${mobileChatOpen ? ' tk-inbox__sidebar--mobile-hidden' : ''}`}>


        <label className="tk-inbox__search">
          <span aria-hidden="true">⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.search} />
        </label>

        <div className="tk-inbox__compact-contacts" aria-label={copy.experts}>
          {EXPERTS.map((expert) => (
            <button
              type="button"
              key={expert.id}
              aria-label={String(copy[expert.name])}
              title={String(copy[expert.name])}
              onClick={() => startConversation(expert.id)}
            >
              <ExpertAvatar expertId={expert.id} />
            </button>
          ))}
        </div>





        {showExperts && (
          <div className="tk-inbox__expert-picker">
            {EXPERTS.map((expert) => (
              <button type="button" key={expert.id} onClick={() => startConversation(expert.id)}>
                <ExpertAvatar expertId={expert.id} />
                <span><strong>{copy[expert.name]}</strong><small>{copy[expert.role]}</small></span>
              </button>
            ))}
          </div>
        )}

        <div className="tk-inbox__thread-list">
          {visibleThreads.length === 0 && !showExperts && (
            <p className="tk-inbox__list-empty">{threads.length === 0 ? copy.emptyList : copy.emptyList}</p>
          )}
          {visibleThreads
            .filter((thread, index, list) => {
              const expertId = thread.selectedExpertId ?? thread.expertId;
              return list.findIndex(
                (item) => (item.selectedExpertId ?? item.expertId) === expertId,
              ) === index;
            })
            .slice(0, 3)
            .map((thread) => {
            const lastMessage = thread.messages.at(-1);
            return (
              <button
                type="button"
                key={thread.id}
                className={`tk-inbox__thread${activeId === thread.id ? ' is-active' : ''}`}
                onClick={() => { setActiveId(thread.id); setShowExperts(false); setError(''); }}
              >
                <ExpertAvatar expertId={thread.expertId} />
                <span className="tk-inbox__thread-copy">
                  <strong>{expertName(thread.expertId)}</strong>
                  <small>{lastMessage?.content || copy.emptyChat}</small>
                </span>
                <span className="tk-inbox__thread-meta">
                  {formatTime(thread.updatedAt, locale as Locale)}
                </span>
              </button>
            );
          })}
        </div>

      </aside>

      <main className={`tk-inbox__conversation${mobileChatOpen ? ' tk-inbox__conversation--mobile-open' : ''}`}>
        {activeThread ? (
          <>
            <header className="tk-inbox__chat-head">
              <button type="button" className="tk-inbox__back" onClick={() => { setActiveId(null); setShowExperts(true); }}>{copy.back}</button>
              <ExpertAvatar expertId={activeThread.expertId} />
              <span><strong>{expertName(activeThread.expertId)}</strong><small>{expertRole(activeThread.expertId)} · {copy.online}</small></span>
              <button type="button" className="tk-inbox__archive" onClick={() => toggleArchive(activeThread)}>
                {activeThread.archived ? copy.restore : copy.archive}
              </button>
              {USER_MEMORY_UI_ENABLED && (
                <button
                  type="button"
                  className="tk-inbox__memory"
                  onClick={() => setShowMemory(true)}
                >
                  {memoryButtonLabel(locale)}
                </button>
              )}
            </header>

            <div className="tk-inbox__messages" ref={scrollRef} aria-live="polite">
              {activeThread.messages.length === 0 && <p className="tk-inbox__chat-empty">{copy.emptyChat}</p>}
              {activeThread.messages.map((message) => (
                <article key={message.id} className={`tk-inbox__bubble tk-inbox__bubble--${message.role}`}>
                  {message.content && <p>{message.content}</p>}
                  {message.role === 'assistant' && message.content && ASSISTANT_TTS_UI_ENABLED && (
                    <button
                      type="button"
                      className="tk-inbox__attachment"
                      aria-label={speakingMessageId === message.id ? copy.stopSpeech : copy.listen}
                      onClick={() => void playAssistantSpeech(message)}
                    >
                      {speakingMessageId === message.id ? copy.stopSpeech : copy.listen}
                    </button>
                  )}
                  {message.attachments?.map((attachment) => (
                    <button
                      key={attachment.id}
                      type="button"
                      onClick={() => handleAttachmentOpen(attachment)}
                      className="tk-inbox__attachment"
                    >
                      {attachment.name}
                    </button>
                  ))}
                  {message.availableExperts && message.availableExperts.length > 0 && (
                    <div className="tk-inbox__expert-picker">
                      <h2>{copy.chooseSpecialist}</h2>
                      {message.availableExperts.map((expertId) => (
                        <button
                          type="button"
                          key={expertId}
                          onClick={() => chooseSpecialist(activeThread.id, expertId)}
                        >
                          <ExpertAvatar expertId={expertId} />
                          <span>
                            <strong>{expertName(expertId)}</strong>
                            <small>{expertRole(expertId)}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  <small>{message.role === 'user' ? copy.you : expertName(message.expertId ?? activeThread.expertId)} · {formatTime(message.createdAt, locale as Locale)}</small>
                </article>
              ))}
              {sending && <div className="tk-inbox__typing"><i /><i /><i />{copy.typing}</div>}
              {error && <p className="tk-inbox__error" role="alert">{error}</p>}
            </div>

            <form className="tk-inbox__composer" onSubmit={submit}>
              {(activeThread.selectedExpertId ?? activeThread.expertId) === 'general' && (
                <>
                  <label className="tk-inbox__consent">
                    <input
                      type="checkbox"
                      checked={externalAiConsent}
                      onChange={(event) => setExternalAiConsent(event.target.checked)}
                      disabled={sending || recording || identityChecking || Boolean(identityField) || consentAuditStatus?.auditEnabled !== true}
                    />
                    <span>{copy.externalAiConsent}</span>
                  </label>
                  <div className="tk-inbox__consent-audit" aria-live="polite">
                    {!consentAuditStatus ? (
                      <small>{consentAuditError || copy.consentAuditLoading}</small>
                    ) : !consentAuditStatus.auditEnabled ? (
                      <small>{copy.consentAuditDisabled}</small>
                    ) : consentAuditStatus.lastEvent?.decision === 'GRANTED' ? (
                      <>
                        <small>{copy.consentAuditGranted}</small>
                        <button type="button" onClick={() => void revokeConsent()} disabled={consentAuditBusy || sending}>
                          {copy.revokeConsent}
                        </button>
                      </>
                    ) : consentAuditStatus.lastEvent?.decision === 'REVOKED' ? (
                      <small>{copy.consentAuditRevoked}</small>
                    ) : (
                      <small>{copy.consentAuditNoEvents}</small>
                    )}
                    {consentAuditError && consentAuditStatus?.auditEnabled && (
                      <small role="alert">{consentAuditError}</small>
                    )}
                  </div>
                </>
              )}
              <input ref={fileRef} type="file" hidden multiple accept=".pdf,.txt,.csv,.docx,.xlsx,.jpg,.jpeg,.png,.webp,audio/*" onChange={selectFiles} />
              <button type="button" aria-label={copy.attach} title={copy.attach} disabled={sending || recording || identityChecking || !identityReady || Boolean(identityField)} onClick={() => fileRef.current?.click()}>＋</button>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={identityField === 'firstName' ? copy.identityFirstNameInput : identityField === 'lastName' ? copy.identityLastNameInput : copy.placeholder} aria-label={copy.placeholder} rows={1} maxLength={5000} disabled={sending || recording || identityChecking || !identityReady} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
              {recording ? (
                <button type="button" className="is-recording" onClick={stopRecording} aria-label={copy.stop}>{recordingSeconds} {copy.seconds}</button>
              ) : draft.trim() ? (
                <button type="submit" disabled={sending || identityChecking || !identityReady} aria-label={copy.send}>➤</button>
              ) : (
                <button type="button" disabled={sending || identityChecking || !identityReady || Boolean(identityField)} aria-label={copy.voice} title={copy.voice} onClick={() => void startRecording()}>●</button>
              )}
            </form>
          </>
        ) : (
          <div className="tk-inbox__welcome">
            <div className="tk-inbox__welcome-mark">{copy.brandMark}</div>
            {EXPERTS.map((expert) => (
              <button type="button" key={expert.id} onClick={() => startConversation(expert.id)}>
                <ExpertAvatar expertId={expert.id} />
                <span><strong>{copy[expert.name]}</strong><small>{copy[expert.role]}</small></span>
              </button>
            ))}
          </div>
        )}
      </main>
    </section>
    {showMemory && (
      <UserMemoryPanel
        locale={locale}
        direction={direction}
        onClose={() => setShowMemory(false)}
      />
    )}
  </>
  );
}