// P143j-fix: ۷۰ شغل سوم (بخش ۳ از ۳) — import layoutByGalaxy
import type { StarNode } from './constellation-data';
import { layoutByGalaxy } from './galaxy-layout';

type RawJob = [string, string, string, number, string, string, 'HIGH' | 'MID' | 'LOW'];

const RAW_JOBS: RawJob[] = [
  // فنی و حرفه‌ای (۱۰ شغل)
  ['electrician', 'برقکار', 'RCE', 55, 'سیم‌کشی,ایمنی', '۶-۱۵ م', 'HIGH'],
  ['plumber', 'لوله‌کش', 'RCE', 52, 'لوله‌کشی,تعمیر', '۶-۱۴ م', 'HIGH'],
  ['welder', 'جوشکار', 'RCE', 50, 'جوش,دقت', '۶-۱۴ م', 'HIGH'],
  ['carpenter', 'نجار', 'RAE', 48, 'چوب,دقت', '۶-۱۲ م', 'MID'],
  ['mechanic', 'مکانیک خودرو', 'RCI', 55, 'تعمیر,تشخیص', '۸-۱۸ م', 'HIGH'],
  ['hvac', 'تعمیرکار تاسیسات', 'RCE', 50, 'تعمیر,ایمنی', '۶-۱۴ م', 'HIGH'],
  ['painter', 'نقاش ساختمان', 'RAE', 42, 'رنگ,دقت', '۴-۱۰ م', 'MID'],
  ['mason', 'بنّا', 'RCE', 45, 'ساخت,استقامت', '۵-۱۲ م', 'HIGH'],
  ['tiler', 'کاشی‌کار', 'RAE', 42, 'دقت,مهارت', '۵-۱۲ م', 'MID'],
  ['glazier', 'شیشه‌بر', 'RCE', 40, 'دقت,ایمنی', '۵-۱۲ م', 'MID'],
  // صنعت و تولید (۱۰ شغل)
  ['production-manager', 'مدیر تولید', 'ECS', 62, 'مدیریت,بهینه‌سازی', '۱۵-۲۵ م', 'MID'],
  ['quality-control', 'کنترل کیفیت', 'CRE', 55, 'دقت,آمار', '۸-۱۵ م', 'MID'],
  ['machine-operator', 'اپراتور ماشین', 'RCE', 45, 'دقت,تمرکز', '۶-۱۲ م', 'HIGH'],
  ['maintenance', 'تعمیرکار صنعتی', 'RCI', 52, 'تعمیر,تشخیص', '۸-۱۵ م', 'HIGH'],
  ['industrial-designer', 'طراح صنعتی', 'AIR', 58, 'خلاقیت,فنی', '۱۲-۲۰ م', 'MID'],
  ['safety-officer', 'مسئول ایمنی', 'CRE', 50, 'ایمنی,قانون', '۸-۱۵ م', 'HIGH'],
  ['warehouse-supervisor', 'سرپرست انبار', 'CSE', 45, 'سازماندهی,دقت', '۶-۱۲ م', 'MID'],
  ['purchasing', 'کارشناس خرید', 'ECS', 52, 'مذاکره,تحلیل', '۸-۱۵ م', 'MID'],
  ['logistics-coord', 'هماهنگ‌کننده لجستیک', 'CSE', 48, 'هماهنگی,ارتباط', '۶-۱۲ م', 'MID'],
  ['production-planner', 'برنامه‌ریز تولید', 'CIE', 50, 'تحلیل,سازماندهی', '۱۰-۱۸ م', 'MID'],
  // معدن و نفت (۸ شغل)
  ['mining-engineer', 'مهندس معدن', 'RCE', 50, 'استخراج,ایمنی', '۱۵-۲۵ م', 'LOW'],
  ['geologist', 'زمین‌شناس', 'IRE', 55, 'تحلیل,میدان', '۱۲-۲۲ م', 'MID'],
  ['petroleum-engineer', 'مهندس نفت', 'RCE', 52, 'حفاری,ایمنی', '۲۰-۴۰ م', 'LOW'],
  ['drilling-tech', 'تکنسین حفاری', 'RCE', 45, 'حفاری,ایمنی', '۱۲-۲۰ م', 'LOW'],
  ['refinery-operator', 'اپراتور پالایشگاه', 'RCE', 48, 'فرآیند,ایمنی', '۱۰-۱۸ م', 'MID'],
  ['safety-mining', 'مسئول ایمنی معدن', 'CRE', 45, 'ایمنی,قانون', '۱۰-۱۸ م', 'MID'],
  ['surveyor-mining', 'نقشه‌بردار معدن', 'RCE', 42, 'GPS,دقت', '۸-۱۵ م', 'LOW'],
  ['environmental-mining', 'کارشناس محیط زیست معدن', 'IRE', 40, 'پایداری,تحلیل', '۱۰-۱۸ م', 'LOW'],
  // بانکداری و بورس (۸ شغل)
  ['bank-teller', 'تحصیلدار بانک', 'CSE', 42, 'دقت,خدمات', '۶-۱۲ م', 'HIGH'],
  ['loan-officer', 'کارشناس وام', 'ECS', 50, 'تحلیل,ارتباط', '۸-۱۵ م', 'MID'],
  ['investment-advisor', 'مشاور سرمایه‌گذاری', 'EIC', 58, 'تحلیل,ارتباط', '۱۲-۲۵ م', 'MID'],
  ['stock-broker', 'کارگزار بورس', 'ECI', 55, 'تحلیل,ریسک', '۱۰-۳۰ م', 'MID'],
  ['risk-manager', 'مدیر ریسک', 'CIE', 52, 'تحلیل,آمار', '۱۵-۲۵ م', 'MID'],
  ['compliance', 'کارشناس انطباق', 'CIE', 48, 'قانون,دقت', '۱۰-۱۸ م', 'MID'],
  ['treasury', 'کارشناس خزانه', 'CIE', 50, 'دقت,تحلیل', '۱۰-۱۸ م', 'MID'],
  ['fintech', 'متخصص فین‌تک', 'IRE', 55, 'فناوری,مالی', '۱۵-۳۰ م', 'HIGH'],
  // شهرداری و خدمات عمومی (۷ شغل)
  ['urban-planner', 'برنامه‌ریز شهری', 'AIE', 55, 'طراحی,تحلیل', '۱۲-۲۲ م', 'MID'],
  ['civil-servant', 'کارمند شهرداری', 'CSE', 42, 'خدمات,دقت', '۶-۱۲ م', 'MID'],
  ['waste-manager', 'مدیر پسماند', 'RCE', 45, 'پایداری,سازماندهی', '۸-۱۵ م', 'MID'],
  ['parks-manager', 'مدیر پارک‌ها', 'RES', 42, 'طبیعت,سازماندهی', '۸-۱۵ م', 'MID'],
  ['traffic-engineer', 'مهندس ترافیک', 'IRE', 50, 'تحلیل,طراحی', '۱۲-۲۰ م', 'MID'],
  ['public-health', 'کارشناس بهداشت عمومی', 'SIA', 52, 'سلامت,ارتباط', '۱۰-۱۸ م', 'MID'],
  ['emergency-manager', 'مدیر بحران', 'ECS', 50, 'مدیریت,واکنش', '۱۲-۲۰ م', 'MID'],
  // NGO و خیریه (۶ شغل)
  ['ngo-manager', 'مدیر NGO', 'ESC', 50, 'مدیریت,ارتباط', '۸-۱۵ م', 'MID'],
  ['fundraiser', 'کارشناس جذب کمک', 'ESA', 48, 'ارتباط,متقاعدسازی', '۸-۱۸ م', 'MID'],
  ['volunteer-coord', 'هماهنگ‌کننده داوطلبان', 'SEC', 45, 'سازماندهی,ارتباط', '۶-۱۲ م', 'MID'],
  ['social-entrepreneur', 'کارآفرین اجتماعی', 'EAS', 52, 'خلاقیت,رهبری', 'متغیر', 'MID'],
  ['community-dev', 'توسعه‌دهنده جامعه', 'SAE', 48, 'ارتباط,همدلی', '۸-۱۵ م', 'MID'],
  ['humanitarian', 'امدادگر بشردوستانه', 'RSE', 45, 'واکنش,همدلی', '۸-۱۵ م', 'MID'],
  // نظامی و انتظامی (۶ شغل)
  ['army-officer', 'افسر ارتش', 'RCE', 50, 'رهبری,انضباط', '۱۰-۲۰ م', 'MID'],
  ['police', 'پلیس', 'RCE', 48, 'انضباط,واکنش', '۸-۱۵ م', 'HIGH'],
  ['firefighter', 'آتش‌نشان', 'RSE', 52, 'واکنش,شجاعت', '۸-۱۵ م', 'HIGH'],
  ['border-guard', 'مرزبان', 'RCE', 45, 'انضباط,هوشیاری', '۸-۱۵ م', 'MID'],
  ['cyber-defense', 'متخصص دفاع سایبری', 'IRC', 55, 'امنیت,فناوری', '۱۵-۳۰ م', 'HIGH'],
  ['intelligence', 'کارشناس اطلاعات', 'ICE', 50, 'تحلیل,هوشیاری', '۱۲-۲۲ م', 'MID'],
  // قضایی و اداری (۵ شغل)
  ['court-clerk', 'کارمند دادگاه', 'CSE', 42, 'دقت,قانون', '۶-۱۲ م', 'MID'],
  ['bailiff', 'مأمور اجرا', 'RCE', 40, 'قانون,انضباط', '۶-۱۲ م', 'MID'],
  ['legal-secretary', 'منشی حقوقی', 'CSE', 42, 'دقت,سازماندهی', '۶-۱۲ م', 'MID'],
  ['public-defender', 'وکیل تسخیری', 'ESI', 50, 'عدالت,استدلال', '۱۲-۲۰ م', 'LOW'],
  ['admin-judge', 'قاضی اداری', 'ECI', 48, 'قانون,تحلیل', '۱۵-۲۵ م', 'LOW'],
  // متفرقه (۵ شغل)
  ['librarian-archive', 'آرشیویست', 'CSE', 45, 'سازماندهی,دقت', '۶-۱۲ م', 'MID'],
  ['translator-tech', 'مترجم فنی', 'AIS', 50, 'زبان,فنی', '۸-۱۸ م', 'MID'],
  ['proofreader', 'ویراستار', 'CIE', 45, 'دقت,زبان', '۶-۱۲ م', 'MID'],
  ['statistician', 'آمارگر', 'CIE', 55, 'آمار,تحلیل', '۱۲-۲۲ م', 'MID'],
  ['data-entry', 'اپراتور داده', 'CSE', 35, 'دقت,سرعت', '۴-۸ م', 'MID'],
];

