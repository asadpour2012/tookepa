// O*NET Interest Profiler (RIASEC) — ۳۰ سوال اول
// منبع: O*NET Interest Profiler (آزاد — CC BY-ND 4.0)
// ۵ سوال برای هر بُعد: R (واقع‌گرا)، I (جستجوگر)، A (هنری)، S (اجتماعی)، E (متهور)، C (قراردادی)
// مقیاس: ۱ (کاملاً مخالفم) تا ۵ (کاملاً موافقم)

export type RiasecDimension = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export interface RiasecItem {
  id: string;
  text: string;
  dimension: RiasecDimension;
}

export const RIASEC_ITEMS_PART1: RiasecItem[] = [
  // R — واقع‌گرا (Realistic)
  { id: 'r-1', text: 'من از تعمیر وسایل مکانیکی لذت می‌برم', dimension: 'R' },
  { id: 'r-2', text: 'من از کار با ابزار و ماشین‌آلات لذت می‌برم', dimension: 'R' },
  { id: 'r-3', text: 'من از کار در فضای باز و طبیعت لذت می‌برم', dimension: 'R' },
  { id: 'r-4', text: 'من از ساختن و مونتاژ وسایل لذت می‌برم', dimension: 'R' },
  { id: 'r-5', text: 'من از کارهای یدی و عملی لذت می‌برم', dimension: 'R' },

  // I — جستجوگر (Investigative)
  { id: 'i-1', text: 'من از حل مسائل ریاضی لذت می‌برم', dimension: 'I' },
  { id: 'i-2', text: 'من از مطالعه و پژوهش علمی لذت می‌برم', dimension: 'I' },
  { id: 'i-3', text: 'من از تحلیل داده‌ها و کشف الگوها لذت می‌برم', dimension: 'I' },
  { id: 'i-4', text: 'من از آزمایش و تجربه‌های علمی لذت می‌برم', dimension: 'I' },
  { id: 'i-5', text: 'من از یادگیری نظریه‌های پیچیده لذت می‌برم', dimension: 'I' },

  // A — هنری (Artistic)
  { id: 'a-1', text: 'من از طراحی و نقاشی لذت می‌برم', dimension: 'A' },
  { id: 'a-2', text: 'من از نوشتن داستان و شعر لذت می‌برم', dimension: 'A' },
  { id: 'a-3', text: 'من از موسیقی و نوازندگی لذت می‌برم', dimension: 'A' },
  { id: 'a-4', text: 'من از خلق چیزهای جدید و خلاقانه لذت می‌برم', dimension: 'A' },
  { id: 'a-5', text: 'من از عکاسی و فیلم‌سازی لذت می‌برم', dimension: 'A' },

  // S — اجتماعی (Social)
  { id: 's-1', text: 'من از کمک به دیگران لذت می‌برم', dimension: 'S' },
  { id: 's-2', text: 'من از آموزش و یاد دادن به دیگران لذت می‌برم', dimension: 'S' },
  { id: 's-3', text: 'من از گوش دادن به مشکلات دیگران لذت می‌برم', dimension: 'S' },
  { id: 's-4', text: 'من از کار در گروه و تیم لذت می‌برم', dimension: 'S' },
  { id: 's-5', text: 'من از مراقبت و حمایت از دیگران لذت می‌برم', dimension: 'S' },

  // E — متهور (Enterprising)
  { id: 'e-1', text: 'من از رهبری گروه لذت می‌برم', dimension: 'E' },
  { id: 'e-2', text: 'من از متقاعد کردن دیگران لذت می‌برم', dimension: 'E' },
  { id: 'e-3', text: 'من از شروع پروژه‌های جدید لذت می‌برم', dimension: 'E' },
  { id: 'e-4', text: 'من از مذاکره و چانه‌زنی لذت می‌برم', dimension: 'E' },
  { id: 'e-5', text: 'من از پذیرش ریسک و چالش لذت می‌برم', dimension: 'E' },

  // C — قراردادی (Conventional)
  { id: 'c-1', text: 'من از سازماندهی و برنامه‌ریزی لذت می‌برم', dimension: 'C' },
  { id: 'c-2', text: 'من از کار با اعداد و ارقام لذت می‌برم', dimension: 'C' },
  { id: 'c-3', text: 'من از نظم و ترتیب در کارها لذت می‌برم', dimension: 'C' },
  { id: 'c-4', text: 'من از کارهای دقیق و جزئی‌نگر لذت می‌برم', dimension: 'C' },
  { id: 'c-5', text: 'من از ثبت و دسته‌بندی اطلاعات لذت می‌برم', dimension: 'C' },
];

