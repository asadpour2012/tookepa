'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { apiFetch } from '@/lib/api';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type ExpertId = 'general' | 'discovery-male' | 'discovery-female';

interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'audio' | 'file';
  url: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  expertId?: ExpertId;
  attachments?: Attachment[];
  createdAt: number;
}

interface Thread {
  id: string;
  conversationId?: string;
  expertId: ExpertId;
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

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';

const COPY = {
  fa: {
    title: 'گفتگوها',
    subtitle: 'همراهی و ارتباط با کارشناسان توکپا',
    search: 'جست‌وجوی گفتگوها',
    archived: 'بایگانی',
    all: 'همه گفتگوها',
    new: 'گفتگوی جدید',
    choose: 'کارشناس موردنظرت را انتخاب کن',
    chooseHint: 'برای شروع، یکی از کارشناسان توکپا را انتخاب کن.',
    general: 'کارشناس عمومی توکپا',
    generalRole: 'پاسخ‌گویی به پرسش‌های عمومی',
    male: 'آرمان',
    maleRole: 'کارشناس استعدادشناسی و مسیر تحصیلی و شغلی',
    female: 'نیلوفر',
    femaleRole: 'کارشناس شناخت فردی، علایق و توانمندی‌ها',
    emptyList: 'هنوز گفتگویی نداری.',
    emptyChat: 'گفتگو را با نوشتن پیام آغاز کن.',
    select: 'یک گفتگو را انتخاب کن یا گفتگوی تازه‌ای بساز.',
    placeholder: 'پیامت را بنویس...',
    send: 'ارسال',
    attach: 'پیوست فایل',
    voice: 'ضبط پیام صوتی',
    stop: 'پایان ضبط',
    seconds: 'ثانیه',
    brandMark: 'T',
    typing: 'در حال نوشتن...',
    you: 'شما',
    archive: 'انتقال به بایگانی',
    restore: 'بازگرداندن از بایگانی',
    online: 'آماده پاسخ‌گویی',
    error: 'ارسال پیام انجام نشد. دوباره تلاش کن.',
    fileError: 'بارگذاری فایل انجام نشد.',
    micError: 'دسترسی به میکروفون ممکن نیست.',
    experts: 'کارشناسان',
    back: 'بازگشت به گفتگوها',
    temporary: 'تاریخچه این نسخه فقط در همین نشست نگهداری می‌شود.',
  },
  en: {
    title: 'Chats',
    subtitle: 'Connect with Tookepa experts',
    search: 'Search conversations',
    archived: 'Archived',
    all: 'All chats',
    new: 'New chat',
    choose: 'Choose an expert',
    chooseHint: 'Select a Tookepa expert to start a conversation.',
    general: 'Tookepa General Expert',
    generalRole: 'General questions and guidance',
    male: 'Arman',
    maleRole: 'Talent discovery and education/career paths',
    female: 'Niloufar',
    femaleRole: 'Personal discovery, interests, and strengths',
    emptyList: 'You have no conversations yet.',
    emptyChat: 'Start the conversation by writing a message.',
    select: 'Select a conversation or start a new one.',
    placeholder: 'Write a message...',
    send: 'Send',
    attach: 'Attach a file',
    voice: 'Record a voice message',
    stop: 'Stop recording',
    seconds: 'sec',
    brandMark: 'T',
    typing: 'Typing...',
    you: 'You',
    archive: 'Archive conversation',
    restore: 'Restore conversation',
    online: 'Ready to help',
    error: 'Message could not be sent. Please try again.',
    fileError: 'File upload failed.',
    micError: 'Microphone access is unavailable.',
    experts: 'Experts',
    back: 'Back to chats',
    temporary: 'In this version, chat history is kept only for the current session.',
  },
  ar: {
    title: 'المحادثات',
    subtitle: 'تواصل مع خبراء توكپا',
    search: 'البحث في المحادثات',
    archived: 'الأرشيف',
    all: 'كل المحادثات',
    new: 'محادثة جديدة',
    choose: 'اختر الخبير المناسب',
    chooseHint: 'اختر أحد خبراء توكپا لبدء المحادثة.',
    general: 'خبير توكپا العام',
    generalRole: 'الأسئلة العامة والإرشاد',
    male: 'أرمان',
    maleRole: 'اكتشاف المواهب والمسارات الدراسية والمهنية',
    female: 'نیلوفر',
    femaleRole: 'اكتشاف الذات والاهتمامات والقدرات',
    emptyList: 'ليس لديك محادثات بعد.',
    emptyChat: 'ابدأ المحادثة بكتابة رسالة.',
    select: 'اختر محادثة أو ابدأ محادثة جديدة.',
    placeholder: 'اكتب رسالتك...',
    send: 'إرسال',
    attach: 'إرفاق ملف',
    voice: 'تسجيل رسالة صوتية',
    stop: 'إيقاف التسجيل',
    seconds: 'ثانية',
    brandMark: 'T',
    typing: 'يكتب الآن...',
    you: 'أنت',
    archive: 'نقل إلى الأرشيف',
    restore: 'استعادة من الأرشيف',
    online: 'جاهز للمساعدة',
    error: 'تعذر إرسال الرسالة. حاول مرة أخرى.',
    fileError: 'فشل رفع الملف.',
    micError: 'لا يمكن الوصول إلى الميكروفون.',
    experts: 'الخبراء',
    back: 'العودة إلى المحادثات',
    temporary: 'يتم الاحتفاظ بسجل المحادثات في هذه النسخة خلال الجلسة الحالية فقط.',
  },
  zh: {
    title: '对话',
    subtitle: '与 Tookepa 专家交流',
    search: '搜索对话',
    archived: '已归档',
    all: '全部对话',
    new: '新建对话',
    choose: '选择一位专家',
    chooseHint: '选择一位 Tookepa 专家开始对话。',
    general: 'Tookepa 通用专家',
    generalRole: '一般问题与服务指引',
    male: 'Arman',
    maleRole: '人才探索与学习、职业方向',
    female: 'Niloufar',
    femaleRole: '自我探索、兴趣与优势',
    emptyList: '还没有对话。',
    emptyChat: '输入消息，开始对话。',
    select: '选择一个对话或创建新对话。',
    placeholder: '输入消息...',
    send: '发送',
    attach: '添加文件',
    voice: '录制语音',
    stop: '停止录音',
    seconds: '秒',
    brandMark: 'T',
    typing: '正在输入...',
    you: '你',
    archive: '归档对话',
    restore: '恢复对话',
    online: '随时为你提供帮助',
    error: '发送失败，请重试。',
    fileError: '文件上传失败。',
    micError: '无法访问麦克风。',
    experts: '专家',
    back: '返回对话列表',
    temporary: '当前版本的对话记录仅在本次会话期间保留。',
  },
} as const;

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
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="32" fill={female ? '#f2e3ec' : general ? '#e8e7f2' : '#e7e1f1'} />
        <path d="M9 64c2-13 10-21 23-21s21 8 23 21" fill={female ? '#83205e' : '#39296a'} />
        <ellipse cx="32" cy="27" rx="13" ry="16" fill="#e9b18e" />
        {female ? (
          <path d="M18 30C14 9 25 4 34 4c14 0 19 12 13 30l-5-13c-7 3-15 2-22-2z" fill="#34272e" />
        ) : (
          <path d="M18 26C17 12 23 6 33 6c11 0 16 8 13 23l-5-9c-7 2-14 1-20-3z" fill={general ? '#514276' : '#352a2a'} />
        )}
        <circle cx="27" cy="28" r="1.4" fill="#39296a" />
        <circle cx="37" cy="28" r="1.4" fill="#39296a" />
        <path d="M28 36c2 2 6 2 8 0" fill="none" stroke="#9b5b54" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function formatTime(timestamp: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function MessagesWorkspace() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale as Locale] ?? COPY.fa;

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showExperts, setShowExperts] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const activeThread = threads.find((thread) => thread.id === activeId) ?? null;
  const activeExpert = EXPERTS.find((expert) => expert.id === activeThread?.expertId) ?? EXPERTS[0];

  const visibleThreads = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return threads
      .filter((thread) => thread.archived === showArchived)
      .filter((thread) => {
        if (!query) return true;
        const expert = EXPERTS.find((item) => item.id === thread.expertId) ?? EXPERTS[0];
        const name = String(copy[expert.name]);
        const last = thread.messages.at(-1)?.content ?? '';
        return `${name} ${last}`.toLocaleLowerCase().includes(query);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [threads, showArchived, search, copy]);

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

  function startConversation(expertId: ExpertId) {
    const thread: Thread = {
      id: makeId(),
      expertId,
      messages: [],
      updatedAt: Date.now(),
      archived: false,
    };
    setThreads((current) => [thread, ...current]);
    setActiveId(thread.id);
    setShowArchived(false);
    setShowExperts(false);
    setDraft('');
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

  async function uploadFile(file: File): Promise<Attachment> {
    const data = new FormData();
    data.append('file', file);
    const response = await fetch(`${API_URL}/assistant/attachments`, {
      method: 'POST',
      body: data,
    });
    if (!response.ok) throw new Error('ASSISTANT_UPLOAD_FAILED');
    return (await response.json()) as Attachment;
  }

  async function sendMessage(text: string, files: File[] = []) {
    const message = text.trim();
    const thread = activeThread;
    if (!thread || (!message && files.length === 0) || sending) return;

    setSending(true);
    setError('');

    try {
      const attachments: Attachment[] = [];
      for (const file of files) attachments.push(await uploadFile(file));

      const userMessage: Message = {
        id: makeId(),
        role: 'user',
        content: message,
        attachments,
        createdAt: Date.now(),
      };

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
          expertId: thread.expertId,
          ...(thread.conversationId ? { conversationId: thread.conversationId } : {}),
          attachmentIds: attachments.map((attachment) => attachment.id),
        }),
      });

      const assistantMessage: Message = {
        id: makeId(),
        role: 'assistant',
        content: response.assistantMessage,
        expertId: response.expertId,
        createdAt: Date.now(),
      };

      updateThread(thread.id, (current) => ({
        ...current,
        conversationId: response.conversationId,
        expertId: response.expertId,
        messages: [...current.messages, assistantMessage],
        updatedAt: Date.now(),
      }));
    } catch {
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
    <section className="tk-inbox" dir={direction}>
      <aside className={`tk-inbox__sidebar${mobileChatOpen ? ' tk-inbox__sidebar--mobile-hidden' : ''}`}>
        <div className="tk-inbox__sidebar-head">
          <div>
            <h1>{copy.title}</h1>
            <p>{copy.subtitle}</p>
          </div>
          <button type="button" className="tk-inbox__new" onClick={() => setShowExperts((value) => !value)}>
            <span aria-hidden="true">＋</span>
            {copy.new}
          </button>
        </div>

        <label className="tk-inbox__search">
          <span aria-hidden="true">⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.search} />
        </label>

        <div className="tk-inbox__filters">
          <button type="button" className={!showArchived ? 'is-active' : ''} onClick={() => { setShowArchived(false); setActiveId(null); }}>
            {copy.all}
          </button>
          <button type="button" className={showArchived ? 'is-active' : ''} onClick={() => { setShowArchived(true); setActiveId(null); }}>
            {copy.archived}
          </button>
        </div>

        {showExperts && (
          <div className="tk-inbox__expert-picker">
            <h2>{copy.choose}</h2>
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
          {visibleThreads.map((thread) => {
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
        <p className="tk-inbox__temporary">{copy.temporary}</p>
      </aside>

      <main className={`tk-inbox__conversation${mobileChatOpen ? ' tk-inbox__conversation--mobile-open' : ''}`}>
        {activeThread ? (
          <>
            <header className="tk-inbox__chat-head">
              <button type="button" className="tk-inbox__back" onClick={() => setActiveId(null)}>{copy.back}</button>
              <ExpertAvatar expertId={activeThread.expertId} />
              <span><strong>{expertName(activeThread.expertId)}</strong><small>{expertRole(activeThread.expertId)} · {copy.online}</small></span>
              <button type="button" className="tk-inbox__archive" onClick={() => toggleArchive(activeThread)}>
                {activeThread.archived ? copy.restore : copy.archive}
              </button>
            </header>

            <div className="tk-inbox__messages" ref={scrollRef} aria-live="polite">
              {activeThread.messages.length === 0 && <p className="tk-inbox__chat-empty">{copy.emptyChat}</p>}
              {activeThread.messages.map((message) => (
                <article key={message.id} className={`tk-inbox__bubble tk-inbox__bubble--${message.role}`}>
                  {message.content && <p>{message.content}</p>}
                  {message.attachments?.map((attachment) => (
                    <a key={attachment.id} href={`${API_URL}${attachment.url}`} target="_blank" rel="noreferrer" className="tk-inbox__attachment">
                      {attachment.name}
                    </a>
                  ))}
                  <small>{message.role === 'user' ? copy.you : expertName(message.expertId ?? activeThread.expertId)} · {formatTime(message.createdAt, locale as Locale)}</small>
                </article>
              ))}
              {sending && <div className="tk-inbox__typing"><i /><i /><i />{copy.typing}</div>}
              {error && <p className="tk-inbox__error" role="alert">{error}</p>}
            </div>

            <form className="tk-inbox__composer" onSubmit={submit}>
              <input ref={fileRef} type="file" hidden multiple accept=".pdf,.txt,.csv,.docx,.xlsx,.jpg,.jpeg,.png,.webp,audio/*" onChange={selectFiles} />
              <button type="button" aria-label={copy.attach} title={copy.attach} disabled={sending || recording} onClick={() => fileRef.current?.click()}>＋</button>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={copy.placeholder} aria-label={copy.placeholder} rows={1} maxLength={5000} disabled={sending || recording} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
              {recording ? (
                <button type="button" className="is-recording" onClick={stopRecording} aria-label={copy.stop}>{recordingSeconds} {copy.seconds}</button>
              ) : draft.trim() ? (
                <button type="submit" disabled={sending} aria-label={copy.send}>➤</button>
              ) : (
                <button type="button" disabled={sending} aria-label={copy.voice} title={copy.voice} onClick={() => void startRecording()}>●</button>
              )}
            </form>
          </>
        ) : (
          <div className="tk-inbox__welcome">
            <div className="tk-inbox__welcome-mark">{copy.brandMark}</div>
            <h2>{showExperts ? copy.choose : copy.title}</h2>
            <p>{showExperts ? copy.chooseHint : copy.select}</p>
            {showExperts && EXPERTS.map((expert) => (
              <button type="button" key={expert.id} onClick={() => startConversation(expert.id)}>
                <ExpertAvatar expertId={expert.id} />
                <span><strong>{copy[expert.name]}</strong><small>{copy[expert.role]}</small></span>
              </button>
            ))}
          </div>
        )}
      </main>
    </section>
  );
}