// P143b: ۷۰ شغل اول (بخش ۱ از ۳) — داده فشرده
// هر شغل: id, label, riasecCode, match, skills (فشرده), salary, demand, color, size
import type { StarNode } from './constellation-data';

type RawJob = [string, string, string, number, string, string, 'HIGH' | 'MID' | 'LOW'];

const RAW_JOBS: RawJob[] = [
  // فناوری اطلاعات (۲۰ شغل)
  ['sw-engineer', 'مهندس نرم‌افزار', 'IRC', 92, 'برنامه‌نویسی,حل مسئله,کار تیمی', '۱۵-۲۵ م', 'HIGH'],
  ['frontend', 'توسعه‌دهنده فرانت‌اند', 'IRC', 88, 'React,CSS,UI/UX', '۱۲-۲۰ م', 'HIGH'],
  ['backend', 'توسعه‌دهنده بک‌اند', 'IRC', 85, 'Node.js,Database,API', '۱۴-۲۲ م', 'HIGH'],
  ['mobile', 'توسعه‌دهنده موبایل', 'IRC', 80, 'RN,iOS,Android', '۱۳-۲۱ م', 'MID'],
  ['devops', 'مهندس DevOps', 'IRC', 75, 'Docker,CI/CD,Linux', '۱۶-۲۶ م', 'HIGH'],
  ['data-scientist', 'دانشمند داده', 'IRE', 72, 'Python,آمار,ML', '۱۸-۳۰ م', 'HIGH'],
  ['ai-engineer', 'مهندس AI', 'IRE', 68, 'TensorFlow,ریاضیات', '۲۰-۳۵ م', 'HIGH'],
  ['security', 'متخصص امنیت', 'IRC', 65, 'Pentest,Network', '۱۶-۲۸ م', 'HIGH'],
  ['qa', 'مهندس تست', 'RC', 60, 'Testing,Automation', '۱۰-۱۸ م', 'MID'],
  ['pm', 'مدیر محصول', 'ECS', 58, 'Roadmap,تحلیل', '۱۸-۳۰ م', 'MID'],
  ['uiux', 'طراح UI/UX', 'AES', 55, 'Figma,UX Research', '۱۰-۱۸ م', 'MID'],
  ['game-dev', 'توسعه‌دهنده بازی', 'AIR', 52, 'Unity,C#', '۱۲-۲۲ م', 'LOW'],
  ['blockchain', 'توسعه‌دهنده بلاکچین', 'IRC', 48, 'Solidity,Web3', '۱۵-۳۰ م', 'LOW'],
  ['cloud-arch', 'معمار ابری', 'IRC', 45, 'AWS,Azure', '۲۰-۳۵ م', 'MID'],
  ['embedded', 'مهندس Embedded', 'RCI', 42, 'C/C++,میکروکنترلر', '۱۲-۲۰ م', 'LOW'],
  ['network', 'مهندس شبکه', 'RC', 38, 'Cisco,TCP/IP', '۱۰-۱۸ م', 'LOW'],
  ['support', 'پشتیبان فنی', 'RCS', 35, 'Troubleshooting', '۸-۱۴ م', 'MID'],
  ['intern-tech', 'کارآموز فنی', 'RCI', 30, 'یادگیری سریع', '۴-۸ م', 'HIGH'],
  ['teacher-code', 'مدرس برنامه‌نویسی', 'SAE', 28, 'آموزش,ارتباط', '۸-۱۵ م', 'MID'],
  ['cto', 'مدیر فنی (CTO)', 'ECS', 25, 'رهبری,معماری', '۳۰-۵۰ م', 'LOW'],
  // سلامت و پزشکی (۱۵ شغل)
  ['doctor', 'پزشک عمومی', 'ISA', 88, 'تشخیص,ارتباط,همدلی', '۲۵-۴۵ م', 'HIGH'],
  ['nurse', 'پرستار', 'SAE', 82, 'مراقبت,همدلی,استقامت', '۱۲-۲۰ م', 'HIGH'],
  ['dentist', 'دندانپزشک', 'RIA', 78, 'دقت,مهارت دست', '۳۰-۶۰ م', 'HIGH'],
  ['pharmacist', 'داروساز', 'ICE', 72, 'شیمی,دقت', '۱۵-۲۵ م', 'MID'],
  ['physio', 'فیزیوتراپیست', 'SRA', 70, 'آناتومی,حرکت‌درمانی', '۱۲-۲۲ م', 'HIGH'],
  ['psychologist', 'روان‌شناس', 'ISA', 68, 'همدلی,تحلیل,گوش دادن', '۱۵-۲۸ م', 'HIGH'],
  ['radiologist', 'رادیولوژیست', 'IRE', 65, 'تصویربرداری,دقت', '۳۰-۵۰ م', 'MID'],
  ['lab-tech', 'کارشناس آزمایشگاه', 'CIR', 60, 'میکروسکوپ,دقت', '۱۰-۱۸ م', 'MID'],
  ['midwife', 'ماما', 'SAE', 58, 'مراقبت,همدلی', '۱۲-۲۰ م', 'MID'],
  ['nutritionist', 'متخصص تغذیه', 'SIA', 55, 'تغذیه,ارتباط', '۱۰-۱۸ م', 'MID'],
  ['veterinarian', 'دامپزشک', 'RIA', 52, 'حیوانات,دقت', '۱۵-۲۵ م', 'MID'],
  ['optometrist', 'بینایی‌سنج', 'RIC', 48, 'اپتیک,دقت', '۱۵-۲۵ م', 'MID'],
  ['paramedic', 'امدادگر', 'RSE', 45, 'واکنش سریع,استقامت', '۸-۱۵ م', 'HIGH'],
  ['health-admin', 'مدیر بیمارستان', 'ECS', 40, 'مدیریت,بودجه', '۲۰-۳۵ م', 'MID'],
  ['med-rep', 'نماینده دارو', 'ES', 35, 'فروش,ارتباط', '۱۰-۲۰ م', 'MID'],
  // مهندسی (۱۵ شغل)
  ['civil', 'مهندس عمران', 'RIC', 80, 'سازه,نقشه‌کشی', '۱۵-۲۸ م', 'HIGH'],
  ['mechanical', 'مهندس مکانیک', 'RIC', 78, 'مکانیک,طراحی', '۱۵-۲۵ م', 'HIGH'],
  ['electrical', 'مهندس برق', 'RIC', 75, 'مدار,الکترونیک', '۱۵-۲۵ م', 'HIGH'],
  ['chemical', 'مهندس شیمی', 'IRC', 72, 'شیمی,فرآیند', '۱۵-۲۵ م', 'MID'],
  ['industrial', 'مهندس صنایع', 'ECR', 70, 'بهینه‌سازی,آمار', '۱۴-۲۲ م', 'MID'],
  ['aerospace', 'مهندس هوافضا', 'IR', 65, 'آیرودینامیک,ریاضیات', '۲۰-۳۵ م', 'LOW'],
  ['architect', 'معمار', 'AIR', 62, 'طراحی,خلاقیت', '۱۵-۳۰ م', 'MID'],
  ['surveyor', 'نقشه‌بردار', 'RCE', 58, 'GPS,دقت', '۱۰-۱۸ م', 'MID'],
  ['robotics', 'مهندس رباتیک', 'IRC', 55, 'ربات,برنامه‌نویسی', '۱۸-۳۰ م', 'MID'],
  ['materials', 'مهندس مواد', 'IRC', 52, 'متالورژی,شیمی', '۱۴-۲۲ م', 'MID'],
  ['petroleum', 'مهندس نفت', 'RCE', 48, 'حفاری,ایمنی', '۲۰-۴۰ م', 'LOW'],
  ['mining', 'مهندس معدن', 'RCE', 45, 'استخراج,ایمنی', '۱۵-۲۵ م', 'LOW'],
  ['agricultural', 'مهندس کشاورزی', 'RAS', 42, 'گیاه,خاک', '۱۰-۱۸ م', 'MID'],
  ['environmental', 'مهندس محیط زیست', 'IRS', 40, 'اکوسیستم,پایداری', '۱۲-۲۰ م', 'MID'],
  ['quality-eng', 'مهندس کیفیت', 'CRE', 38, 'ISO,آمار', '۱۲-۲۰ م', 'MID'],
  // کسب‌وکار و مالی (۱۰ شغل)
  ['accountant', 'حسابدار', 'CE', 70, 'دفترداری,دقت', '۸-۱۵ م', 'HIGH'],
  ['financial-analyst', 'تحلیلگر مالی', 'EIC', 68, 'مدل‌سازی,اکسل', '۱۵-۲۵ م', 'HIGH'],
  ['auditor', 'حسابرس', 'CE', 65, 'بازرسی,دقت', '۱۲-۲۰ م', 'MID'],
  ['sales', 'کارشناس فروش', 'ES', 60, 'مذاکره,ارتباط', '۱۰-۲۵ م', 'HIGH'],
  ['marketing', 'کارشناس بازاریابی', 'EAS', 58, 'تبلیغات,خلاقیت', '۱۰-۱۸ م', 'MID'],
  ['hr', 'کارشناس منابع انسانی', 'SEC', 55, 'ارتباط,ارزیابی', '۸-۱۵ م', 'MID'],
  ['banker', 'کارمند بانک', 'CSE', 52, 'خدمات,دقت', '۸-۱۴ م', 'MID'],
  ['insurance', 'کارشناس بیمه', 'CSE', 48, 'ارزیابی ریسک', '۸-۱۵ م', 'MID'],
  ['real-estate', 'مشاور املاک', 'ES', 45, 'مذاکره,بازار', '۱۰-۲۵ م', 'MID'],
  ['entrepreneur', 'کارآفرین', 'EAS', 40, 'ریسک,رهبری', 'نامحدود', 'MID'],
  // هنر و رسانه (۱۰ شغل)
  ['graphic', 'طراح گرافیک', 'AES', 65, 'Photoshop,خلاقیت', '۸-۱۶ م', 'MID'],
  ['filmmaker', 'فیلم‌ساز', 'AER', 62, 'کارگردانی,تدوین', '۱۰-۲۵ م', 'LOW'],
  ['photographer', 'عکاس', 'ARE', 58, 'دوربین,نور', '۸-۱۸ م', 'MID'],
  ['writer', 'نویسنده', 'AIS', 55, 'زبان,خلاقیت', '۸-۱۸ م', 'MID'],
  ['translator', 'مترجم', 'AIS', 52, 'زبان,دقت', '۸-۱۵ م', 'MID'],
  ['journalist', 'روزنامه‌نگار', 'AES', 50, 'تحقیق,نوشتن', '۱۰-۱۸ م', 'LOW'],
  ['actor', 'بازیگر', 'AES', 45, 'بیان,حضور', 'نامحدود', 'LOW'],
  ['musician', 'موسیقی‌دان', 'ARI', 42, 'ساز,خلاقیت', 'نامحدود', 'LOW'],
  // P143q: مشاغل آینده (۸ شغل) — همگی در مدار اول (AI > 70)
  ['ai-ml-specialist', 'متخصص هوش مصنوعی و یادگیری ماشین', 'IRE', 95, 'Python,TensorFlow,ریاضیات', '۲۵-۴۰ م', 'HIGH'],
  ['big-data-specialist', 'متخصص داده‌های کلان', 'IRC', 92, 'Hadoop,Spark,SQL', '۲۰-۳۵ م', 'HIGH'],
  ['fintech-engineer', 'مهندس فین‌تک', 'IRE', 88, 'Blockchain,API,امنیت', '۲۰-۳۵ م', 'HIGH'],
  ['cybersecurity-specialist', 'متخصص امنیت سایبری', 'IRC', 90, 'Pentest,Network,Forensics', '۱۸-۳۲ م', 'HIGH'],
  ['sustainability-specialist', 'متخصص پایداری و انرژی تجدیدپذیر', 'IRE', 85, 'انرژی خورشیدی,بادی,پایداری', '۱۵-۲۸ م', 'HIGH'],
  ['bi-analyst', 'تحلیلگر هوش تجاری', 'ICE', 82, 'SQL,Tableau,PowerBI', '۱۵-۲۵ م', 'HIGH'],
  ['greenhouse-tech', 'تکنسین گلخانه هوشمند', 'RCI', 78, 'هیدروپونیک,اتوماسیون,کشاورزی', '۱۰-۲۰ م', 'HIGH'],
  ['energy-data-analyst', 'تحلیلگر داده انرژی', 'IRE', 80, 'Python,مدل‌سازی,بهینه‌سازی', '۱۵-۲۵ م', 'HIGH'],
];

// P143k: part1 — position + orbitRadius/orbitAngle/orbitSpeed
import { layoutByGalaxy } from './galaxy-layout';

// P143l: size بر اساس demand (HIGH=0.4, MID=0.25, LOW=0.15)
const DEMAND_SIZE: Record<'HIGH' | 'MID' | 'LOW', number> = {
  HIGH: 0.4,
  MID: 0.25,
  LOW: 0.15,
};

export const PART1_NODES: StarNode[] = RAW_JOBS.map((raw, i) => {
  const [id, label, riasecCode, match, skills, salary, demand] = raw;
  const hue = (i * 137) % 360;
  const color = `hsl(${hue}, 80%, 65%)`;
  const orbit = layoutByGalaxy(match, id, riasecCode, i, RAW_JOBS.length);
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