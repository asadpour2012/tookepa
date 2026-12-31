'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { saveUser, type AuthUser } from '@/lib/auth';
import { useLocale } from '@/i18n/LocaleProvider';

type GoalDraft = { key: number; title: string; targetMonths: string; description: string };
type CalendarParts = { day: string; month: string; year: string };

type OnboardingResponse = {
  complete: boolean;
  profile: {
    firstName: string | null;
    lastName: string | null;
    birthDate: string | null;
    province: string | null;
    city: string | null;
  };
  goals: Array<{ id: string; title: string; targetMonths: number; description: string | null }>;
};

function formatDigits(value: string | number, locale: string): string {
  return locale === 'fa' ? String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]) : String(value);
}

function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)));
}

function calendarParts(isoDate: string, persian: boolean): CalendarParts {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  const formatter = new Intl.DateTimeFormat(
    persian ? 'en-US-u-ca-persian-nu-latn' : 'en-US-u-ca-gregory-nu-latn',
    { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' },
  );
  const parts = formatter.formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { day: values.day ?? '', month: values.month ?? '', year: values.year ?? '' };
}

function currentCalendarYear(persian: boolean): number {
  return Number(new Intl.DateTimeFormat(
    persian ? 'en-US-u-ca-persian-nu-latn' : 'en-US-u-ca-gregory-nu-latn',
    { timeZone: 'UTC', year: 'numeric' },
  ).format(new Date()));
}

function calendarDateToIso(dayInput: string, monthInput: string, yearInput: string, persian: boolean): string | null {
  const day = Number(dayInput);
  const month = Number(monthInput);
  const year = Number(yearInput);
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year) ||
      day < 1 || day > 31 || month < 1 || month > 12 || year < (persian ? 1200 : 1900) || year > currentCalendarYear(persian)) {
    return null;
  }

  if (!persian) {
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
      ? date.toISOString().slice(0, 10)
      : null;
  }

  const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
    timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
  });
  const start = Date.UTC(year + 621, 0, 1);
  const end = Date.UTC(year + 623, 0, 1);
  for (let timestamp = start; timestamp < end; timestamp += 86400000) {
    const date = new Date(timestamp);
    const values = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
    if (Number(values.year) === year && Number(values.month) === month && Number(values.day) === day) {
      return date.toISOString().slice(0, 10);
    }
  }
  return null;
}

