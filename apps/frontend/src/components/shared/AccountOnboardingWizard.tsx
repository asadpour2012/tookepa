'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { saveUser, type AuthUser } from '@/lib/auth';
import { useLocale } from '@/i18n/LocaleProvider';

type GoalDraft = { key: number; title: string; targetMonths: string };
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
  goals: Array<{ id: string; title: string; targetMonths: number }>;
};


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

function calendarDateToIso(dayInput: string, monthInput: string, yearInput: string, persian: boolean): string | null {
  const day = Number(dayInput);
  const month = Number(monthInput);
  const year = Number(yearInput);
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year) ||
      day < 1 || day > 31 || month < 1 || month > 12 || year < (persian ? 1200 : 1900)) {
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
    title: 'برای شروع، کمی بیشتر با شما آشنا شویم',
    description: 'این دو مرحله فقط یک‌بار تکمیل می‌شوند و اطلاعات شما در حساب کاربری‌تان ذخیره خواهد شد.',
    stepOne: 'اطلاعات فردی',
    stepTwo: 'هدف‌ها و آرزوها',
    firstName: 'نام',
    lastName: 'نام خانوادگی',
    birthDate: 'تاریخ تولد',
    province: 'نام استان',
    city: 'نام شهر',
    continue: 'ذخیره و ادامه',
    goalHeading: 'دوست دارید به چه چیزهایی برسید؟',
    goalDescription: 'حداکثر ۲۰ هدف یا آرزو اضافه کنید و برای هرکدام، حداکثر زمان مورد انتظارتان را به ماه بنویسید.',
    goal: 'هدف یا آرزو',
    goalPlaceholder: 'مثلاً یادگیری زبان انگلیسی',
    months: 'حداکثر زمان (ماه)',
    addGoal: 'افزودن هدف دیگر',
    remove: 'حذف',
    finish: 'ثبت هدف‌ها و ورود به پنل',
    saving: 'در حال ذخیره...',
    loading: 'در حال آماده‌سازی فرم‌ها...',
    error: 'دریافت یا ذخیره اطلاعات انجام نشد. لطفاً دوباره تلاش کنید.',
    retry: 'تلاش دوباره',
    back: 'بازگشت به اطلاعات فردی',
    day: 'روز',
    month: 'ماه',
    year: 'سال شمسی',
    dateHint: 'روز / ماه / سال شمسی',
    monthHint: 'از ۱ تا ۶۰۰ ماه',
  },
  en: {
    eyebrow: 'Welcome to Tookepa',
    title: 'Let’s get to know you',
    description: 'Complete these two steps once. Your information will be saved to your account.',
    stepOne: 'Personal details',
    stepTwo: 'Goals & aspirations',
    firstName: 'First name',
    lastName: 'Last name',
    birthDate: 'Date of birth',
    province: 'Province',
    city: 'City',
    continue: 'Save and continue',
    goalHeading: 'What would you like to achieve?',
    goalDescription: 'Add up to 20 goals or aspirations. For each one, enter the maximum time you expect it to take, in months.',
    goal: 'Goal or aspiration',
    goalPlaceholder: 'For example, learn a new language',
    months: 'Maximum time (months)',
    addGoal: 'Add another goal',
    remove: 'Remove',
    finish: 'Save goals and enter dashboard',
    saving: 'Saving...',
    loading: 'Preparing your forms...',
    error: 'Could not load or save your information. Please try again.',
    retry: 'Retry',
    back: 'Back to personal details',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    dateHint: 'Day / month / year',
    monthHint: 'Between 1 and 600 months',
  },
  ar: {
    eyebrow: 'مرحباً بك في توكيبا',
    title: 'لنتعرف عليك أكثر',
    description: 'أكمل هاتين الخطوتين مرة واحدة. سيتم حفظ معلوماتك في حسابك.',
    stepOne: 'المعلومات الشخصية',
    stepTwo: 'الأهداف والطموحات',
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    birthDate: 'تاريخ الميلاد',
    province: 'المحافظة',
    city: 'المدينة',
    continue: 'حفظ ومتابعة',
    goalHeading: 'ما الذي ترغب في تحقيقه؟',
    goalDescription: 'أضف حتى 20 هدفاً أو طموحاً، وحدد لكل منها المدة القصوى المتوقعة بالأشهر.',
    goal: 'الهدف أو الطموح',
    goalPlaceholder: 'اكتب هدفك',
    months: 'المدة القصوى (بالأشهر)',
    addGoal: 'إضافة هدف آخر',
    remove: 'حذف',
    finish: 'حفظ الأهداف ودخول لوحة التحكم',
    saving: 'جارٍ الحفظ...',
    loading: 'جارٍ إعداد النماذج...',
    error: 'تعذر تحميل المعلومات أو حفظها. حاول مرة أخرى.',
    retry: 'إعادة المحاولة',
    back: 'العودة إلى المعلومات الشخصية',
    day: 'اليوم',
    month: 'الشهر',
    year: 'السنة',
    dateHint: 'اليوم / الشهر / السنة',
    monthHint: 'من 1 إلى 600 شهر',
  },
  zh: {
    eyebrow: '欢迎来到 Tookepa',
    title: '让我们进一步了解您',
    description: '只需完成以下两个步骤一次，信息将保存到您的账户。',
    stepOne: '个人信息',
    stepTwo: '目标与愿望',
    firstName: '名字',
    lastName: '姓氏',
    birthDate: '出生日期',
    province: '省份',
    city: '城市',
    continue: '保存并继续',
    goalHeading: '您希望实现什么？',
    goalDescription: '最多可添加 20 个目标或愿望，并为每个目标填写预计完成所需的最长月数。',
    goal: '目标或愿望',
    goalPlaceholder: '填写您的目标',
    months: '最长时间（月）',
    addGoal: '添加另一个目标',
    remove: '删除',
    finish: '保存目标并进入控制台',
    saving: '正在保存...',
    loading: '正在准备表单...',
    error: '无法加载或保存信息，请重试。',
    retry: '重试',
    back: '返回个人信息',
    day: '日',
    month: '月',
    year: '年',
    dateHint: '日 / 月 / 年',
    monthHint: '1 至 600 个月',
  },
} as const;

