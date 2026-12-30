'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/i18n/format';
import { getToken } from '@/lib/auth';

type Dimension = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
type Score = { dimension: Dimension; value: number; algorithmVersion: string };
type Assessment = {
  id: string;
  band: string;
  formId?: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  startedAt: string;
  scores: Score[];
};
type Report = {
  id: string;
  assessmentId: string;
  status: string;
  createdAt: string;
  payload?: {
    text?: string | null;
    scores?: Partial<Record<Dimension, number>>;
    scoreScale?: { minimum: number; maximum: number; aggregation: string };
  } | null;
};

const DIMENSIONS: Dimension[] = ['R', 'I', 'A', 'S', 'E', 'C'];
const COPY = {
  fa: {
    brand: 'TOOKEPA · ارزیابی', riasecLabel: 'آزمون RIASEC',
    title: 'اسکن جامع ارزیابی', subtitle: 'تصویری یکپارچه از آزمون‌های ثبت‌شده، نتایج و مسیرهای پیشنهادی',
    back: 'بازگشت به آزمون‌ها', loading: 'در حال بررسی سوابق و آماده‌سازی گزارش اسکن...',
    error: 'دریافت سوابق ارزیابی با مشکل روبه‌رو شد. لطفاً دوباره تلاش کنید.',
    noData: 'هنوز سابقه‌ای برای اسکن وجود ندارد.', start: 'شروع نخستین ارزیابی',
    noCompleted: 'برای تولید گزارش تحلیلی، دست‌کم یک آزمون باید تکمیل شده باشد.',
    history: 'سوابق ارزیابی', completed: 'تکمیل‌شده', inProgress: 'در حال انجام', abandoned: 'متوقف‌شده',
    chart: 'نمودار آخرین نتیجه RIASEC', chartNote: 'امتیازها در مقیاس ۱ تا ۵ نمایش داده می‌شوند؛ این نمودار رتبه‌بندی علایق است، نه سنجش ضعف یا اختلال.',
    trendTitle: 'روند نتایج در آزمون‌های تکمیل‌شده', trendNote: 'فقط تلاش‌های دارای نسخه، گروه سنی و الگوریتم امتیازدهی یکسان با هم مقایسه می‌شوند.', trendNeedMore: 'برای نمایش روند، حداقل دو آزمون تکمیل‌شده و قابل‌مقایسه لازم است.',
    report: 'گزارش تحلیلی', reportPending: 'گزارش برای آخرین آزمون تکمیل‌شده هنوز آماده نیست.',
    reportLink: 'مشاهده گزارش کامل', suggestions: 'پیشنهادهای گام بعدی',
    suggestionIntro: 'این پیشنهادها فقط بر اساس داده‌های موجود هستند و با تکمیل آزمون‌های دیگر دقیق‌تر می‌شوند.',
    planned: 'در نسخه‌های بعدی', tests: 'تکمیل تصویر شناختی و فردی',
    testList: 'آزمون‌های IQ، EQ، استرس، اضطراب اجتماعی، مهارت ارتباطی و شخصیت در فهرست توسعه قرار دارند و هنوز فعال نیستند.',
    noScores: 'برای این ارزیابی هنوز امتیاز قابل نمایش ثبت نشده است.',
    dimension: { R: 'عمل‌گرا', I: 'پژوهشگر', A: 'هنری', S: 'اجتماعی', E: 'متهور', C: 'قراردادی' },
    recommendation: {
      R: 'فعالیت‌های عملی، ساختن و کار با ابزار یا فرایندهای ملموس را بیشتر بررسی کن.',
      I: 'مسیرهای تحلیلی، پژوهشی و حل مسئله را برای شناخت عمیق‌تر بررسی کن.',
      A: 'فعالیت‌های خلاقانه، طراحی و تولید ایده را بیشتر تجربه کن.',
      S: 'فعالیت‌های آموزش، راهنمایی و همکاری با دیگران را بررسی کن.',
      E: 'تجربه‌های سازمان‌دهی، اثرگذاری، مذاکره و هدایت گروه را بررسی کن.',
      C: 'فعالیت‌های ساختارمند، داده‌محور و نیازمند دقت و نظم را بررسی کن.',
    },
  },
  en: {
    brand: 'TOOKEPA · ASSESSMENT', riasecLabel: 'RIASEC assessment',
    title: 'Comprehensive Assessment Scan', subtitle: 'A combined view of recorded assessments, results, and suggested next steps',
    back: 'Back to assessments', loading: 'Reviewing assessment history and preparing your scan...',
    error: 'Assessment history could not be loaded. Please try again.',
    noData: 'There is no assessment history to scan yet.', start: 'Start your first assessment',
    noCompleted: 'Complete at least one assessment to generate an analytical report.',
    history: 'Assessment history', completed: 'Completed', inProgress: 'In progress', abandoned: 'Abandoned',
    chart: 'Latest RIASEC score chart', chartNote: 'Scores use a 1–5 scale. This chart ranks interests; it does not measure deficits or disorders.',
    trendTitle: 'Results across completed assessments', trendNote: 'Only attempts with the same version, age band, and scoring algorithm are compared.', trendNeedMore: 'At least two completed, comparable assessments are needed to show a trend.',
    report: 'Analytical report', reportPending: 'A report for the latest completed assessment is not available yet.',
    reportLink: 'View full report', suggestions: 'Suggested next steps',
    suggestionIntro: 'These suggestions use only available assessment data and can become more complete after additional assessments.',
    planned: 'Planned for a future release', tests: 'Complete your personal assessment picture',
    testList: 'IQ, EQ, stress, social anxiety, communication skills, and personality assessments are planned but are not active yet.',
    noScores: 'No score data is available for this assessment.',
    dimension: { R: 'Realistic', I: 'Investigative', A: 'Artistic', S: 'Social', E: 'Enterprising', C: 'Conventional' },
    recommendation: {
      R: 'Explore hands-on activities, making things, tools, and practical processes.',
      I: 'Explore analytical, research-oriented, and problem-solving activities.',
      A: 'Try creative activities, design, and developing original ideas.',
      S: 'Explore teaching, guidance, and collaborative activities.',
      E: 'Explore organizing, influencing, negotiation, and group leadership.',
      C: 'Explore structured, data-oriented activities that reward accuracy and order.',
    },
  },
  ar: {
    brand: 'TOOKEPA · التقييم', riasecLabel: 'تقييم RIASEC',
    title: 'الفحص الشامل للتقييم', subtitle: 'عرض موحد للتقييمات المسجلة والنتائج والخطوات المقترحة',
    back: 'العودة إلى التقييمات', loading: 'جارٍ مراجعة السجل وإعداد الفحص...',
    error: 'تعذر تحميل سجل التقييمات. يرجى المحاولة مجدداً.',
    noData: 'لا يوجد سجل تقييمات للفحص بعد.', start: 'ابدأ أول تقييم',
    noCompleted: 'يلزم إكمال تقييم واحد على الأقل لإنشاء التقرير التحليلي.',
    history: 'سجل التقييمات', completed: 'مكتمل', inProgress: 'قيد التنفيذ', abandoned: 'متوقف',
    chart: 'مخطط أحدث نتيجة RIASEC', chartNote: 'الدرجات من ١ إلى ٥؛ يعرض المخطط ترتيب الاهتمامات ولا يقيس الاضطرابات أو أوجه القصور.',
    trendTitle: 'اتجاه النتائج عبر التقييمات المكتملة', trendNote: 'تتم مقارنة المحاولات ذات الإصدار والفئة العمرية وخوارزمية التقييم نفسها فقط.', trendNeedMore: 'يلزم تقييمان مكتملان قابلان للمقارنة على الأقل لعرض الاتجاه.',
    report: 'التقرير التحليلي', reportPending: 'لا يتوفر تقرير لأحدث تقييم مكتمل بعد.',
    reportLink: 'عرض التقرير الكامل', suggestions: 'الخطوات التالية المقترحة',
    suggestionIntro: 'تعتمد هذه الاقتراحات على البيانات المتاحة فقط، ويمكن استكمالها بعد إجراء تقييمات إضافية.',
    planned: 'مخطط لإصدار لاحق', tests: 'استكمال صورة التقييم الشخصي',
    testList: 'اختبارات IQ وEQ والتوتر والقلق الاجتماعي والتواصل والشخصية مخططة لكنها غير مفعلة حالياً.',
    noScores: 'لا توجد درجات متاحة لهذا التقييم.',
    dimension: { R: 'عملي', I: 'استقصائي', A: 'فني', S: 'اجتماعي', E: 'ريادي', C: 'تقليدي' },
    recommendation: {
      R: 'استكشف الأنشطة العملية وصناعة الأشياء واستخدام الأدوات والعمليات الملموسة.',
      I: 'استكشف الأنشطة التحليلية والبحثية وحل المشكلات.',
      A: 'جرّب الأنشطة الإبداعية والتصميم وتطوير الأفكار.',
      S: 'استكشف التعليم والإرشاد والعمل التعاوني.',
      E: 'استكشف التنظيم والتأثير والتفاوض وقيادة المجموعات.',
      C: 'استكشف الأنشطة المنظمة والمعتمدة على البيانات والدقة.',
    },
  },
  zh: {
    brand: 'TOOKEPA · 评估', riasecLabel: 'RIASEC 测评',
    title: '综合评估扫描', subtitle: '汇总已记录的测评、结果与后续建议',
    back: '返回测评', loading: '正在检查测评记录并生成扫描结果...',
    error: '无法加载测评记录，请重试。',
    noData: '目前没有可供扫描的测评记录。', start: '开始首次测评',
    noCompleted: '至少完成一项测评后才能生成分析报告。',
    history: '测评记录', completed: '已完成', inProgress: '进行中', abandoned: '已中止',
    chart: '最新 RIASEC 分数图', chartNote: '分数范围为 1–5。图表用于排列兴趣，不代表缺陷或障碍。',
    trendTitle: '已完成测评的结果趋势', trendNote: '仅比较版本、年龄组和评分算法相同的测评记录。', trendNeedMore: '至少需要两次可比较的已完成测评才能显示趋势。',
    report: '分析报告', reportPending: '最新已完成测评的报告暂不可用。',
    reportLink: '查看完整报告', suggestions: '后续建议',
    suggestionIntro: '建议仅依据现有数据；完成更多测评后，分析内容可以进一步完善。',
    planned: '计划在后续版本推出', tests: '完善个人评估画像',
    testList: 'IQ、EQ、压力、社交焦虑、沟通能力和人格测评已列入计划，目前尚未启用。',
    noScores: '此测评暂无可显示的分数。',
    dimension: { R: '现实型', I: '研究型', A: '艺术型', S: '社会型', E: '企业型', C: '常规型' },
    recommendation: {
      R: '进一步探索动手实践、制作、工具和具体流程相关活动。',
      I: '进一步探索分析、研究和解决问题相关活动。',
      A: '尝试创意活动、设计和原创想法。',
      S: '探索教学、指导和协作活动。',
      E: '探索组织、影响、谈判和团队领导活动。',
      C: '探索结构清晰、数据导向且重视准确性的活动。',
    },
  },
} as const;