const COPY = {
  fa: {
    eyebrow: 'به توکپا خوش آمدید',
    title: 'برای شروع، نیاز است با شما آشنا شویم...',
    description: 'این سه مرحله مسیر شروع و ادامه رشد شما در توکپا را مشخص می‌کنند.',
    stepOne: 'اطلاعات فردی',
    stepTwo: 'هدف‌ها و آرزوها',
    stepThree: 'نقشه راه',
    firstName: 'نام',
    lastName: 'نام خانوادگی',
    birthDate: 'تاریخ تولد',
    province: 'نام استان',
    city: 'نام شهر',
    continue: 'ذخیره و ادامه',
    goalHeading: 'دوست دارید به چه چیزهایی برسید؟',
    goalDescription: 'فعلا می‌توانید ۳ هدف یا آرزو ثبت کنید. در ماه های بعد، امکان افزایش این تعداد تا ۲۰ گزینه فراهم می‌شود.',
    goalProgress: (count: number) => `${formatDigits(count, 'fa')}/۳`,
    goal: 'هدف یا آرزو',
    goalPlaceholder: 'مثلاً یادگیری یک مهارت جدید',
    months: 'ماه',
    maxExpectation: 'حداکثر انتظار (ماه)',
    goalDetails: 'توضیحات',
    goalDetailsPlaceholder: 'جزئیات یا نتیجه‌ای که می‌خواهید به آن برسید...',
    addGoal: 'ثبت آرزو و افزودن مورد بعدی',
    remove: 'حذف',
    finish: 'ذخیره هدف‌ها و ادامه',
    roadmapTitle: 'مسیر رشد شما در توکپا',
    roadmapIntro: 'این مسیر یک چرخه پیوسته است؛ با شناخت بهتر خودتان شروع می‌کنید، اقدام می‌کنید، نتیجه را می‌سنجید و مسیرتان را تا رسیدن به خواسته‌هایتان به‌روز می‌کنید.',
    roadmapTestTitle: 'انجام آزمون‌های شناختی و شخصیتی',
    roadmapTestBody: 'ابتدا آزمون‌های IQ، EQ، شخصیت، سن ذهنی، اضطراب اجتماعی و آزمون‌های متناسب با شرایطتان را انجام می‌دهید.',
    roadmapReportTitle: 'دریافت گزارش تحلیلی پس از هر آزمون',
    roadmapReportBody: 'پس از هر آزمون، گزارشی تحلیلی دریافت می‌کنید. نقاط قوت و زمینه‌های قابل‌بهبود شما در ارتباط با هدف‌ها و آرزوهایتان بررسی می‌شوند.',
    roadmapRoutineTitle: 'مدیریت روتین روزانه',
    roadmapRoutineBody: 'روتین روزانه دلخواهتان را تنظیم و مدیریت می‌کنید؛ وظایف و اقدام‌های روزانه به حرکت شما در مسیر هدف‌ها کمک می‌کنند.',
    roadmapCycleTitle: 'ارزیابی دوباره پس از ۳۰ روز',
    roadmapCycleBody: 'پس از گذشت ۳۰ روز، مجموعه‌ای متفاوت از آزمون‌ها را انجام می‌دهید تا تغییرات و پیشرفتتان سنجیده شود. سپس گزارش و روتین شما به‌روز می‌شود و این چرخه تا رسیدن به هدف‌ها و آرزوهایتان ادامه پیدا می‌کند.',
    enterDashboard: 'متوجه شدم؛ ورود به پنل',
    saving: 'در حال ذخیره...',
    loading: 'در حال آماده‌سازی فرم‌ها...',
    error: 'دریافت یا ذخیره اطلاعات انجام نشد. لطفاً دوباره تلاش کنید.',
    retry: 'تلاش دوباره',
    back: 'بازگشت به اطلاعات فردی',
    backToGoals: 'بازگشت به هدف‌ها',
    day: 'روز',
    month: 'ماه',
    year: 'سال شمسی',
    increase: 'افزایش',
    decrease: 'کاهش',
    monthsValidationError: 'مدت باید عدد صحیحی بین ۱ تا ۶۰۰ ماه باشد.',
    goalValidationError: 'لطفاً عنوان آرزو را حداقل با ۲ نویسه وارد کنید.',
    goalDetailsValidationError: 'لطفاً توضیحات هدف یا آرزو را وارد کنید.',
    profileValidationError: 'لطفاً همه اطلاعات فردی را کامل و تاریخ تولد را به‌درستی وارد کنید.',
    aspirationLimit: 'در این مرحله حداکثر ۳ آرزو می‌توانید ثبت کنید.',
    draftNotSaved: 'برای ثبت آرزوی واردشده، ابتدا دکمه «ثبت آرزو و افزودن مورد بعدی» را بزنید.',
  },
  en: {
    eyebrow: 'Welcome to Tookepa',
    title: 'Let’s get to know you',
    description: 'These three steps introduce your personal growth journey in Tookepa.',
    stepOne: 'Personal details',
    stepTwo: 'Goals & aspirations',
    stepThree: 'Your roadmap',
    firstName: 'First name',
    lastName: 'Last name',
    birthDate: 'Date of birth',
    province: 'Province',
    city: 'City',
    continue: 'Save and continue',
    goalHeading: 'What would you like to achieve?',
    goalDescription: 'You can add 3 aspirations at this stage. In the coming months, you will be able to increase this to 20.',
    goalProgress: (count: number) => `${count}/3`,
    goal: 'Goal or aspiration',
    goalPlaceholder: 'For example, learn a new language',
    months: 'months',
    maxExpectation: 'Maximum expected time (months)',
    goalDetails: 'Description',
    goalDetailsPlaceholder: 'Add details about what you want to achieve...',
    addGoal: 'Save aspiration and add another',
    remove: 'Remove',
    finish: 'Save goals and continue',
    roadmapTitle: 'Your Tookepa growth roadmap',
    roadmapIntro: 'Your journey is a continuous cycle: understand yourself, take action, measure progress, and refine your path until you reach your aspirations.',
    roadmapTestTitle: 'Complete assessments',
    roadmapTestBody: 'Start with IQ, EQ, personality, mental-age, social-anxiety, and other assessments suited to your needs.',
    roadmapReportTitle: 'Receive an analytical report after each test',
    roadmapReportBody: 'Each assessment produces an analytical report that reviews your strengths and areas for improvement in relation to your goals and aspirations.',
    roadmapRoutineTitle: 'Manage your daily routine',
    roadmapRoutineBody: 'Build and manage a daily routine that suits you. Your daily tasks and actions help turn your goals into consistent progress.',
    roadmapCycleTitle: 'Reassess after 30 days',
    roadmapCycleBody: 'After 30 days, take a different set of assessments to measure changes and progress. Your report and routine are then updated, and the cycle continues until you reach your goals.',
    enterDashboard: 'Got it; enter dashboard',
    saving: 'Saving...',
    loading: 'Preparing your forms...',
    error: 'Could not load or save your information. Please try again.',
    retry: 'Retry',
    back: 'Back to personal details',
    backToGoals: 'Back to goals',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    increase: 'Increase',
    decrease: 'Decrease',
    monthsValidationError: 'Enter a whole number between 1 and 600 months.',
    goalValidationError: 'Please enter an aspiration title with at least 2 characters.',
    goalDetailsValidationError: 'Please enter a description for this goal or aspiration.',
    profileValidationError: 'Please complete all personal information and enter a valid birth date.',
    aspirationLimit: 'You can add up to 3 aspirations at this stage.',
    draftNotSaved: 'Save the current aspiration before continuing.',
  },
  ar: {
    eyebrow: 'مرحباً بك في توكيبا',
    title: 'لنتعرف عليك أكثر',
    description: 'تعرّفك هذه الخطوات الثلاث على رحلة نموك في توكيبا.',
    stepOne: 'المعلومات الشخصية',
    stepTwo: 'الأهداف والطموحات',
    stepThree: 'خطة الطريق',
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    birthDate: 'تاريخ الميلاد',
    province: 'المحافظة',
    city: 'المدينة',
    continue: 'حفظ ومتابعة',
    goalHeading: 'ما الذي ترغب في تحقيقه؟',
    goalDescription: 'يمكنك إضافة 3 طموحات في هذه المرحلة، وستتمكن خلال الأشهر القادمة من زيادة العدد إلى 20.',
    goalProgress: (count: number) => `${count}/3`,
    goal: 'الهدف أو الطموح',
    goalPlaceholder: 'اكتب هدفك',
    months: 'شهر',
    maxExpectation: 'المدة القصوى المتوقعة (بالأشهر)',
    goalDetails: 'التفاصيل',
    goalDetailsPlaceholder: 'اكتب تفاصيل ما ترغب في تحقيقه...',
    addGoal: 'حفظ الطموح وإضافة آخر',
    remove: 'حذف',
    finish: 'حفظ الأهداف والمتابعة',
    roadmapTitle: 'خطة نموك في توكيبا',
    roadmapIntro: 'رحلتك دورة مستمرة: تعرف على نفسك، واتخذ خطوات عملية، وقِس تقدمك، وطوّر مسارك حتى تحقق طموحاتك.',
    roadmapTestTitle: 'إجراء الاختبارات',
    roadmapTestBody: 'ابدأ باختبارات الذكاء IQ والذكاء العاطفي EQ والشخصية والعمر العقلي والقلق الاجتماعي وغيرها مما يناسب احتياجاتك.',
    roadmapReportTitle: 'تقرير تحليلي بعد كل اختبار',
    roadmapReportBody: 'بعد كل اختبار تحصل على تقرير تحليلي يراجع نقاط قوتك والجوانب التي تحتاج إلى تطوير، ويربطها بأهدافك وطموحاتك.',
    roadmapRoutineTitle: 'إدارة روتينك اليومي',
    roadmapRoutineBody: 'أنشئ روتينك اليومي المفضل وأدره. تساعدك المهام والخطوات اليومية على التقدم بثبات نحو أهدافك.',
    roadmapCycleTitle: 'إعادة التقييم بعد 30 يوماً',
    roadmapCycleBody: 'بعد 30 يوماً، أجرِ مجموعة مختلفة من الاختبارات لقياس التغير والتقدم. ثم يتم تحديث تقريرك وروتينك، وتتكرر الدورة حتى تحقق أهدافك.',
    enterDashboard: 'فهمت؛ دخول لوحة التحكم',
    saving: 'جارٍ الحفظ...',
    loading: 'جارٍ إعداد النماذج...',
    error: 'تعذر تحميل المعلومات أو حفظها. حاول مرة أخرى.',
    retry: 'إعادة المحاولة',
    back: 'العودة إلى المعلومات الشخصية',
    backToGoals: 'العودة إلى الأهداف',
    day: 'اليوم',
    month: 'الشهر',
    year: 'السنة',
    increase: 'زيادة',
    decrease: 'تقليل',
    monthsValidationError: 'يجب إدخال عدد صحيح بين 1 و600 شهر.',
    goalValidationError: 'يرجى إدخال عنوان للطموح لا يقل عن حرفين.',
    goalDetailsValidationError: 'يرجى إدخال وصف لهذا الهدف أو الطموح.',
    profileValidationError: 'يرجى إكمال جميع المعلومات الشخصية وإدخال تاريخ ميلاد صحيح.',
    aspirationLimit: 'يمكنك إضافة 3 طموحات كحد أقصى في هذه المرحلة.',
    draftNotSaved: 'يرجى حفظ الطموح الحالي قبل المتابعة.',
  },
  zh: {
    eyebrow: '欢迎来到 Tookepa',
    title: '让我们进一步了解您',
    description: '这三个步骤将帮助您了解在 Tookepa 的个人成长路径。',
    stepOne: '个人信息',
    stepTwo: '目标与愿望',
    stepThree: '成长路线图',
    firstName: '名字',
    lastName: '姓氏',
    birthDate: '出生日期',
    province: '省份',
    city: '城市',
    continue: '保存并继续',
    goalHeading: '您希望实现什么？',
    goalDescription: '目前可以添加 3 个愿望，未来几个月内可将数量增加到 20 个。',
    goalProgress: (count: number) => `${count}/3`,
    goal: '目标或愿望',
    goalPlaceholder: '填写您的目标',
    months: '个月',
    maxExpectation: '最长预期时间（月）',
    goalDetails: '说明',
    goalDetailsPlaceholder: '补充您希望实现的具体内容...',
    addGoal: '保存愿望并添加下一个',
    remove: '删除',
    finish: '保存目标并继续',
    roadmapTitle: '您的 Tookepa 成长路线图',
    roadmapIntro: '这是一段持续循环的旅程：认识自己、采取行动、衡量进步，并不断调整路径，直到实现目标。',
    roadmapTestTitle: '完成测评',
    roadmapTestBody: '首先完成 IQ、EQ、人格、心理年龄、社交焦虑及其他适合您的测评。',
    roadmapReportTitle: '每项测评后获取分析报告',
    roadmapReportBody: '每次测评后，您都会收到分析报告，了解与目标和愿望相关的优势及待提升领域。',
    roadmapRoutineTitle: '管理每日习惯计划',
    roadmapRoutineBody: '制定并管理适合自己的日常计划，通过每日任务和行动持续向目标迈进。',
    roadmapCycleTitle: '30 天后重新评估',
    roadmapCycleBody: '30 天后完成一组不同的测评，以衡量变化和进步。随后更新报告与日常计划，并持续这一循环，直到实现目标。',
    enterDashboard: '我明白了，进入控制台',
    saving: '正在保存...',
    loading: '正在准备表单...',
    error: '无法加载或保存信息，请重试。',
    retry: '重试',
    back: '返回个人信息',
    backToGoals: '返回目标',
    day: '日',
    month: '月',
    year: '年',
    increase: '增加',
    decrease: '减少',
    monthsValidationError: '请输入 1 到 600 之间的整数（月）。',
    goalValidationError: '请输入至少包含 2 个字符的愿望名称。',
    goalDetailsValidationError: '请输入此目标或愿望的说明。',
    profileValidationError: '请填写完整的个人信息并输入有效的出生日期。',
    aspirationLimit: '此阶段最多可以添加 3 个愿望。',
    draftNotSaved: '请先保存当前愿望，然后再继续。',
  },
} as const;

