'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { apiFetch } from '@/lib/api';
import { getToken } from '@/lib/auth';

type AssistantView = 'home' | 'history' | 'chat';
type AssistantRoute = 'GENERAL' | 'DISCOVERY' | 'CLARIFY';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  expert?: string;
}

interface AssistantResponse {
  conversationId: string;
  route: AssistantRoute;
  expert: string;
  assistantMessage: string;
  engine: 'tookepa';
  generationMode: 'controlled-template';
}

const COPY = {
  fa: {
    title: 'دستیار هوشمند توکپا',
    subtitle: 'همراه تو در مسیر رشد و شناخت',
    greeting: 'سلام! چطور می‌توانم کمکت کنم؟',
    newChat: 'گفت‌وگوی جدید',
    history: 'گفت‌وگوی فعلی',
    back: 'بازگشت',
    close: 'بستن',
    open: 'باز کردن دستیار توکپا',
    placeholder: 'پیامت را اینجا بنویس...',
    send: 'ارسال',
    sending: 'در حال پاسخ‌گویی...',
    error: 'ارسال پیام انجام نشد. دوباره تلاش کن.',
    retry: 'تلاش دوباره',
    empty: 'هنوز پیامی در این گفت‌وگو ثبت نشده است.',
    general: 'کارشناس عمومی',
    discovery: 'متخصص شناخت فرد',
    clarify: 'راهنمای توکپا',
    you: 'شما',
    assistant: 'توکپا',
    newConversation: 'شروع گفت‌وگوی تازه',
    limitation: 'پاسخ‌گویی فعلی بر پایه قواعد داخلی توکپاست و هنوز درک معنایی کامل فعال نیست.',
  },
  en: {
    title: 'Tookepa AI Assistant',
    subtitle: 'Your companion for growth and discovery',
    greeting: 'Hello! How can I help you?',
    newChat: 'New conversation',
    history: 'Current conversation',
    back: 'Back',
    close: 'Close',
    open: 'Open Tookepa assistant',
    placeholder: 'Write your message...',
    send: 'Send',
    sending: 'Preparing a response...',
    error: 'Your message could not be sent. Please try again.',
    retry: 'Try again',
    empty: 'There are no messages in this conversation yet.',
    general: 'General assistant',
    discovery: 'Discovery specialist',
    clarify: 'Tookepa guide',
    you: 'You',
    assistant: 'Tookepa',
    newConversation: 'Start a new conversation',
    limitation: 'Responses currently use Tookepa internal rules; full semantic understanding is not enabled yet.',
  },
  ar: {
    title: 'مساعد توكپا الذكي',
    subtitle: 'رفيقك في النمو واكتشاف الذات',
    greeting: 'مرحباً! كيف يمكنني مساعدتك؟',
    newChat: 'محادثة جديدة',
    history: 'المحادثة الحالية',
    back: 'رجوع',
    close: 'إغلاق',
    open: 'فتح مساعد توكپا',
    placeholder: 'اكتب رسالتك هنا...',
    send: 'إرسال',
    sending: 'جارٍ إعداد الرد...',
    error: 'تعذر إرسال رسالتك. حاول مرة أخرى.',
    retry: 'إعادة المحاولة',
    empty: 'لا توجد رسائل في هذه المحادثة بعد.',
    general: 'المساعد العام',
    discovery: 'متخصص اكتشاف الذات',
    clarify: 'مرشد توكپا',
    you: 'أنت',
    assistant: 'توكپا',
    newConversation: 'ابدأ محادثة جديدة',
    limitation: 'تعتمد الردود حالياً على قواعد توكپا الداخلية، ولم يتم تفعيل الفهم الدلالي الكامل بعد.',
  },
  zh: {
    title: 'Tookepa 智能助手',
    subtitle: '陪伴你的成长与自我探索',
    greeting: '你好！我能为你做些什么？',
    newChat: '新对话',
    history: '当前对话',
    back: '返回',
    close: '关闭',
    open: '打开 Tookepa 助手',
    placeholder: '在这里输入消息...',
    send: '发送',
    sending: '正在准备回复...',
    error: '消息发送失败，请重试。',
    retry: '重试',
    empty: '当前对话还没有消息。',
    general: '通用助手',
    discovery: '个人探索专家',
    clarify: 'Tookepa 助手',
    you: '你',
    assistant: 'Tookepa',
    newConversation: '开始新对话',
    limitation: '当前回复基于 Tookepa 内部规则，完整语义理解功能尚未启用。',
  },
} as const;