export function AccountOnboardingWizard() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale];
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [complete, setComplete] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const nextGoalKey = useRef(2);
  const [goals, setGoals] = useState<GoalDraft[]>([{ key: 1, title: '', targetMonths: '3' }]);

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
      if (data.profile.firstName && data.profile.lastName && data.profile.birthDate && data.profile.province && data.profile.city) {
        setStep(2);
      }
      if (data.goals.length) {
        setGoals(data.goals.map((goal, index) => ({
          key: index + 1,
          title: goal.title,
          targetMonths: String(goal.targetMonths),
        })));
        nextGoalKey.current = data.goals.length + 1;
      }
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
    if (!birthDate) {
      setError(true);
      return;
    }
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
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  async function saveGoals(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(false);
    try {
      await apiFetch('/users/me/onboarding/goals', {
        method: 'PATCH',
        body: JSON.stringify({
          goals: goals.map(({ title, targetMonths }) => ({
            title,
            targetMonths: Number(targetMonths),
          })),
        }),
      });
      setComplete(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  function updateGoal(key: number, patch: Partial<GoalDraft>) {
    setGoals((current) => current.map((goal) => goal.key === key ? { ...goal, ...patch } : goal));
  }

  if (complete) return null;

  return (
    <div
      dir={direction}
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#171323]/55 p-3 backdrop-blur-md sm:p-6"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-onboarding-title"
        className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/70 bg-[#f7f6fb] text-[#252338] shadow-[0_28px_90px_rgba(12,8,28,0.38)]"
      >
        <div className="bg-gradient-to-l from-[#39296a] to-[#83205e] px-6 py-6 text-white sm:px-9">
          <p className="text-xs font-semibold tracking-wide text-white/75">{copy.eyebrow}</p>
          <h1 id="account-onboarding-title" className="mt-2 text-xl font-bold sm:text-2xl">{copy.title}</h1>
          <p className="mt-2 max-w-xl text-sm leading-7 text-white/80">{copy.description}</p>
          <div className="mt-6 flex items-center gap-3">
            <div className={`h-1.5 flex-1 rounded-full ${step === 1 ? 'bg-white' : 'bg-white/35'}`} />
            <div className={`h-1.5 flex-1 rounded-full ${step === 2 ? 'bg-white' : 'bg-white/35'}`} />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-white/75">
            <span>{copy.stepOne}</span><span>{copy.stepTwo}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center p-8 text-sm text-[#68647a]">{copy.loading}</div>
        ) : error && !firstName && !lastName && !birthDay && !birthMonth && !birthYear && !province && !city ? (
          <div className="p-8 text-center">
            <p role="alert" className="text-sm text-red-700">{copy.error}</p>
            <button type="button" onClick={() => void load()} className="mt-5 rounded-xl bg-[#39296a] px-5 py-3 text-sm font-semibold text-white">{copy.retry}</button>
          </div>
        ) : step === 1 ? (
          <form onSubmit={saveProfile} className="tk-onboarding-sheet-in space-y-5 p-6 sm:p-9">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">{copy.firstName}</span>
                <input required maxLength={80} autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-4 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">{copy.lastName}</span>
                <input required maxLength={80} autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-4 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
              </label>
              <div className="block sm:col-span-2">
                <span className="mb-1 block text-sm font-semibold">{copy.birthDate}</span>
                <span className="mb-2 block text-[11px] text-[#777287]">{copy.dateHint}</span>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#777287]">{copy.day}</span>
                    <input required type="number" inputMode="numeric" min={1} max={31} value={birthDay} onChange={(event) => setBirthDay(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-3 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#777287]">{copy.month}</span>
                    <input required type="number" inputMode="numeric" min={1} max={12} value={birthMonth} onChange={(event) => setBirthMonth(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-3 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#777287]">{copy.year}</span>
                    <input required type="number" inputMode="numeric" min={locale === 'fa' ? 1200 : 1900} max={locale === 'fa' ? Number(calendarParts(new Date().toISOString().slice(0, 10), true).year) : new Date().getFullYear()} value={birthYear} onChange={(event) => setBirthYear(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-3 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
                  </label>
                </div>
              </div>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">{copy.province}</span>
                <input required maxLength={100} value={province} onChange={(event) => setProvince(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-4 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">{copy.city}</span>
                <input required maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} className="w-full rounded-xl border border-[#d8d4e2] bg-white px-4 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
              </label>
            </div>
            {error && <p role="alert" className="text-sm text-red-700">{copy.error}</p>}
            <button type="submit" disabled={saving} className="w-full rounded-xl bg-gradient-to-l from-[#83205e] to-[#39296a] px-5 py-3.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60">{saving ? copy.saving : copy.continue}</button>
          </form>
        ) : (
          <form onSubmit={saveGoals} className="tk-onboarding-sheet-in space-y-5 p-6 sm:p-9">
            <div>
              <h2 className="text-lg font-bold">{copy.goalHeading}</h2>
              <p className="mt-2 text-sm leading-7 text-[#716d80]">{copy.goalDescription}</p>
            </div>
            <div className="max-h-[42vh] space-y-3 overflow-y-auto pe-1">
              {goals.map((goal, index) => (
                <article key={goal.key} className="rounded-2xl border border-[#ded9e8] bg-white p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#6b5b88]">{copy.goal} {index + 1}</span>
                    {goals.length > 1 && <button type="button" onClick={() => setGoals((current) => current.filter((item) => item.key !== goal.key))} className="text-xs font-semibold text-[#a13c68]">{copy.remove}</button>}
                  </div>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold">{copy.goal}</span>
                    <input required minLength={2} maxLength={200} value={goal.title} onChange={(event) => updateGoal(goal.key, { title: event.target.value })} placeholder={copy.goalPlaceholder} className="w-full rounded-xl border border-[#d8d4e2] bg-[#fdfcff] px-4 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
                  </label>
                  <label className="mt-3 block max-w-xs">
                    <span className="mb-2 block text-sm font-semibold">{copy.months}</span>
                    <input required type="number" min={1} max={600} step={1} value={goal.targetMonths} onChange={(event) => updateGoal(goal.key, { targetMonths: event.target.value })} className="w-full rounded-xl border border-[#d8d4e2] bg-[#fdfcff] px-4 py-3 text-sm outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10" />
                    <span className="mt-1 block text-[11px] text-[#777287]">{copy.monthHint}</span>
                  </label>
                </article>
              ))}
            </div>
            <button type="button" disabled={goals.length >= 20} onClick={() => setGoals((current) => [...current, { key: nextGoalKey.current++, title: '', targetMonths: '3' }])} className="w-full rounded-xl border border-dashed border-[#9b8cb5] bg-white/70 px-4 py-3 text-sm font-semibold text-[#514078] hover:bg-white">+ {copy.addGoal}</button>
            {error && <p role="alert" className="text-sm text-red-700">{copy.error}</p>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button type="button" disabled={saving} onClick={() => setStep(1)} className="rounded-xl border border-[#d8d4e2] bg-white px-5 py-3.5 text-sm font-semibold text-[#514b61] disabled:opacity-60">{copy.back}</button>
              <button type="submit" disabled={saving || goals.length === 0} className="flex-1 rounded-xl bg-gradient-to-l from-[#83205e] to-[#39296a] px-5 py-3.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60">{saving ? copy.saving : copy.finish}</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
