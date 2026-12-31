'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ChangeEvent,
} from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { apiFetch } from '@/lib/api';
import { getToken } from '@/lib/auth';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type ExpertId = 'general' | 'discovery-male' | 'discovery-female';
type View = 'experts' | 'chat';

interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'audio' | 'file';
  url: string;
  accessToken: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  expertId?: ExpertId;
  attachments?: Attachment[];
}

interface AssistantResponse {
  conversationId: string;
  route: 'GENERAL' | 'DISCOVERY' | 'CLARIFY';
  expertId: ExpertId;
  expert: string;
  assistantMessage: string;
  availableExperts?: ExpertId[];
  attachments: Array<Omit<Attachment, 'accessToken'>>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';

const COPY = {
  fa: {
    audio: 'پیام صوتی',
    generalRole: 'کارشناس عمومی',
    open: 'باز کردن گفت‌وگو',
    close: 'بستن',
    title: 'گفت‌وگوی توکپا',
    choose: 'با کدام کارشناس گفت‌وگو می‌کنی؟',
    chooseHint: 'کارشناس متناسب با موضوعت را انتخاب کن.',
    maleName: 'آرمان',
    maleRole: 'کارشناس آقا',
    maleSpecialty: 'استعدادشناسی و مسیر تحصیلی و شغلی',
    femaleName: 'نیلوفر',
    femaleRole: 'کارشناس خانم',
    femaleSpecialty: 'شناخت فردی، علایق و توانمندی‌ها',
    generalName: 'کارشناس عمومی توکپا',
    generalSpecialty: 'سؤالات عمومی سایت، خدمات و راهنمایی',
    online: 'آماده پاسخ‌گویی',
    back: 'کارشناسان',
    newChat: 'گفت‌وگوی تازه',
    placeholder: 'پیامت را بنویس...',
    send: 'ارسال',
    attach: 'ارسال فایل',
    voice: 'ضبط پیام صوتی',
    stop: 'پایان ضبط و ارسال',
    recording: 'در حال ضبط',
    typing: 'در حال نوشتن...',
    you: 'شما',
    error: 'ارسال پیام انجام نشد. دوباره تلاش کن.',
    fileError: 'بارگذاری فایل انجام نشد یا نوع فایل پشتیبانی نمی‌شود.',
    micError: 'دسترسی به میکروفون ممکن نیست. مجوز مرورگر را بررسی کن.',
    chooseSpecialist: 'برای ادامه، یکی از کارشناسان تخصصی را انتخاب کن:',
    file: 'پیوست',
    empty: 'گفت‌وگو را با نوشتن پیام آغاز کن.',
    remove: 'حذف',
    externalAiConsent: 'با ارسال پیام فعلی و بخش محدودی از پیام‌های مرتبط اخیر همین گفت‌وگو به ارائه‌دهنده بیرونی هوش مصنوعی موافقم. این مسیر فقط برای متن‌های غیرحساسِ واجد شرایط است؛ اطلاعات هویتی، حساس، مربوط به افراد زیر ۱۸ سال یا پیوست‌ها را وارد نکن.',
  },
  en: {
    audio: 'Voice message',
    generalRole: 'General expert',
    open: 'Open conversation',
    close: 'Close',
    title: 'Tookepa Chat',
    choose: 'Who would you like to talk to?',
    chooseHint: 'Choose the expert best suited to your topic.',
    maleName: 'Arman',
    maleRole: 'Male expert',
    maleSpecialty: 'Talent discovery and education/career paths',
    femaleName: 'Niloufar',
    femaleRole: 'Female expert',
    femaleSpecialty: 'Personal discovery, interests, and strengths',
    generalName: 'Tookepa General Expert',
    generalSpecialty: 'Website, services, and general questions',
    online: 'Ready to help',
    back: 'Experts',
    newChat: 'New conversation',
    placeholder: 'Write a message...',
    send: 'Send',
    attach: 'Attach a file',
    voice: 'Record a voice message',
    stop: 'Stop and send recording',
    recording: 'Recording',
    typing: 'Typing...',
    you: 'You',
    error: 'Message could not be sent. Please try again.',
    fileError: 'Upload failed or this file type is not supported.',
    micError: 'Microphone access is unavailable. Check browser permissions.',
    chooseSpecialist: 'Choose a specialist to continue:',
    file: 'Attachment',
    empty: 'Start the conversation by writing a message.',
    remove: 'Remove',
    externalAiConsent: 'I consent to sending this message and a limited amount of relevant recent chat text to an external AI provider. This route is only for eligible non-sensitive text; do not include identifying, sensitive, under-18-related information, or attachments.',
  },
  ar: {
    audio: 'رسالة صوتية',
    generalRole: 'خبير عام',
    open: 'فتح المحادثة',
    close: 'إغلاق',
    title: 'محادثة توكپا',
    choose: 'مع من تود التحدث؟',
    chooseHint: 'اختر الخبير الأنسب لموضوعك.',
    maleName: 'أرمان',
    maleRole: 'خبير',
    maleSpecialty: 'اكتشاف المواهب والمسارات الدراسية والمهنية',
    femaleName: 'نیلوفر',
    femaleRole: 'خبيرة',
    femaleSpecialty: 'اكتشاف الذات والاهتمامات والقدرات',
    generalName: 'خبير توكپا العام',
    generalSpecialty: 'الموقع والخدمات والأسئلة العامة',
    online: 'جاهز للمساعدة',
    back: 'الخبراء',
    newChat: 'محادثة جديدة',
    placeholder: 'اكتب رسالتك...',
    send: 'إرسال',
    attach: 'إرفاق ملف',
    voice: 'تسجيل رسالة صوتية',
    stop: 'إيقاف وإرسال التسجيل',
    recording: 'جارٍ التسجيل',
    typing: 'يكتب الآن...',
    you: 'أنت',
    error: 'تعذر إرسال الرسالة. حاول مرة أخرى.',
    fileError: 'فشل رفع الملف أو نوعه غير مدعوم.',
    micError: 'لا يمكن الوصول إلى الميكروفون. تحقق من أذونات المتصفح.',
    chooseSpecialist: 'اختر متخصصاً للمتابعة:',
    file: 'مرفق',
    empty: 'ابدأ المحادثة بكتابة رسالة.',
    remove: 'حذف',
    externalAiConsent: 'أوافق على إرسال هذه الرسالة ومقدار محدود من النصوص الحديثة ذات الصلة من المحادثة إلى مزوّد ذكاء اصطناعي خارجي. هذا المسار مخصص للنصوص المؤهلة غير الحساسة فقط؛ يُرجى عدم تضمين معلومات تعريفية أو حساسة أو متعلقة بمن هم دون 18 عاماً أو مرفقات.',
  },
  zh: {
    audio: '语音消息',
    generalRole: '通用专家',
    open: '打开对话',
    close: '关闭',
    title: 'Tookepa 聊天',
    choose: '你想与哪位专家交流？',
    chooseHint: '选择最适合你问题的专家。',
    maleName: 'Arman',
    maleRole: '男专家',
    maleSpecialty: '人才探索与学习、职业方向',
    femaleName: 'Niloufar',
    femaleRole: '女专家',
    femaleSpecialty: '自我探索、兴趣与优势',
    generalName: 'Tookepa 通用专家',
    generalSpecialty: '网站、服务和一般问题',
    online: '随时为你提供帮助',
    back: '专家列表',
    newChat: '新对话',
    placeholder: '输入消息...',
    send: '发送',
    attach: '添加文件',
    voice: '录制语音',
    stop: '停止并发送',
    recording: '正在录音',
    typing: '正在输入...',
    you: '你',
    error: '发送失败，请重试。',
    fileError: '上传失败或不支持此文件类型。',
    micError: '无法访问麦克风，请检查浏览器权限。',
    chooseSpecialist: '请选择一位专家继续：',
    file: '附件',
    empty: '输入消息，开始对话。',
    remove: '删除',
    externalAiConsent: '我同意将当前消息及少量相关的近期对话文本发送给外部 AI 服务商。此路径仅适用于符合条件的非敏感文本；请勿包含身份信息、敏感信息、未满 18 岁者的信息或附件。',
  },
} as const;

const EXPERTS: {
  id: ExpertId;
  nameKey: 'maleName' | 'femaleName' | 'generalName';
  roleKey: 'maleRole' | 'femaleRole' | 'generalRole';
  specialtyKey: 'maleSpecialty' | 'femaleSpecialty' | 'generalSpecialty';
}[] = [
  {
    id: 'discovery-male',
    nameKey: 'maleName',
    roleKey: 'maleRole',
    specialtyKey: 'maleSpecialty',
  },
  {
    id: 'discovery-female',
    nameKey: 'femaleName',
    roleKey: 'femaleRole',
    specialtyKey: 'femaleSpecialty',
  },
  {
    id: 'general',
    nameKey: 'generalName',
    roleKey: 'generalRole',
    specialtyKey: 'generalSpecialty',
  },
];

function ExpertPortrait({ expertId }: { expertId: ExpertId }) {
  const isMale = expertId === 'discovery-male';
  const isFemale = expertId === 'discovery-female';

  return (
    <span className={`tk-ai-expert-portrait tk-ai-expert-portrait--${expertId}`}>
      <svg viewBox="0 0 72 72" role="img" aria-hidden="true">
        <circle cx="36" cy="36" r="36" fill={isMale ? '#e7e1f1' : isFemale ? '#f2e3ec' : '#e8e7f2'} />
        <path d="M12 72c2-15 11-23 24-23s22 8 24 23" fill={isMale ? '#39296a' : isFemale ? '#83205e' : '#514276'} />
        <path d="M25 42c0-8 4-13 11-13s11 5 11 13v8H25z" fill="#d99c78" />
        <ellipse cx="36" cy="29" rx="14" ry="17" fill="#e9b18e" />
        {isMale ? (
          <path d="M22 29c-2-14 5-22 16-22 12 0 17 9 13 24l-4-10c-7 2-14 1-20-3z" fill="#352a2a" />
        ) : isFemale ? (
          <path d="M20 33C16 9 27 5 37 5c14 0 20 12 14 31l-5-13c-7 3-15 2-22-2z" fill="#34272e" />
        ) : (
          <path d="M22 25c0-12 6-19 15-19 10 0 15 7 14 19l-4-7H27z" fill="#514276" />
        )}
        <circle cx="31" cy="30" r="1.5" fill="#39296a" />
        <circle cx="41" cy="30" r="1.5" fill="#39296a" />
        <path d="M32 38c2 2 6 2 8 0" stroke="#9b5b54" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function ChatIcon({
  type,
}: {
  type: 'back' | 'close' | 'send' | 'attach' | 'mic' | 'stop' | 'plus';
}) {
  const paths = {
    back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h12" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    attach: <path d="m21 11.5-8.5 8.5a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8" />,
    mic: <><rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /></>,
    stop: <rect x="5" y="5" width="14" height="14" rx="2" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[type]}
    </svg>
  );
}

function makeId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function wait(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export function FloatingAssistant() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale as Locale] ?? COPY.fa;

  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeAssistant = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => { setIsOpen(false); setIsClosing(false); }, 480);
  };
  const [view, setView] = useState<View>('experts');
  const [selectedExpertId, setSelectedExpertId] = useState<ExpertId>('general');
  const [activeExpertId, setActiveExpertId] = useState<ExpertId>('general');
  const [availableExperts, setAvailableExperts] = useState<ExpertId[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [externalAiConsent, setExternalAiConsent] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const activeExpert = EXPERTS.find((expert) => expert.id === activeExpertId) ?? EXPERTS[2];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAssistant();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isClosing]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, sending, availableExperts]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(
      () => setRecordingSeconds((seconds) => seconds + 1),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function startConversation(expertId: ExpertId) {
    setSelectedExpertId(expertId);
    setActiveExpertId(expertId);
    setAvailableExperts([]);
    setMessages([]);
    setConversationId(null);
    setDraft('');
    setExternalAiConsent(false);
    setError('');
    setView('chat');
  }

  function newConversation() {
    setMessages([]);
    setConversationId(null);
    setAvailableExperts([]);
    setDraft('');
    setExternalAiConsent(false);
    setError('');
    setView('experts');
  }

  async function uploadFile(file: File, uploadConversationId: string): Promise<Attachment> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('conversationId', uploadConversationId);

    return apiFetch<Attachment>('/assistant/attachments', {
      method: 'POST',
      body: formData,
    });
  }

  async function sendMessage(messageText: string, files: File[] = []) {
    const message = messageText.trim();
    if ((!message && files.length === 0) || sending) return;

    setSending(true);
    setError('');
    setAvailableExperts([]);

    try {
      const turnConversationId = conversationId ?? (files.length ? makeId() : null);
      if (files.length && turnConversationId) setConversationId(turnConversationId);
      const attachments: Attachment[] = [];
      for (const file of files) attachments.push(await uploadFile(file, turnConversationId!));

      setMessages((current) => [
        ...current,
        {
          id: makeId(),
          role: 'user',
          content: message,
          attachments,
        },
      ]);
      setDraft('');

      // Keep the typing state visible while the internal Tookepa route is processed.
      await wait(850);

      const response = await apiFetch<AssistantResponse>('/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          locale,
          expertId: selectedExpertId,
          ...(turnConversationId ? { conversationId: turnConversationId } : {}),
          attachmentIds: attachments.map((attachment) => attachment.id),
          attachmentTokens: Object.fromEntries(attachments.map((attachment) => [attachment.id, attachment.accessToken])),
          externalAiConsent,
        }),
      });

      setConversationId(response.conversationId);
      setActiveExpertId(response.expertId);
      setSelectedExpertId(response.expertId);
      setAvailableExperts(response.availableExperts ?? []);
      setMessages((current) => [
        ...current,
        {
          id: makeId(),
          role: 'assistant',
          content: response.assistantMessage,
          expertId: response.expertId,
        },
      ]);
    } catch {
      setError(files.length ? copy.fileError : copy.error);
      if (message) setDraft(message);
    } finally {
      setSending(false);
    }
  }

  function submitText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  function onFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    void sendMessage(draft, files);
  }

  async function startRecording() {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error('MIC_NOT_SUPPORTED');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : undefined;
      const recorder = preferredType
        ? new MediaRecorder(stream, { mimeType: preferredType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
        setRecordingSeconds(0);

        if (blob.size > 0) {
          const extension = blob.type.includes('ogg') ? 'ogg' : 'webm';
          const file = new File(
            [blob],
            `tookepa-voice-${Date.now()}.${extension}`,
            { type: blob.type || 'audio/webm' },
          );
          void sendMessage('', [file]);
        }
      };

      recorder.start();
      setRecordingSeconds(0);
      setRecording(true);
    } catch {
      setError(copy.micError);
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }

  const expertText = (expertId: ExpertId) => {
    const expert = EXPERTS.find((item) => item.id === expertId) ?? EXPERTS[2];
    return copy[expert.nameKey];
  };

  async function openAttachment(attachment: Attachment) {
    const popup = window.open('about:blank', '_blank');
    if (!popup) {
      setError(copy.fileError);
      return;
    }

    try {
      const headers: Record<string, string> = {
        'X-Assistant-Attachment-Token': attachment.accessToken,
        'X-Assistant-Conversation-Id': conversationId ?? '',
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

  return (
    <div className="tk-ai-assistant" dir={direction}>
      {isOpen && (
        <section
          className={"tk-ai-assistant__panel tk-ai-assistant__messenger " + (isClosing ? "tk-modal-panel-is-closing" : "tk-modal-panel-is-opening")}
          role="dialog"
          aria-modal="false"
          aria-labelledby="tk-ai-assistant-title"
        >
          <header className="tk-ai-assistant__header">
            {view === 'chat' ? (
              <ExpertPortrait expertId={activeExpertId} />
            ) : (
              <span className="tk-ai-assistant__brand-mark">{'T'}</span>
            )}
            <div className="tk-ai-assistant__identity">
              <strong id="tk-ai-assistant-title">
                {view === 'chat' ? expertText(activeExpertId) : copy.title}
              </strong>
              <span>{view === 'chat' ? copy.online : copy.chooseHint}</span>
            </div>
            <button
              type="button"
              className="tk-ai-assistant__icon-button"
              onClick={closeAssistant}
              aria-label={copy.close}
            >
              <ChatIcon type="close" />
            </button>
          </header>

          {view === 'experts' && (
            <div className="tk-ai-assistant__experts">
              <div className="tk-ai-assistant__experts-heading">
                <h3>{copy.choose}</h3>
                <p>{copy.chooseHint}</p>
              </div>

              {EXPERTS.map((expert) => (
                <button
                  type="button"
                  key={expert.id}
                  className="tk-ai-assistant__expert-card"
                  onClick={() => startConversation(expert.id)}
                >
                  <ExpertPortrait expertId={expert.id} />
                  <span className="tk-ai-assistant__expert-copy">
                    <strong>{copy[expert.nameKey]}</strong>
                    <small>{copy[expert.roleKey]}</small>
                    <span>{copy[expert.specialtyKey]}</span>
                  </span>
                  <span className="tk-ai-assistant__expert-arrow" aria-hidden="true">
                    {direction === 'rtl' ? '‹' : '›'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {view === 'chat' && (
            <>
              <div className="tk-ai-assistant__chat-toolbar">
                <button
                  type="button"
                  className="tk-ai-assistant__back"
                  onClick={() => setView('experts')}
                >
                  <ChatIcon type="back" />
                  <span>{copy.back}</span>
                </button>
                <button
                  type="button"
                  className="tk-ai-assistant__new-button"
                  onClick={newConversation}
                >
                  <ChatIcon type="plus" />
                  <span>{copy.newChat}</span>
                </button>
              </div>

              <div
                className="tk-ai-assistant__messages"
                ref={scrollRef}
                aria-live="polite"
              >
                {messages.length === 0 && (
                  <div className="tk-ai-assistant__chat-empty">{copy.empty}</div>
                )}

                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`tk-ai-assistant__message tk-ai-assistant__message--${message.role}`}
                  >
                    {message.role === 'assistant' && (
                      <span className="tk-ai-assistant__message-expert">
                        {expertText(message.expertId ?? activeExpertId)}
                      </span>
                    )}
                    {message.content && <p>{message.content}</p>}
                    {message.attachments?.map((attachment) => (
                      <button
                        type="button"
                        key={attachment.id}
                        className="tk-ai-assistant__attachment"
                        onClick={() => void openAttachment(attachment)}
                      >
                        <ChatIcon type="attach" />
                        <span>{attachment.name}</span>
                        <small>{attachment.kind === 'audio' ? copy.audio : copy.file}</small>
                      </button>
                    ))}
                    {message.role === 'user' && (
                      <span className="tk-ai-assistant__message-meta">{copy.you}</span>
                    )}
                  </div>
                ))}

                {availableExperts.length > 0 && (
                  <div className="tk-ai-assistant__specialist-prompt">
                    <p>{copy.chooseSpecialist}</p>
                    {availableExperts.map((expertId) => (
                      <button
                        type="button"
                        key={expertId}
                        onClick={() => {
                          setSelectedExpertId(expertId);
                          setActiveExpertId(expertId);
                          setAvailableExperts([]);
                        }}
                      >
                        <ExpertPortrait expertId={expertId} />
                        {expertText(expertId)}
                      </button>
                    ))}
                  </div>
                )}

                {sending && (
                  <div className="tk-ai-assistant__typing">
                    <span />
                    <span />
                    <span />
                    {copy.typing}
                  </div>
                )}

                {error && (
                  <div className="tk-ai-assistant__error" role="alert">
                    {error}
                  </div>
                )}
              </div>

              <form className="tk-ai-assistant__composer" onSubmit={submitText}>
                {selectedExpertId === 'general' && (
                  <label className="tk-ai-assistant__consent">
                    <input
                      type="checkbox"
                      checked={externalAiConsent}
                      onChange={(event) => setExternalAiConsent(event.target.checked)}
                      disabled={sending || recording}
                    />
                    <span>{copy.externalAiConsent}</span>
                  </label>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  multiple
                  accept=".pdf,.txt,.csv,.docx,.xlsx,.jpg,.jpeg,.png,.webp,audio/*"
                  onChange={onFilesSelected}
                />

                <button
                  type="button"
                  className="tk-ai-assistant__composer-tool"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sending || recording}
                  aria-label={copy.attach}
                  title={copy.attach}
                >
                  <ChatIcon type="attach" />
                </button>

                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={copy.placeholder}
                  aria-label={copy.placeholder}
                  rows={1}
                  maxLength={5000}
                  disabled={sending || recording}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />

                {recording ? (
                  <button
                    type="button"
                    className="tk-ai-assistant__record-button is-recording"
                    onClick={stopRecording}
                    aria-label={copy.stop}
                    title={`${copy.recording} ${recordingSeconds}s`}
                  >
                    <ChatIcon type="stop" />
                    <span>{recordingSeconds}{'s'}</span>
                  </button>
                ) : draft.trim() ? (
                  <button
                    type="submit"
                    className="tk-ai-assistant__send-button"
                    disabled={sending}
                    aria-label={copy.send}
                    title={copy.send}
                  >
                    <ChatIcon type="send" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tk-ai-assistant__record-button"
                    onClick={() => void startRecording()}
                    disabled={sending}
                    aria-label={copy.voice}
                    title={copy.voice}
                  >
                    <ChatIcon type="mic" />
                  </button>
                )}
              </form>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        className={`tk-ai-assistant__launcher${isOpen ? ' is-open' : ''}`}
        onClick={() => {
          if (!isOpen && !getToken()) {
            window.dispatchEvent(new Event('tookepa-auth-required'));
            return;
          }
          if (isOpen) closeAssistant(); else { setIsClosing(false); setIsOpen(true); }
        }}
        aria-label={copy.open}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <span className="tk-ai-assistant__launcher-halo" />
        <span className="tk-ai-assistant__brand-mark tk-ai-assistant__brand-mark--launcher">{'T'}</span>
      </button>
    </div>
  );
}