export default function AssessmentScanPage() {
  const router = useRouter();
  const { locale, direction } = useLocale();
  const copy = COPY[locale as keyof typeof COPY] ?? COPY.en;
  const [history, setHistory] = useState<Assessment[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    const controller = new AbortController();
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';

    async function load() {
      try {
        const response = await fetch(apiBase + '/assessment/history', {
          headers: { Authorization: 'Bearer ' + token },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('ASSESSMENT_HISTORY_FAILED');
        const records = await response.json() as Assessment[];
        setHistory(Array.isArray(records) ? records : []);

        const latestCompleted = (Array.isArray(records) ? records : [])
          .find((record) => record.status === 'COMPLETED');
        if (!latestCompleted) return;

        const latestReportResponse = await fetch(apiBase + '/reports/me', {
          headers: { Authorization: 'Bearer ' + token },
          signal: controller.signal,
        });
        if (!latestReportResponse.ok) throw new Error('REPORT_LOOKUP_FAILED');
        const latestReport = await latestReportResponse.json() as Report | null;
        if (latestReport?.assessmentId === latestCompleted.id) {
          setReport(latestReport);
          return;
        }

        const generateResponse = await fetch(apiBase + '/reports/generate', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ assessmentId: latestCompleted.id }),
          signal: controller.signal,
        });
        if (generateResponse.ok) setReport(await generateResponse.json() as Report);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [router, locale]);

  const latestCompleted = history.find((record) => record.status === 'COMPLETED') ?? null;
  const scores = useMemo(() => {
    const reportScores = report?.payload?.scores;
    if (reportScores) return reportScores;
    return Object.fromEntries((latestCompleted?.scores ?? []).map((score) => [score.dimension, score.value])) as Partial<Record<Dimension, number>>;
  }, [latestCompleted, report]);

  const ranked = DIMENSIONS
    .map((dimension) => ({ dimension, value: scores[dimension] }))
    .filter((item): item is { dimension: Dimension; value: number } => typeof item.value === 'number' && Number.isFinite(item.value) && item.value >= 1 && item.value <= 5)
    .sort((a, b) => b.value - a.value);

  const latestAlgorithm = latestCompleted?.scores[0]?.algorithmVersion;
  const comparableHistory = [...history]
    .filter((record) => record.status === 'COMPLETED' && record.band === latestCompleted?.band && record.formId === latestCompleted?.formId)
    .filter((record) => record.scores.length === DIMENSIONS.length &&
      new Set(record.scores.map((score) => score.dimension)).size === DIMENSIONS.length &&
      record.scores.every((score) => score.algorithmVersion === latestAlgorithm))
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
  const trendColors = ['#b99ae8', '#e19bc4', '#a6c7ed', '#e7c48b', '#9fd3c2', '#d8a6a6'];
  const trendSeries = DIMENSIONS.map((dimension, seriesIndex) => {
    const values = comparableHistory.map((record) =>
      record.scores.find((score) => score.dimension === dimension)?.value ?? null,
    );
    const path = values.map((value, index) => {
      if (value === null || !Number.isFinite(value)) return '';
      const x = comparableHistory.length === 1 ? 300 : 32 + (index * 536) / (comparableHistory.length - 1);
      const y = 174 - (((value - 1) / 4) * 136);
      return (index === 0 ? 'M' : 'L') + x + ' ' + y;
    }).filter(Boolean).join(' ');
    return { dimension, color: trendColors[seriesIndex], values, path };
  });

  const statusLabel = (status: Assessment['status']) => status === 'COMPLETED'
    ? copy.completed
    : status === 'IN_PROGRESS' ? copy.inProgress : copy.abandoned;
  const dateLocale = locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar' : locale === 'zh' ? 'zh-CN' : 'en';

  return (
    <main dir={direction} className="mx-auto w-full max-w-6xl space-y-5 pb-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white">
        <span aria-hidden="true">{direction === 'rtl' ? '→' : '←'}</span>{copy.back}
      </Link>

      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-8 sm:px-8 sm:py-10">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.15em] text-white/60">{copy.brand}</p>
            <h1 className="mt-3 text-2xl font-semibold leading-relaxed text-white sm:text-3xl">{copy.title}</h1>
            <p className="mt-3 text-sm leading-7 text-white/75">{copy.subtitle}</p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white">
            <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
              <circle cx="12" cy="12" r="4" /><path d="M12 8v8M8 12h8" />
            </svg>
          </div>
        </div>
      </section>

      {loading && <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.045] p-6 text-sm text-white/60">{copy.loading}</div>}
      {error && <div role="alert" className="rounded-xl border border-rose-300/25 bg-rose-300/10 p-4 text-sm text-rose-100">{copy.error}</div>}

      {!loading && !error && history.length === 0 && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-7 text-center">
          <p className="text-sm text-white/75">{copy.noData}</p>
          <Link href="/assessment" className="mt-5 inline-flex rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-5 py-2.5 text-sm font-semibold text-white">{copy.start}</Link>
        </section>
      )}

      {!loading && history.length > 0 && (
        <>
          <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-white">{copy.chart}</h2>
              <p className="mt-2 text-xs leading-6 text-white/50">{copy.chartNote}</p>
              {ranked.length === 0 ? <p className="mt-6 text-sm text-white/55">{copy.noScores}</p> : (
                <div className="mt-6 space-y-4">
                  {ranked.map(({ dimension, value }) => (
                    <div key={dimension} className="grid grid-cols-[minmax(5rem,0.8fr)_minmax(0,2fr)_2.5rem] items-center gap-3">
                      <span className="text-xs text-white/75">{copy.dimension[dimension]}</span>
                      <div className="h-3 overflow-hidden rounded-full bg-white/10" dir="ltr">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e]" style={{ width: ((value / 5) * 100) + '%' }} />
                      </div>
                      <span dir="ltr" className="text-end text-xs tabular-nums text-white/70">{formatNumber(value, locale)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-white">{copy.suggestions}</h2>
              <p className="mt-2 text-xs leading-6 text-white/50">{copy.suggestionIntro}</p>
              {ranked.length > 0 ? (
                <ol className="mt-4 space-y-3">
                  {ranked.slice(0, 3).map(({ dimension }) => (
                    <li key={dimension} className="rounded-xl border border-white/10 bg-black/10 p-3">
                      <p className="text-xs font-semibold text-white">{copy.dimension[dimension]}</p>
                      <p className="mt-1 text-xs leading-6 text-white/65">{copy.recommendation[dimension]}</p>
                    </li>
                  ))}
                </ol>
              ) : <p className="mt-4 text-sm text-white/55">{copy.noCompleted}</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-white">{copy.trendTitle}</h2>
            <p className="mt-2 text-xs leading-6 text-white/50">{copy.trendNote}</p>
            {comparableHistory.length < 2 ? (
              <p className="mt-4 text-sm text-white/55">{copy.trendNeedMore}</p>
            ) : (
              <>
                <svg viewBox="0 0 600 210" role="img" aria-label={copy.trendTitle} className="mt-5 w-full overflow-visible">
                  {[1, 2, 3, 4, 5].map((value) => {
                    const y = 174 - (((value - 1) / 4) * 136);
                    return <g key={value}><line x1="32" y1={y} x2="568" y2={y} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 5" /><text x="18" y={y + 4} fill="rgba(255,255,255,0.5)" fontSize="10" textAnchor="middle">{value}</text></g>;
                  })}
                  {trendSeries.map((series) => (
                    <g key={series.dimension}>
                      <path d={series.path} fill="none" stroke={series.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      {series.values.map((value, index) => {
                        if (value === null || !Number.isFinite(value)) return null;
                        const x = comparableHistory.length === 1 ? 300 : 32 + (index * 536) / (comparableHistory.length - 1);
                        const y = 174 - (((value - 1) / 4) * 136);
                        return <circle key={index} cx={x} cy={y} r="3.5" fill={series.color} />;
                      })}
                    </g>
                  ))}
                </svg>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                  {trendSeries.map((series) => (
                    <span key={series.dimension} className="inline-flex items-center gap-2 text-[11px] text-white/65">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: series.color }} />
                      {copy.dimension[series.dimension]}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex justify-between text-[10px] text-white/45">
                  <span>{new Date(comparableHistory[0].startedAt).toLocaleDateString(dateLocale)}</span>
                  <span>{new Date(comparableHistory[comparableHistory.length - 1].startedAt).toLocaleDateString(dateLocale)}</span>
                </div>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-white">{copy.report}</h2>
            {report ? (
              <>
                <p className="mt-3 line-clamp-5 whitespace-pre-wrap text-sm leading-7 text-white/70">{report.payload?.text || copy.reportPending}</p>
                <Link href={'/report/' + encodeURIComponent(report.id)} className="mt-4 inline-flex rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10">{copy.reportLink}</Link>
              </>
            ) : <p className="mt-3 text-sm leading-7 text-white/55">{copy.noCompleted} {copy.reportPending}</p>}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-white">{copy.history}</h2>
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1 text-xs text-white/65">{formatNumber(history.length, locale)}</span>
            </div>
            <div className="mt-4 divide-y divide-white/10">
              {history.map((record) => (
                <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">{copy.riasecLabel + ' · ' + record.band.replace('BAND_', '').replaceAll('_', '–')}</p>
                    <p className="mt-1 text-xs text-white/45">{new Date(record.startedAt).toLocaleDateString(dateLocale)}</p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1 text-xs text-white/65">{statusLabel(record.status)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.025] p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-white/55">{copy.planned}</span>
              <h2 className="text-base font-semibold text-white">{copy.tests}</h2>
            </div>
            <p className="mt-3 text-sm leading-7 text-white/60">{copy.testList}</p>
          </section>
        </>
      )}
    </main>
  );
}