const inputClass = 'h-10 w-full min-w-0 rounded-lg border border-[#d8d4e2] bg-white px-3 py-2 text-sm text-[#252338] outline-none transition focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10';
const labelClass = 'mb-1.5 block text-[13px] font-semibold text-[#373148]';

function NumericStepper({ value, onChange, min, max, maxLength, locale, ariaLabel, increaseLabel, decreaseLabel, invalid = false }: {
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  maxLength: number;
  locale: string;
  ariaLabel: string;
  increaseLabel: string;
  decreaseLabel: string;
  invalid?: boolean;
}) {
  function adjust(delta: number) {
    const current = value === '' ? (delta > 0 ? min - 1 : min) : Number(value);
    const next = Math.min(max, Math.max(min, current + delta));
    onChange(String(next));
  }

  return (
    <div className="flex min-w-0 items-stretch gap-1">
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={maxLength}
        value={formatDigits(value, locale)}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        onChange={(event) => onChange(normalizeDigits(event.target.value).replace(/[^0-9]/g, '').slice(0, maxLength))}
        className={`${inputClass} min-w-0 px-1 text-center tabular-nums`}
      />
      <div className="flex shrink-0 flex-col gap-0.5">
        <button type="button" aria-label={`${increaseLabel} ${ariaLabel}`} onClick={() => adjust(1)} className="grid h-[19px] w-6 place-items-center rounded border border-[#d8d4e2] bg-white text-xs leading-none text-[#514078] hover:bg-[#f0ecf7]">+</button>
        <button type="button" aria-label={`${decreaseLabel} ${ariaLabel}`} onClick={() => adjust(-1)} className="grid h-[19px] w-6 place-items-center rounded border border-[#d8d4e2] bg-white text-xs leading-none text-[#514078] hover:bg-[#f0ecf7]">−</button>
      </div>
    </div>
  );
}