// P143l: size بر اساس demand
const DEMAND_SIZE: Record<'HIGH' | 'MID' | 'LOW', number> = {
  HIGH: 0.4,
  MID: 0.25,
  LOW: 0.15,
};

export const PART3_NODES: StarNode[] = RAW_JOBS.map((raw, i) => {
  const [id, label, riasecCode, match, skills, salary, demand] = raw;
  const hue = ((i + 140) * 137) % 360;
  const color = `hsl(${hue}, 80%, 65%)`;
  const orbit = layoutByGalaxy(match, id, riasecCode, i + 140, RAW_JOBS.length + 140);
  return {
    id,
    label,
    position: [
      Math.cos(orbit.orbitAngle) * orbit.orbitRadius,
      0,
      Math.sin(orbit.orbitAngle) * orbit.orbitRadius,
    ],
    color,
    size: DEMAND_SIZE[demand],
    match,
    skills: skills.split(','),
    salary,
    demand,
    riasecCode,
    orbitRadius: orbit.orbitRadius,
    orbitAngle: orbit.orbitAngle,
    orbitSpeed: orbit.orbitSpeed,
    iqLevel: (match > 75 ? 'HIGH' : match > 50 ? 'MID' : 'LOW') as 'LOW' | 'MID' | 'HIGH',
  };
});