'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { useLocale } from '@/i18n/LocaleProvider';

type UiLocale = 'fa' | 'en' | 'ar' | 'zh';

type DiscoveryEvent =
  | { type: 'CONTINUE' }
  | { type: 'ANSWER'; value: string }
  | { type: 'SKIP' }
  | { type: 'UNKNOWN' }
  | { type: 'SET_SUBJECT'; subjectId: string }
  | { type: 'RESUME' };

interface DiscoveryResponse {
  sessionId?: string;
  state: {
    sessionId: string;
    stage: string;
    status: string;
    respondentId: string;
    subjectId: string | null;
  };
  answers: Array<{
    id: string;
    questionId: string;
    value?: string | string[];
    status: string;
  }>;
  outcome: string;
  nextAction: string;
  currentQuestionId: string | null;
  assistantMessage: string;
  aiEngine: string;
  generationMode: string;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
}

const COPY = {
  fa: {
    messageLabel: 'اینجا پیامت را بنویس',
    messagePlaceholder: 'اینجا پیامت را بنویس...',
    title: 'گفت‌وگوی شناخت اولیه',
    subtitle: 'قدم‌به‌قدم علایق، شرایط و توانمندی‌هایت را مرور می‌کنیم.',
    engine: 'موتور داخلی توکپا',
    loading: 'در حال آماده‌سازی گفت‌وگو...',
    startError: 'شروع گفت‌وگو انجام نشد. اتصال و وضعیت ورود را بررسی کن.',
    sendError: 'ارسال پیام انجام نشد. لطفاً دوباره تلاش کن.',
    placeholder: 'پاسخت را اینجا بنویس...',
    send: 'ارسال پاسخ',
    continue: 'ادامه',
    identify: 'ادامه با شناخت خودم',
    skip: 'از این سؤال عبور می‌کنم',
    unknown: 'هنوز نمی‌دانم',
    summaryTitle: 'مرحله مرور پاسخ‌ها',
    summaryText: 'پاسخ‌ها ثبت شده‌اند. تولید جمع‌بندی تحلیلی و امکان تأیید آن هنوز فعال نشده است؛ بنابراین گفت‌وگو در این مرحله متوقف می‌شود تا نتیجه‌ای غیرواقعی به تو نمایش داده نشود.',
    completed: 'این گفت‌وگو به پایان رسیده است.',
    paused: 'گفت‌وگو متوقف شده است.',
    resume: 'ادامه گفت‌وگو',
    status: 'مرحله',
    progress: 'پیشرفت گفت‌وگو',
  },
  en: {
    messageLabel: 'Write your message here',
    messagePlaceholder: 'Write your message here...',
    title: 'Initial Discovery Conversation',
    subtitle: 'We will gradually explore your interests, circumstances, and strengths.',
    engine: 'Tookepa internal engine',
    loading: 'Preparing your conversation...',
    startError: 'Could not start the conversation. Check your connection and sign-in.',
    sendError: 'Your message could not be sent. Please try again.',
    placeholder: 'Write your answer here...',
    send: 'Send answer',
    continue: 'Continue',
    identify: 'Continue with self-discovery',
    skip: 'Skip this question',
    unknown: 'I am not sure yet',
    summaryTitle: 'Review stage',
    summaryText: 'Your answers have been recorded. Analytical summary generation and its review are not enabled yet, so the conversation pauses here rather than presenting an unsupported result.',
    completed: 'This conversation has ended.',
    paused: 'The conversation is paused.',
    resume: 'Resume conversation',
    status: 'Stage',
    progress: 'Conversation progress',
  },
  ar: {
    messageLabel: 'اكتب رسالتك هنا',
    messagePlaceholder: 'اكتب رسالتك هنا...',
    title: 'محادثة الاستكشاف الأولي',
    subtitle: 'سنستكشف اهتماماتك وظروفك ونقاط قوتك خطوة بخطوة.',
    engine: 'محرك توكيبا الداخلي',
    loading: 'جارٍ إعداد المحادثة...',
    startError: 'تعذر بدء المحادثة. تحقق من الاتصال وتسجيل الدخول.',
    sendError: 'تعذر إرسال إجابتك. يرجى المحاولة مرة أخرى.',
    placeholder: 'اكتب إجابتك هنا...',
    send: 'إرسال الإجابة',
    continue: 'متابعة',
    identify: 'المتابعة للاستكشاف الذاتي',
    skip: 'تخطي هذا السؤال',
    unknown: 'لا أعرف بعد',
    summaryTitle: 'مرحلة مراجعة الإجابات',
    summaryText: 'تم تسجيل إجاباتك. لم يتم تفعيل إنشاء الملخص التحليلي ومراجعته بعد، لذلك تتوقف المحادثة هنا بدلاً من عرض نتيجة غير مدعومة.',
    completed: 'انتهت هذه المحادثة.',
    paused: 'المحادثة متوقفة مؤقتاً.',
    resume: 'متابعة المحادثة',
    status: 'المرحلة',
    progress: 'تقدم المحادثة',
  },
  zh: {
    messageLabel: '在这里输入你的消息',
    messagePlaceholder: '在这里输入你的消息...',
    title: '初步探索对话',
    subtitle: '我们将逐步了解你的兴趣、现状和优势。',
    engine: 'Tookepa 内部引擎',
    loading: '正在准备对话...',
    startError: '无法开始对话。请检查网络连接和登录状态。',
    sendError: '无法发送回答，请重试。',
    placeholder: '在这里输入你的回答...',
    send: '发送回答',
    continue: '继续',
    identify: '继续自我探索',
    skip: '跳过此问题',
    unknown: '我暂时还不确定',
    summaryTitle: '回答回顾阶段',
    summaryText: '你的回答已记录。分析总结生成和审核功能尚未启用，因此对话会在此暂停，不会向你展示未经支持的结论。',
    completed: '本次对话已结束。',
    paused: '对话已暂停。',
    resume: '继续对话',
    status: '阶段',
    progress: '对话进度',
  },
} as const;