function StepMarker({ number, label, active, complete, canVisit, onClick, locale }: { number: number; label: string; active: boolean; complete: boolean; canVisit: boolean; onClick: () => void; locale: string }) {
  return (
    <button type="button" onClick={onClick} disabled={!canVisit} aria-current={active ? 'step' : undefined} className="relative z-10 flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center disabled:cursor-not-allowed">
      <span className={`relative z-10 grid h-9 w-9 place-items-center rounded-full border-2 text-sm font-bold transition-colors ${active || complete ? 'border-white bg-white text-[#39296a] shadow-md' : 'border-white/55 bg-[#39296a] text-white'}`}>
        {complete ? (
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        ) : formatDigits(number, locale)}
      </span>
      <span className={`text-[11px] font-semibold leading-4 sm:text-xs ${active || complete ? 'text-white' : 'text-white/65'}`}>{label}</span>
    </button>
  );
}

export function AccountOnboardingWizard() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale];
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [profileValidationError, setProfileValidationError] = useState(false);
  const [complete, setComplete] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeOnboarding = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => setComplete(true), 480);
  };
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [maxStepReached, setMaxStepReached] = useState<1 | 2 | 3>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const nextGoalKey = useRef(1);
  const [goals, setGoals] = useState<GoalDraft[]>([]);
  const [draftGoal, setDraftGoal] = useState({ title: '', targetMonths: '3', description: '' });
  const [goalValidationError, setGoalValidationError] = useState('');

  async function load() {
    setLoading(true);
    setError(false);
    try {
      const data = await apiFetch<OnboardingResponse>('/users/me/onboarding');
      setComplete(data.complete);
      setFirstName(data.profile.firstName ?? '');
      setLastName(data.profile.lastName ?? '');
      if (data.profile.birthDate) {
        const parts = calendarParts(data.profile.birthDate, locale === 'fa');
        setBirthDay(parts.day);
        setBirthMonth(parts.month);
        setBirthYear(parts.year);
      } else {
        setBirthDay('');
        setBirthMonth('');
        setBirthYear('');
      }
      setProvince(data.profile.province ?? '');
      setCity(data.profile.city ?? '');
      const hasProfile = Boolean(data.profile.firstName && data.profile.lastName && data.profile.birthDate && data.profile.province && data.profile.city);
      const highestStep: 1 | 2 | 3 = data.goals.length ? 3 : hasProfile ? 2 : 1;
      setMaxStepReached(highestStep);
      setStep(highestStep);
      setGoals(data.goals.map((goal) => ({
        key: nextGoalKey.current++,
        title: goal.title,
        targetMonths: String(goal.targetMonths),
        description: goal.description ?? '',
      })));
      setDraftGoal({ title: '', targetMonths: '3', description: '' });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const birthDate = calendarDateToIso(birthDay, birthMonth, birthYear, locale === 'fa');
    if (!firstName.trim() || !lastName.trim() || !province.trim() || !city.trim() || !birthDate) {
      setProfileValidationError(true);
      return;
    }
    setProfileValidationError(false);
    setSaving(true);
    setError(false);
    try {
      await apiFetch('/users/me/onboarding/profile', {
        method: 'PATCH',
        body: JSON.stringify({ firstName, lastName, birthDate, province, city }),
      });
      const session = await apiFetch<{ user: AuthUser }>('/auth/me');
      saveUser(session.user);
      setStep(2);
      setMaxStepReached((current) => current < 2 ? 2 : current);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  async function saveGoals(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (draftGoal.title.trim() || draftGoal.description.trim()) {
      setGoalValidationError(copy.draftNotSaved);
      return;
    }
    if (goals.length === 0) {
      setGoalValidationError(copy.goalValidationError);
      return;
    }
    setGoalValidationError('');
    setSaving(true);
    setError(false);
    try {
      await apiFetch('/users/me/onboarding/goals', {
        method: 'PATCH',
        body: JSON.stringify({
          goals: goals.map(({ title, targetMonths, description }) => ({
            title,
            targetMonths: Number(targetMonths),
            description,
          })),
        }),
      });
      setStep(3);
      setMaxStepReached(3);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  function addDraftGoal() {
    const title = draftGoal.title.trim();
    const months = Number(draftGoal.targetMonths);
    if (title.length < 2) {
      setGoalValidationError(copy.goalValidationError);
      return;
    }
    if (!Number.isInteger(months) || months < 1 || months > 600) {
      setGoalValidationError(copy.monthsValidationError);
      return;
    }
    if (!draftGoal.description.trim()) {
      setGoalValidationError(copy.goalDetailsValidationError);
      return;
    }
    if (goals.length >= 3) {
      setGoalValidationError(copy.aspirationLimit);
      return;
    }
    setGoals((current) => [...current, {
      key: nextGoalKey.current++,
      title,
      targetMonths: String(months),
      description: draftGoal.description.trim(),
    }]);
    setDraftGoal({ title: '', targetMonths: '3', description: '' });
    setGoalValidationError('');
  }

  // Do not mount the onboarding dialog while the account state is being resolved.
  // This prevents a completed user's form from flashing before the API response arrives.
  if (loading || complete) return null;

  return (
    <div
      dir={direction}
      className={"fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-[#171323]/55 p-3 backdrop-blur-md sm:p-5 " + (isClosing ? "tk-modal-is-closing" : "tk-modal-is-opening")}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-onboarding-title"
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/70 bg-[#f7f6fb] text-[#252338] shadow-[0_24px_70px_rgba(12,8,28,0.38)] sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-3xl"
      >
        <div className={`shrink-0 bg-gradient-to-l from-[#39296a] to-[#83205e] text-white ${step === 2 ? 'px-4 py-3 sm:px-6 sm:py-3' : 'px-5 py-4 sm:px-7 sm:py-5'}`}>
          <p className="text-center text-[10px] font-semibold tracking-wide text-white/75">{copy.eyebrow}</p>
          <h1 id="account-onboarding-title" className={`text-center font-bold ${step === 2 ? 'mt-1 text-base sm:text-lg' : 'mt-1.5 text-lg sm:text-xl'}`}>{copy.title}</h1>
          {step !== 2 && <p className="mx-auto mt-1.5 max-w-xl text-center text-xs leading-6 text-white/80 sm:text-[13px]">{copy.description}</p>}
          <div className={`relative mx-auto flex max-w-sm items-start justify-between ${step === 2 ? 'mt-2.5' : 'mt-4'}`}>
            <div aria-hidden="true" className="absolute inset-x-[16.7%] top-[18px] z-0 h-px -translate-y-1/2 bg-white/35" />
            <StepMarker locale={locale} number={1} label={copy.stepOne} active={step === 1} complete={maxStepReached > 1} canVisit={maxStepReached >= 1} onClick={() => setStep(1)} />
            <StepMarker locale={locale} number={2} label={copy.stepTwo} active={step === 2} complete={maxStepReached > 2} canVisit={maxStepReached >= 2} onClick={() => setStep(2)} />
            <StepMarker locale={locale} number={3} label={copy.stepThree} active={step === 3} complete={false} canVisit={maxStepReached >= 3} onClick={() => setStep(3)} />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-48 flex-1 items-center justify-center p-6 text-sm text-[#68647a]">{copy.loading}</div>
        ) : error && !firstName && !lastName && !birthDay && !birthMonth && !birthYear && !province && !city ? (
          <div className="p-7 text-center">
            <p role="alert" className="text-sm text-red-700">{copy.error}</p>
            <button type="button" onClick={() => void load()} className="mt-4 rounded-lg bg-[#39296a] px-4 py-2.5 text-sm font-semibold text-white">{copy.retry}</button>
          </div>
        ) : step === 1 ? (
          <form noValidate onSubmit={saveProfile} className="tk-onboarding-sheet-in grid min-h-0 gap-4 overflow-y-auto p-5 sm:p-7">
            <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
              <label className="block min-w-0">
                <span className={labelClass}>{copy.firstName}</span>
                <input maxLength={80} autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} aria-invalid={profileValidationError && !firstName.trim()} className={inputClass} />
              </label>
              <label className="block min-w-0">
                <span className={labelClass}>{copy.lastName}</span>
                <input maxLength={80} autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} aria-invalid={profileValidationError && !lastName.trim()} className={inputClass} />
              </label>
              <div className="col-span-2">
                <span className={labelClass}>{copy.birthDate}</span>
                <div className="grid w-full grid-cols-3 gap-2">
                  <NumericStepper value={birthDay} onChange={setBirthDay} min={1} max={31} maxLength={2} locale={locale} ariaLabel={copy.day} increaseLabel={copy.increase} decreaseLabel={copy.decrease} invalid={profileValidationError && !calendarDateToIso(birthDay, birthMonth, birthYear, locale === 'fa')} />
                  <NumericStepper value={birthMonth} onChange={setBirthMonth} min={1} max={12} maxLength={2} locale={locale} ariaLabel={copy.month} increaseLabel={copy.increase} decreaseLabel={copy.decrease} invalid={profileValidationError && !calendarDateToIso(birthDay, birthMonth, birthYear, locale === 'fa')} />
                  <NumericStepper value={birthYear} onChange={setBirthYear} min={locale === 'fa' ? 1200 : 1900} max={currentCalendarYear(locale === 'fa')} maxLength={4} locale={locale} ariaLabel={copy.year} increaseLabel={copy.increase} decreaseLabel={copy.decrease} invalid={profileValidationError && !calendarDateToIso(birthDay, birthMonth, birthYear, locale === 'fa')} />
                </div>
              </div>
              <label className="block min-w-0">
                <span className={labelClass}>{copy.province}</span>
                <input maxLength={100} value={province} onChange={(event) => setProvince(event.target.value)} aria-invalid={profileValidationError && !province.trim()} className={inputClass} />
              </label>
              <label className="block min-w-0">
                <span className={labelClass}>{copy.city}</span>
                <input maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} aria-invalid={profileValidationError && !city.trim()} className={inputClass} />
              </label>
            </div>
            {profileValidationError && <p role="alert" className="text-xs text-red-700">{copy.profileValidationError}</p>}
            {error && <p role="alert" className="text-xs text-red-700">{copy.error}</p>}
            <button type="submit" disabled={saving} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-l from-[#83205e] to-[#39296a] px-4 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60">
              {saving ? (
                <span>{copy.saving}</span>
              ) : (
                <>
                  <span>{copy.continue}</span>
                  <svg viewBox="0 0 20 20" className={`h-4 w-4 ${direction === 'rtl' ? 'rotate-180' : ''}`} fill="none" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </>
              )}
            </button>
          </form>
        ) : step === 2 ? (
          <form noValidate onSubmit={saveGoals} className="tk-onboarding-sheet-in flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-3 sm:gap-3 sm:p-5">
            <div className="shrink-0">
              <h2 className="text-sm font-bold sm:text-base">{copy.goalHeading}</h2>
              <p className="mt-1 text-[11px] leading-4 text-[#716d80] sm:text-xs sm:leading-5">{copy.goalDescription}</p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 pe-0.5">
              {goals.length > 0 && (
                <div className="flex shrink-0 flex-wrap gap-1.5" aria-label={copy.goalHeading}>
                  {goals.map((goal) => (
                    <span key={goal.key} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#d8cce8] bg-[#eeeaf5] py-1 ps-2.5 pe-1 text-[11px] text-[#44345f] shadow-sm">
                      <span className="max-w-[190px] truncate font-semibold">{goal.title}</span>
                      <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] text-[#716783]">{formatDigits(goal.targetMonths, locale)} {copy.months}</span>
                      <button type="button" onClick={() => setGoals((current) => current.filter((item) => item.key !== goal.key))} aria-label={`${copy.remove}: ${goal.title}`} title={copy.remove} className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[#8b4568] transition hover:bg-white hover:text-[#a32655] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6a4c99]">
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {goals.length < 3 ? (
                <article className="shrink-0 rounded-xl border border-[#ded9e8] bg-white p-2.5 shadow-[0_4px_16px_rgba(57,41,106,0.05)] sm:p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(5.5rem,0.62fr)] gap-x-2 gap-y-2 sm:grid-cols-[minmax(0,1.5fr)_minmax(140px,0.7fr)]">
                    <label className="block min-w-0">
                      <span className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold text-[#514b61] sm:text-[11px]">
                        <span>{copy.goal}</span>
                        <span className="shrink-0 text-[10px] font-medium tabular-nums text-[#91899f]">({copy.goalProgress(goals.length)})</span>
                      </span>
                      <input minLength={2} maxLength={200} value={draftGoal.title} onChange={(event) => { setDraftGoal((current) => ({ ...current, title: event.target.value })); setGoalValidationError(''); }} placeholder={copy.goalPlaceholder} aria-invalid={Boolean(goalValidationError) && draftGoal.title.trim().length < 2} className={inputClass} />
                    </label>
                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-[11px] font-semibold text-[#514b61]">{copy.maxExpectation}</span>
                      <input type="text" inputMode="numeric" value={formatDigits(draftGoal.targetMonths, locale)} onChange={(event) => { setDraftGoal((current) => ({ ...current, targetMonths: normalizeDigits(event.target.value) })); setGoalValidationError(''); }} aria-invalid={goalValidationError === copy.monthsValidationError} className={inputClass} />
                    </label>
                    <label className="col-span-2 block min-w-0">
                      <span className="mb-1.5 block text-[11px] font-semibold text-[#514b61]">{copy.goalDetails}</span>
                      <textarea rows={2} aria-invalid={goalValidationError === copy.goalDetailsValidationError} maxLength={1000} value={draftGoal.description} onChange={(event) => { setDraftGoal((current) => ({ ...current, description: event.target.value })); setGoalValidationError(''); }} placeholder={copy.goalDetailsPlaceholder} className="h-14 min-h-14 w-full min-w-0 resize-none rounded-lg border border-[#d8d4e2] bg-white px-3 py-1.5 text-xs leading-5 text-[#252338] outline-none transition focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10 sm:h-16 sm:min-h-16 sm:text-sm" />
                    </label>
                  </div>
                  {goalValidationError && <p role="alert" className="mt-2 text-[11px] leading-4 text-red-700">{goalValidationError}</p>}
                  <button type="button" onClick={addDraftGoal} className="mt-2 flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#9b8cb5] bg-[#f8f6fb] px-4 text-xs font-semibold text-[#514078] transition hover:border-[#6b4b91] hover:bg-[#f0ecf7]">
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    {copy.addGoal}
                  </button>
                </article>
              ) : (
                <p className="shrink-0 rounded-lg bg-[#f0ecf7] px-3 py-2 text-center text-xs text-[#514078]">{copy.aspirationLimit}</p>
              )}
            </div>
            {error && <p role="alert" className="text-xs text-red-700">{copy.error}</p>}
            <div className="flex shrink-0 flex-row gap-2">
              <button type="button" disabled={saving} onClick={() => setStep(1)} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#d8d4e2] bg-white px-2 text-[11px] font-semibold text-[#514b61] disabled:opacity-60 sm:h-10 sm:px-4 sm:text-xs">
                <svg viewBox="0 0 20 20" className={`h-4 w-4 ${direction === 'rtl' ? 'rotate-180' : ''}`} fill="none" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {copy.back}
              </button>
              <button type="submit" disabled={saving || goals.length === 0} className="flex h-9 flex-[1.5] items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#83205e] to-[#39296a] px-4 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60">
                {saving ? <span>{copy.saving}</span> : (
                  <>
                    <span>{copy.finish}</span>
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="tk-onboarding-sheet-in flex min-h-0 flex-col gap-4 overflow-y-auto p-5 sm:p-7">
            <div className="shrink-0">
              <h2 className="text-base font-bold text-[#302846]">{copy.roadmapTitle}</h2>
            </div>
            <ol className="relative space-y-3 before:absolute before:bottom-5 before:start-[15px] before:top-5 before:w-px before:bg-[#d9cfe8]">
              {[
                { title: copy.roadmapTestTitle, body: copy.roadmapTestBody, icon: 'assessment' },
                { title: copy.roadmapReportTitle, body: copy.roadmapReportBody, icon: 'report' },
                { title: copy.roadmapRoutineTitle, body: copy.roadmapRoutineBody, icon: 'routine' },
                { title: copy.roadmapCycleTitle, body: copy.roadmapCycleBody, icon: 'cycle' },
              ].map((item, index) => (
                <li key={item.title} className="relative flex gap-3">
                  <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#d9cce9] bg-white text-xs font-bold tabular-nums text-[#6b4b91] shadow-sm">
                    {formatDigits(index + 1, locale)}
                  </span>
                  <div className="min-w-0 flex-1 rounded-xl border border-[#e4deec] bg-white px-3 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#f0ecf7] text-[#6b4b91]">
                        {item.icon === 'assessment' ? (
                          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="19" cy="6" r="1.5" fill="currentColor" /></svg>
                        ) : item.icon === 'report' ? (
                          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><path d="M7 3.75h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.75a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M14 4v4h4M9 12h6M9 15h6M9 18h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                        ) : item.icon === 'routine' ? (
                          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M8 3v4m8-4v4M4 9h16m-11 5 2 2 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        ) : (
                          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M6.1 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 11.9-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs font-bold text-[#39296a]">{item.title}</h3>
                        <p className="mt-1 text-xs leading-5 text-[#6f6a7d]">{item.body}</p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex shrink-0 items-start gap-2 rounded-xl bg-[#eeeaf5] px-3 py-2 text-[11px] leading-5 text-[#514078]">
              <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" aria-hidden="true"><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.64 5.64l2.12 2.12m8.48 8.48 2.12 2.12m0-12.72-2.12 2.12m-8.48 8.48-2.12 2.12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.7"/></svg>
              <p>{copy.roadmapIntro}</p>
            </div>
            <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row">
              <button type="button" disabled={saving} onClick={() => setStep(2)} className="flex h-10 items-center justify-center gap-2 rounded-lg border border-[#d8d4e2] bg-white px-4 text-xs font-semibold text-[#514b61] disabled:opacity-60">
                <svg viewBox="0 0 20 20" className={`h-4 w-4 ${direction === 'rtl' ? 'rotate-180' : ''}`} fill="none" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {copy.backToGoals}
              </button>
              <button type="button" disabled={saving} onClick={closeOnboarding} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-l from-[#83205e] to-[#39296a] px-4 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60">
              <span>{copy.enterDashboard}</span>
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