// ۳۰ سوال دوم RIASEC (۵ بعد × ۵ سوال)
export const RIASEC_ITEMS_PART2: RiasecItem[] = [
  // R — واقع‌گرا (Realistic)
  { id: 'r-6', text: 'من از رانندگی با وسایل نقلیه لذت می‌برم', dimension: 'R' },
  { id: 'r-7', text: 'من از کارهای ساختمانی و عمرانی لذت می‌برم', dimension: 'R' },
  { id: 'r-8', text: 'من از پرورش گیاهان و حیوانات لذت می‌برم', dimension: 'R' },
  { id: 'r-9', text: 'من از کار با کامپیوتر و سخت‌افزار لذت می‌برم', dimension: 'R' },
  { id: 'r-10', text: 'من از ورزش و فعالیت بدنی لذت می‌برم', dimension: 'R' },

  // I — جستجوگر (Investigative)
  { id: 'i-6', text: 'من از حل معماهای منطقی لذت می‌برم', dimension: 'I' },
  { id: 'i-7', text: 'من از مطالعه درباره فضا و ستاره‌ها لذت می‌برم', dimension: 'I' },
  { id: 'i-8', text: 'من از درک چگونگی کارکرد وسایل لذت می‌برم', dimension: 'I' },
  { id: 'i-9', text: 'من از کار با رایانه و برنامه‌نویسی لذت می‌برم', dimension: 'I' },
  { id: 'i-10', text: 'من از تحلیل مسائل پیچیده لذت می‌برم', dimension: 'I' },

  // A — هنری (Artistic)
  { id: 'a-6', text: 'من از بازیگری و تئاتر لذت می‌برم', dimension: 'A' },
  { id: 'a-7', text: 'من از طراحی لباس و مد لذت می‌برم', dimension: 'A' },
  { id: 'a-8', text: 'من از دکوراسیون و چیدمان لذت می‌برم', dimension: 'A' },
  { id: 'a-9', text: 'من از خواندن رمان و ادبیات لذت می‌برم', dimension: 'A' },
  { id: 'a-10', text: 'من از خلق محتوای دیجیتال لذت می‌برم', dimension: 'A' },

  // S — اجتماعی (Social)
  { id: 's-6', text: 'من از کار با کودکان لذت می‌برم', dimension: 'S' },
  { id: 's-7', text: 'من از مشاوره و راهنمایی دیگران لذت می‌برم', dimension: 'S' },
  { id: 's-8', text: 'من از کار در مراکز خدماتی لذت می‌برم', dimension: 'S' },
  { id: 's-9', text: 'من از سازماندهی رویدادهای اجتماعی لذت می‌برم', dimension: 'S' },
  { id: 's-10', text: 'من از حل اختلافات بین افراد لذت می‌برم', dimension: 'S' },

  // E — متهور (Enterprising)
  { id: 'e-6', text: 'من از راه‌اندازی کسب‌وکار لذت می‌برم', dimension: 'E' },
  { id: 'e-7', text: 'من از فروش و بازاریابی لذت می‌برم', dimension: 'E' },
  { id: 'e-8', text: 'من از مدیریت تیم و پروژه لذت می‌برم', dimension: 'E' },
  { id: 'e-9', text: 'من از سخنرانی و ارائه لذت می‌برم', dimension: 'E' },
  { id: 'e-10', text: 'من از تصمیم‌گیری‌های مهم لذت می‌برم', dimension: 'E' },

  // C — قراردادی (Conventional)
  { id: 'c-6', text: 'من از حسابداری و مدیریت مالی لذت می‌برم', dimension: 'C' },
  { id: 'c-7', text: 'من از کارهای اداری و منشی‌گری لذت می‌برم', dimension: 'C' },
  { id: 'c-8', text: 'من از تنظیم جدول و برنامه لذت می‌برم', dimension: 'C' },
  { id: 'c-9', text: 'من از بررسی دقیق اسناد و مدارک لذت می‌برم', dimension: 'C' },
  { id: 'c-10', text: 'من از کار با نرم‌افزارهای صفحه‌گسترده لذت می‌برم', dimension: 'C' },
];

export const RIASEC_ITEMS: RiasecItem[] = [
  ...RIASEC_ITEMS_PART1,
  ...RIASEC_ITEMS_PART2,
];