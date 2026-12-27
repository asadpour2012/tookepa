import type { AssistantLocale } from './assistant-routing.service.js';

export interface ExternalAiDataDecision {
  allowed: boolean;
  reason: 'eligible' | 'consent_required' | 'sensitive_content' | 'child_related_content' | 'attachments_not_supported';
}

/**
 * Conservative preflight only. This is not a perfect PII detector or a substitute
 * for provider-side contractual/privacy review. Unknown data must not be sent.
 */
const SENSITIVE_PATTERNS: Record<AssistantLocale, RegExp[]> = {
  fa: [
    /(?:کد ملی|شماره ملی|شماره شناسنامه|شماره کارت|شماره حساب|شماره تلفن|آدرس منزل|نشانی منزل|اسم من|نام من|من متولد|تاریخ تولدم|شماره موبایل|اسمم|نامم|من\s+\S+\s+(?:هستم|ام))/i,
    /(?:بیماری|تشخیص پزشکی|داروهای? مصرفی|رمز عبور|گذرواژه|اطلاعات بانکی|مشکل روانی|درمان|حقوق ماهانه|درآمدم|بدهی)/i,
    /(?:\+?98|0)9[0-9۰-۹٠-٩]{9}/,
    /[0-9۰-۹٠-٩]{10}/,
  ],
  en: [
    /\b(?:social security|national id|passport number|credit card|bank account|home address|phone number|password|my name is|i am called|date of birth|medical history|mental health|salary|my income)\b/i,
    /\b(?:medical diagnosis|my medication|my full name|my phone)\b/i,
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    /\b(?:\+?\d[\d ()-]{8,}\d)\b/,
  ],
  ar: [
    /(?:رقم الهوية|رقم جواز السفر|رقم البطاقة|رقم الحساب|عنوان المنزل|كلمة المرور|التشخيص الطبي|تاريخ الميلاد|رقم الهاتف|اسمي|أنا اسمي|راتبي|دخلي|حالتي الصحية)/i,
    /(?:\+?\d[\d ()-]{8,}\d)/,
  ],
  zh: [
    /(?:身份证号|护照号码|银行卡号|家庭住址|电话号码|密码|医疗诊断|出生日期|我叫|我的名字是|我的收入|我的病史)/,
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  ],
};

const CHILD_PATTERNS: Record<AssistantLocale, RegExp[]> = {
  fa: [/(?:فرزندم|پسرم|دخترم|کودکم|دانش.?آموز|زیر\s*۱۸|زیر\s*هجده)/i],
  en: [/\b(?:my child|my son|my daughter|minor|under 18|school student)\b/i],
  ar: [/(?:طفلي|ابني|ابنتي|قاصر|أقل من 18|طالب مدرسة)/i],
  zh: [/(?:我的孩子|我儿子|我女儿|未成年人|未满18岁|中小学生)/],
};

export function assessExternalAiEligibility(
  locale: AssistantLocale,
  message: string,
  attachmentsCount: number,
  consent: boolean,
): ExternalAiDataDecision {
  if (!consent) return { allowed: false, reason: 'consent_required' };
  if (attachmentsCount > 0) return { allowed: false, reason: 'attachments_not_supported' };
  const localesToScan: AssistantLocale[] = [locale, ...(['fa', 'en', 'ar', 'zh'] as const).filter((item) => item !== locale)];
  const childPatterns = localesToScan.flatMap((item) => CHILD_PATTERNS[item]);
  if (childPatterns.some((pattern) => pattern.test(message))) {
    return { allowed: false, reason: 'child_related_content' };
  }
  const sensitivePatterns = localesToScan.flatMap((item) => SENSITIVE_PATTERNS[item]);
  if (sensitivePatterns.some((pattern) => pattern.test(message))) {
    return { allowed: false, reason: 'sensitive_content' };
  }
  return { allowed: true, reason: 'eligible' };
}
