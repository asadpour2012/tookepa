'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { apiFetch } from '@/lib/api';
import { saveUser, type AuthUser } from '@/lib/auth';

type IdentityField = 'firstName' | 'lastName';

interface IdentityGateDetail {
  missingFields?: IdentityField[];
}

interface UserResponse {
  user: AuthUser;
}

const COPY = {
  fa: {
    title: 'برای شروع، خودت را معرفی کن',
    description: 'برای اینکه همه دستیارهای توکپا بتوانند درست و شخصی‌سازی‌شده همراهت باشند، نام و نام خانوادگی حساب کاربری‌ات را ثبت کن.',
    firstName: 'نام',
    lastName: 'نام خانوادگی',
    firstNamePlaceholder: 'نام کوچک',
    lastNamePlaceholder: 'نام خانوادگی',
    submit: 'ثبت و ادامه گفت‌وگو',
    cancel: 'فعلاً انصراف',
    saving: 'در حال ثبت اطلاعات...',
    error: 'ثبت اطلاعات انجام نشد. دوباره تلاش کن.',
  },
  en: {
    title: 'Before we begin, tell us your name',
    description: 'Add your account name so every Tookepa assistant can recognize and support you consistently.',
    firstName: 'First name',
    lastName: 'Last name',
    firstNamePlaceholder: 'Your first name',
    lastNamePlaceholder: 'Your last name',
    submit: 'Save and continue',
    cancel: 'Cancel for now',
    saving: 'Saving your details...',
    error: 'Your details could not be saved. Please try again.',
  },
  ar: {
    title: 'قبل أن نبدأ، عرّفنا بنفسك',
    description: 'أضف اسمك إلى حسابك حتى تتمكن جميع مساعدات توكپا من تقديم تجربة متسقة ومناسبة لك.',
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    firstNamePlaceholder: 'اسمك الأول',
    lastNamePlaceholder: 'اسم العائلة',
    submit: 'حفظ ومتابعة المحادثة',
    cancel: 'إلغاء الآن',
    saving: 'جارٍ حفظ المعلومات...',
    error: 'تعذر حفظ معلوماتك. حاول مرة أخرى.',
  },
  zh: {
    title: '开始前，请先介绍一下自己',
    description: '请补充账户姓名，以便所有 Tookepa 助手都能一致地识别并为你提供帮助。',
    firstName: '名字',
    lastName: '姓氏',
    firstNamePlaceholder: '你的名字',
    lastNamePlaceholder: '你的姓氏',
    submit: '保存并继续对话',
    cancel: '暂时取消',
    saving: '正在保存信息...',
    error: '无法保存信息，请重试。',
  },
} as const;

export function IdentityFirstDialog() {
  const router = useRouter();
  const { locale, direction } = useLocale();
  const copy = COPY[locale];
  const [open, setOpen] = useState(false);
  const [missingFields, setMissingFields] = useState<IdentityField[]>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const onIdentityRequired = (event: Event) => {
      const detail = (event as CustomEvent<IdentityGateDetail>).detail;
      const fields = (detail?.missingFields ?? []).filter(
        (field): field is IdentityField =>
          field === 'firstName' || field === 'lastName',
      );
      setMissingFields(fields);
      setFirstName('');
      setLastName('');
      setError(false);
      setOpen(fields.length > 0);
    };

    const onAuthenticationRequired = () => {
      router.replace('/login');
    };

    window.addEventListener('tookepa-identity-required', onIdentityRequired);
    window.addEventListener('tookepa-auth-required', onAuthenticationRequired);
    return () => {
      window.removeEventListener('tookepa-identity-required', onIdentityRequired);
      window.removeEventListener('tookepa-auth-required', onAuthenticationRequired);
    };
  }, [router]);

  function cancel() {
    setOpen(false);
    window.dispatchEvent(new Event('tookepa-identity-cancel'));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const payload: Partial<Record<IdentityField, string>> = {};
    if (missingFields.includes('firstName')) payload.firstName = firstName;
    if (missingFields.includes('lastName')) payload.lastName = lastName;

    if (
      Object.values(payload).some(
        (value) => typeof value !== 'string' || !value.trim(),
      )
    ) {
      setError(true);
      return;
    }

    setSaving(true);
    setError(false);
    try {
      const response = await apiFetch<UserResponse>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      saveUser(response.user);
      setOpen(false);
      window.dispatchEvent(new Event('tookepa-identity-complete'));
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#171026]/65 px-4 py-6 backdrop-blur-sm"
      dir={direction}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="tk-identity-first-title"
        className="w-full max-w-md rounded-2xl border border-[#e5dfef] bg-white p-6 shadow-2xl sm:p-7"
      >
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f0edf7] text-[#39296a]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
        </div>

        <h2 id="tk-identity-first-title" className="text-xl font-bold text-[#2b2140]">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm leading-7 text-[#6b6576]">
          {copy.description}
        </p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {missingFields.includes('firstName') && (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[#393044]">
                {copy.firstName}
              </span>
              <input
                autoFocus
                autoComplete="given-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder={copy.firstNamePlaceholder}
                maxLength={80}
                required
                disabled={saving}
                className="w-full rounded-xl border border-[#dcd6e7] bg-white px-4 py-3 text-sm text-[#282332] outline-none transition focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10 disabled:opacity-60"
              />
            </label>
          )}

          {missingFields.includes('lastName') && (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[#393044]">
                {copy.lastName}
              </span>
              <input
                autoComplete="family-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder={copy.lastNamePlaceholder}
                maxLength={80}
                required
                disabled={saving}
                className="w-full rounded-xl border border-[#dcd6e7] bg-white px-4 py-3 text-sm text-[#282332] outline-none transition focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10 disabled:opacity-60"
              />
            </label>
          )}

          {error && (
            <p role="alert" className="text-sm leading-6 text-red-600">
              {copy.error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={cancel}
              disabled={saving}
              className="flex-1 rounded-xl border border-[#ddd7e7] px-4 py-3 text-sm font-semibold text-[#5e566b] transition hover:bg-[#f8f6fb] disabled:opacity-50"
            >
              {copy.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-gradient-to-l from-[#83205e] to-[#39296a] px-4 py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? copy.saving : copy.submit}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