function createCommandId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function DiscoveryPage() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale as UiLocale] ?? COPY.fa;

  const startRequest = useRef<Promise<DiscoveryResponse> | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function startConversation() {
      try {
        if (!startRequest.current) {
          startRequest.current = apiFetch<DiscoveryResponse>(
            '/discovery/sessions',
            {
              method: 'POST',
              body: JSON.stringify({
                commandId: createCommandId(),
                locale,
              }),
            },
          );
        }

        const response = await startRequest.current;

        if (!active) return;

        if (!response.sessionId) {
          throw new Error('DISCOVERY_SESSION_ID_MISSING');
        }

        setSessionId(response.sessionId);
        setResult(response);
        setMessages([
          {
            id: createCommandId(),
            role: 'assistant',
            content: response.assistantMessage,
          },
        ]);
      } catch {
        if (active) setError(copy.startError);
      } finally {
        if (active) setLoading(false);
      }
    }

    void startConversation();

    return () => {
      active = false;
    };
  }, []);

  async function sendEvent(
    event: DiscoveryEvent,
    userText?: string,
  ) {
    if (!sessionId || sending) return;

    setSending(true);
    setError(null);

    if (userText) {
      setMessages((current) => [
        ...current,
        {
          id: createCommandId(),
          role: 'user',
          content: userText,
        },
      ]);
    }

    try {
      const response = await apiFetch<DiscoveryResponse>(
        `/discovery/sessions/${sessionId}/events`,
        {
          method: 'POST',
          body: JSON.stringify({
            commandId: createCommandId(),
            locale,
            event,
          }),
        },
      );

      setResult(response);

      if (response.assistantMessage) {
        setMessages((current) => [
          ...current,
          {
            id: createCommandId(),
            role: 'assistant',
            content: response.assistantMessage,
          },
        ]);
      }

      setAnswer('');
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? reason.message
          : copy.sendError,
      );
    } finally {
      setSending(false);
    }
  }

  function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = answer.trim();
    if (!value) return;
    if (nextAction === 'INTRODUCE') {
      void (async () => {
        await sendEvent({ type: 'CONTINUE' });
        await sendEvent({ type: 'ANSWER', value }, value);
      })();
      return;
    }
    void sendEvent({ type: 'ANSWER', value }, value);
  }

  function selectSelf() {
    const user = getUser();

    if (!user?.id) {
      setError(copy.sendError);
      return;
    }

    void sendEvent({
      type: 'SET_SUBJECT',
      subjectId: user.id,
    });
  }

  const nextAction = result?.nextAction;
  const stageNumber = Number(result?.state.stage.slice(1) ?? 0);
  const progress = Math.min(100, Math.max(0, (stageNumber / 7) * 100));

  return (
    <main
      dir={direction}
      className="mx-auto w-full max-w-4xl space-y-6 text-white"
    >
      <header className="rounded-2xl border border-white/10 bg-[#39296a]/25 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">{copy.title}</h1>
            <p className="mt-2 text-sm leading-7 text-white/65">
              {copy.subtitle}
            </p>
          </div>
          <span className="rounded-full border border-[#83205e]/60 bg-[#83205e]/20 px-3 py-1.5 text-xs font-semibold text-white/85">
            {copy.engine}
          </span>
        </div>

        {result && (
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs text-white/60">
              <span>{copy.progress}</span>
              <span>{copy.status} {stageNumber}</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label={copy.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-6">
        <div
          className="flex min-h-64 flex-col gap-4"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                message.role === 'assistant'
                  ? 'self-start rounded-br-md border border-[#39296a]/60 bg-[#39296a]/35 text-white'
                  : 'self-end rounded-bl-md border border-[#83205e]/50 bg-[#83205e]/25 text-white'
              }`}
            >
              {message.content}
            </div>
          ))}

          {loading && (
            <p className="self-start text-sm text-white/55">{copy.loading}</p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#83205e]/60 bg-[#83205e]/15 px-4 py-3 text-sm leading-6 text-white"
          >
            {error}
          </div>
        )}

        {result &&
          result.state.status !== 'COMPLETED' &&
          [
            'INTRODUCE',
            'ASK_INTENT',
            'ASK_CURRENT_SITUATION',
            'ASK_INTERESTS',
            'ASK_STRENGTHS',
            'ASK_GOAL_OR_PRIORITY',
          ].includes(nextAction ?? '') && (
        <form
          onSubmit={submitAnswer}
          className="mt-6 space-y-3 border-t border-white/10 pt-5"
        >
          <label
            htmlFor="discovery-message"
            className="block text-sm font-bold text-white"
          >
            {copy.messageLabel}
          </label>
          <textarea
            id="discovery-message"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder={copy.messagePlaceholder}
            aria-label={copy.messageLabel}
            maxLength={5000}
            rows={4}
            disabled={sending || result?.state.status === 'COMPLETED'}
            className="w-full resize-y rounded-xl border border-white/20 bg-black/25 px-4 py-3 text-sm leading-7 text-white outline-none placeholder:text-white/45 focus:border-[#83205e] disabled:opacity-50"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={
                sending ||
                !sessionId ||
                !result ||
                result.state.status === 'COMPLETED' ||
                !answer.trim()
              }
              className="rounded-xl bg-[#83205e] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#98266d] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {locale === 'fa'
                ? 'ارسال پیام'
                : locale === 'ar'
                  ? 'إرسال الرسالة'
                  : locale === 'zh'
                    ? '发送消息'
                    : 'Send message'}
            </button>
          </div>
        </form>
        )}

        {!loading && result && (
          <div className="mt-6 border-t border-white/10 pt-5">
            {nextAction === 'INTRODUCE' && (
              <button
                type="button"
                disabled={sending}
                onClick={() => void sendEvent({ type: 'CONTINUE' })}
                className="rounded-xl bg-[#39296a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#4a367f] disabled:opacity-50"
              >
                {copy.continue}
              </button>
            )}

            {nextAction === 'IDENTIFY_SUBJECT_AND_RESPONDENT' && (
              <button
                type="button"
                disabled={sending}
                onClick={selectSelf}
                className="rounded-xl bg-[#83205e] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#98266d] disabled:opacity-50"
              >
                {copy.identify}
              </button>
            )}

            {result.state.status !== 'COMPLETED' &&
              ![
                'REQUEST_SUMMARY_REVIEW',
                'REVISE_SUMMARY',
                'RESUME',
              ].includes(nextAction ?? '') && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() =>
                    void sendEvent({ type: 'UNKNOWN' }, copy.unknown)
                  }
                  className="rounded-xl border border-white/20 px-4 py-3 text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-50"
                >
                  {copy.unknown}
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() =>
                    void sendEvent({ type: 'SKIP' }, copy.skip)
                  }
                  className="rounded-xl border border-white/20 px-4 py-3 text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-50"
                >
                  {copy.skip}
                </button>
              </div>
            )}

            {nextAction === 'RESUME' && (
              <div className="space-y-3">
                <p className="text-sm text-white/65">{copy.paused}</p>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendEvent({ type: 'RESUME' })}
                  className="rounded-xl bg-[#39296a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {copy.resume}
                </button>
              </div>
            )}

            {(nextAction === 'REQUEST_SUMMARY_REVIEW' ||
              nextAction === 'REVISE_SUMMARY') && (
              <div className="rounded-xl border border-[#83205e]/50 bg-[#83205e]/10 p-4">
                <h2 className="font-bold">{copy.summaryTitle}</h2>
                <p className="mt-2 text-sm leading-7 text-white/75">
                  {copy.summaryText}
                </p>
              </div>
            )}

            {result.state.status === 'COMPLETED' && (
              <p className="text-sm text-white/70">{copy.completed}</p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}