function AssistantAvatar({ large = false }: { large?: boolean }) {
  return (
    <span
      className={`tk-ai-assistant__avatar${large ? ' tk-ai-assistant__avatar--large' : ''}`}
      aria-hidden="true"
    >
      <span className="tk-ai-assistant__avatar-orbit" />
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M32 8v7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="6" r="3" fill="currentColor" />
        <rect x="11" y="17" width="42" height="36" rx="15" fill="white" fillOpacity=".96" stroke="currentColor" strokeWidth="2.5" />
        <path d="M8 29v10M56 29v10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="33" r="3.2" fill="#39296a" />
        <circle cx="40" cy="33" r="3.2" fill="#39296a" />
        <path d="M25 43c2.1 2.2 4.4 3.2 7 3.2s4.9-1 7-3.2" stroke="#83205e" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function AssistantIcon({ type }: { type: 'history' | 'new' | 'back' | 'close' | 'send' }) {
  const paths = {
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    new: <><path d="M12 5v14M5 12h14" /></>,
    back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h12" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[type]}
    </svg>
  );
}

export function FloatingAssistant() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale];
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeAssistant = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => { setIsOpen(false); setIsClosing(false); }, 480);
  };
  const [view, setView] = useState<AssistantView>('home');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const [activeExpert, setActiveExpert] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAssistant();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isClosing]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, sending]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;

    const userMessage: AssistantMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: message,
    };

    setMessages((current) => [...current, userMessage]);
    setDraft('');
    setSending(true);
    setError(false);

    try {
      const response = await apiFetch<AssistantResponse>('/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          locale,
          ...(conversationId ? { conversationId } : {}),
        }),
      });

      setConversationId(response.conversationId);
      setActiveExpert(response.expert);
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          content: response.assistantMessage,
          expert: response.expert,
        },
      ]);
    } catch {
      setError(true);
      setDraft(message);
    } finally {
      setSending(false);
    }
  }

  function startNewConversation() {
    setMessages([]);
    setConversationId(null);
    setActiveExpert('');
    setDraft('');
    setError(false);
    setView('chat');
  }

  const expertLabel = activeExpert ||
    (locale === 'fa' ? 'دستیار توکپا' : locale === 'ar' ? 'مساعد توكپا' : locale === 'zh' ? 'Tookepa 助手' : 'Tookepa Assistant');

  return (
    <div className="tk-ai-assistant" dir={direction}>
      {isOpen && (
        <section className={"tk-ai-assistant__panel " + (isClosing ? "tk-modal-panel-is-closing" : "tk-modal-panel-is-opening")} role="dialog" aria-modal="false" aria-labelledby="tk-ai-assistant-title">
          <header className="tk-ai-assistant__header">
            <AssistantAvatar />
            <div className="tk-ai-assistant__identity">
              <strong id="tk-ai-assistant-title">{copy.title}</strong>
              <span>{activeExpert || copy.subtitle}</span>
            </div>
            <button type="button" className="tk-ai-assistant__icon-button" onClick={closeAssistant} aria-label={copy.close}>
              <AssistantIcon type="close" />
            </button>
          </header>

          {view === 'home' && (
            <div className="tk-ai-assistant__body">
              <div className="tk-ai-assistant__welcome">
                <AssistantAvatar large />
                <h3>{copy.greeting}</h3>
              </div>
              <button type="button" className="tk-ai-assistant__action tk-ai-assistant__action--primary" onClick={startNewConversation}>
                <AssistantIcon type="new" />
                <span>{copy.newChat}</span>
              </button>
              <button type="button" className="tk-ai-assistant__action" onClick={() => setView('chat')}>
                <AssistantIcon type="history" />
                <span>{copy.history}</span>
              </button>
            </div>
          )}

          {view === 'history' && (
            <div className="tk-ai-assistant__body">
              <button type="button" className="tk-ai-assistant__back" onClick={() => setView('home')}>
                <AssistantIcon type="back" />
                <span>{copy.back}</span>
              </button>
              <div className="tk-ai-assistant__empty">
                <AssistantAvatar large />
                <h3>{copy.history}</h3>
                <p>{messages.length ? `${messages.length} ${locale === 'fa' ? 'پیام در گفت‌وگوی فعلی' : locale === 'ar' ? 'رسائل في المحادثة الحالية' : locale === 'zh' ? '条当前对话消息' : 'messages in this conversation'}` : copy.empty}</p>
                <button type="button" className="tk-ai-assistant__action" onClick={() => setView('chat')}>{copy.back}</button>
              </div>
            </div>
          )}

          {view === 'chat' && (
            <>
              <div className="tk-ai-assistant__chat-toolbar">
                <button type="button" className="tk-ai-assistant__back" onClick={() => setView('home')}>
                  <AssistantIcon type="back" />
                  <span>{copy.back}</span>
                </button>
                <button type="button" className="tk-ai-assistant__new-button" onClick={startNewConversation}>
                  <AssistantIcon type="new" />
                  <span>{copy.newChat}</span>
                </button>
              </div>

              <div className="tk-ai-assistant__messages" ref={scrollRef} aria-live="polite">
                {messages.length === 0 && (
                  <div className="tk-ai-assistant__welcome tk-ai-assistant__chat-welcome">
                    <AssistantAvatar large />
                    <h3>{copy.greeting}</h3>
                    <p>{copy.limitation}</p>
                  </div>
                )}
                {messages.map((message) => (
                  <div key={message.id} className={`tk-ai-assistant__message tk-ai-assistant__message--${message.role}`}>
                    {message.role === 'assistant' && <span className="tk-ai-assistant__message-expert">{message.expert || expertLabel}</span>}
                    <p>{message.content}</p>
                    {message.role === 'user' && <span className="tk-ai-assistant__message-meta">{copy.you}</span>}
                  </div>
                ))}
                {sending && <div className="tk-ai-assistant__typing">{copy.sending}</div>}
                {error && (
                  <div className="tk-ai-assistant__error" role="alert">
                    <span>{copy.error}</span>
                    <button type="button" onClick={() => setError(false)}>{copy.retry}</button>
                  </div>
                )}
              </div>

              <form className="tk-ai-assistant__composer" onSubmit={sendMessage}>
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={copy.placeholder}
                  aria-label={copy.placeholder}
                  rows={2}
                  maxLength={5000}
                  disabled={sending}
                />
                <button type="submit" disabled={sending || !draft.trim()} aria-label={copy.send}>
                  <AssistantIcon type="send" />
                  <span>{copy.send}</span>
                </button>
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
          setView('chat');
        }}
        aria-label={copy.open}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <span className="tk-ai-assistant__launcher-halo" />
        <AssistantAvatar />
      </button>
    </div>
  );
}