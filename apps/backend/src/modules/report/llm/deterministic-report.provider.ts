import { Injectable } from '@nestjs/common';
import type {
  LlmProvider,
  LlmReportInput,
  LlmReportOutput,
  ReportContentSection,
  ReportLocale,
} from './llm.provider.js';

type DimensionCopy = { name: string; description: string; activities: string[] };
type Copy = {
  title: string; summaryTitle: string; patternTitle: string; profileTitle: string;
  explorationTitle: string; environmentTitle: string; planTitle: string;
  reflectionTitle: string; disclaimerTitle: string; intro: string; codeLabel: string;
  noNorms: string; plan: string[]; prompts: string[]; disclaimer: string;
  dimensions: Record<string, DimensionCopy>;
};

const COPY: Record<ReportLocale, Copy> = {
  fa: {
    title: 'گزارش علاقه‌سنجی آموزشی توکپا مبتنی بر RIASEC', summaryTitle: 'خلاصه نتیجه',
    patternTitle: 'نمای کلی امتیازها', profileTitle: 'سه علاقه برجسته',
    explorationTitle: 'زمینه‌های پیشنهادی برای کاوش', environmentTitle: 'محیط‌های یادگیری و فعالیت',
    planTitle: 'نقشه پیشنهادی ۹۰ روزه', reflectionTitle: 'پرسش‌هایی برای فکر کردن',
    disclaimerTitle: 'محدودیت‌ها و توضیح مهم',
    intro: 'این گزارش بر پایه آزمون علاقه‌سنجی آموزشی توکپا مبتنی بر چارچوب RIASEC تهیه شده است. نتیجه بازتاب علاقه‌های ابرازشده در پاسخ‌های شماست و نه تعریف قطعی شخصیت، توانایی یا آینده شما.',
    codeLabel: 'کد سه‌حرفی Holland',
    noNorms: 'امتیازها میانگین پاسخ‌ها در مقیاس ۱ تا ۵ هستند. چون هنجار معتبر جمعیتی برای این نسخه در دسترس نیست، از برچسب‌هایی مانند «بالاتر از حد معمول»، درصدک یا سطح توانایی استفاده نمی‌کنیم.',
    plan: [
      'ماه اول: سه فعالیت کوتاه و کم‌هزینه از زمینه‌های برجسته را تجربه کنید و بعد از هر تجربه بنویسید چه چیزی برایتان جذاب یا دشوار بود.',
      'ماه دوم: یکی از فعالیت‌ها را به یک پروژه کوچک تبدیل کنید؛ نمونه‌ای بسازید، چیزی را بررسی کنید یا به شکل محدود به دیگران کمک کنید.',
      'ماه سوم: تجربه‌ها را با یک فرد قابل اعتماد، والد یا مشاور آموزشی مرور کنید و یک گام بعدی واقع‌بینانه انتخاب کنید.',
    ],
    prompts: [
      'کدام فعالیت باعث شد زمان را کمتر احساس کنید؟',
      'در کدام تجربه دوست داشتید بیشتر یاد بگیرید یا ادامه دهید؟',
      'کدام بخش نتیجه با تجربه واقعی شما همخوان نبود و نیاز به بررسی بیشتر دارد؟',
    ],
    disclaimer: 'این ابزار، آزمون علاقه‌سنجی آموزشی توکپا مبتنی بر چارچوب RIASEC است و نسخه رسمی O*NET Interest Profiler یا ابزار روان‌سنجی اعتبارسنجی‌شده محسوب نمی‌شود. این نسخه هنجار جمعیتی یا شواهد اعتبارسنجی روان‌سنجی تثبیت‌شده ندارد. نتیجه فقط برای خودشناسی و کاوش آموزشی است و به‌تنهایی استعداد، مهارت، شخصیت، سلامت روان یا تناسب قطعی با یک شغل را تعیین نمی‌کند. پیشنهادها نقطه شروع تجربه و گفت‌وگو هستند، نه دستور انتخاب رشته یا شغل.',
    dimensions: {
      R: { name: 'واقع‌گرا', description: 'علاقه به کار عملی، ابزار، ساختن، تعمیر یا تعامل با محیط فیزیکی.', activities: ['ساخت یا تعمیر یک وسیله ساده', 'آزمایش عملی یا فعالیت در طبیعت', 'کار با ابزار یا تجهیزات آموزشی'] },
      I: { name: 'جستجوگر', description: 'علاقه به پرسشگری، تحلیل، کشف الگوها و فهم چرایی پدیده‌ها.', activities: ['بررسی یک پرسش علمی و ثبت یافته‌ها', 'تحلیل داده‌های ساده یا حل یک مسئله', 'طراحی یک آزمایش کوچک و امن'] },
      A: { name: 'هنری', description: 'علاقه به بیان خلاق، طراحی، روایت و ساختن ایده‌های تازه.', activities: ['طراحی یک اثر یا محصول خلاق', 'نوشتن، عکاسی یا ساخت محتوای کوتاه', 'بازآفرینی یک ایده با روش شخصی'] },
      S: { name: 'اجتماعی', description: 'علاقه به یادگیری همراه دیگران، آموزش، حمایت و همکاری.', activities: ['آموزش یک موضوع به هم‌گروهی', 'همکاری در یک فعالیت داوطلبانه مناسب سن', 'طراحی راهی برای کمک به حل یک نیاز واقعی'] },
      E: { name: 'متهور', description: 'علاقه به پیش‌برد ایده‌ها، اثرگذاری، مذاکره و سازمان‌دهی فعالیت گروهی.', activities: ['هماهنگی یک پروژه کوچک گروهی', 'ارائه یک ایده و دریافت بازخورد', 'برنامه‌ریزی یک رویداد کوچک'] },
      C: { name: 'قراردادی', description: 'علاقه به نظم، دقت، سازمان‌دهی اطلاعات و پیگیری مراحل.', activities: ['ساخت یک برنامه یا جدول پیگیری', 'دسته‌بندی و مرتب‌سازی اطلاعات', 'مدیریت یک پروژه با چک‌لیست'] },
    },
  },
  en: {
    title: 'Tookepa educational RIASEC interest exploration report', summaryTitle: 'Your summary',
    patternTitle: 'Score overview', profileTitle: 'Your three leading interests',
    explorationTitle: 'Areas to explore', environmentTitle: 'Learning and activity environments',
    planTitle: 'A suggested 90-day plan', reflectionTitle: 'Questions for reflection',
    disclaimerTitle: 'Important limitations',
    intro: 'This report is based on Tookepa’s educational interest exploration assessment using the RIASEC framework. It reflects interests expressed in your responses, not a fixed definition of your personality, abilities, or future.',
    codeLabel: 'Three-letter Holland code',
    noNorms: 'Scores are mean responses on a 1-to-5 scale. No validated population norms are available for this version, so we do not assign percentiles, ability levels, or above/below-average labels.',
    plan: [
      'Month 1: Try three short, low-cost activities related to your leading interests. After each one, note what felt engaging or difficult.',
      'Month 2: Turn one activity into a small project: make a sample, investigate a question, or help someone in a limited and appropriate way.',
      'Month 3: Review what you learned with a trusted adult, parent, or education adviser, then choose one realistic next step.',
    ],
    prompts: [
      'Which activity made you lose track of time?',
      'Which experience made you want to learn more or continue?',
      'Which part of this result does not match your real experience and deserves a closer look?',
    ],
    disclaimer: 'This is Tookepa’s educational interest exploration assessment based on the RIASEC framework. It is not the official O*NET Interest Profiler and is not a psychometrically validated instrument. This version has no established population norms or psychometric validation evidence. It supports self-exploration only; it does not determine aptitude, skill, personality, mental health, or definitive job fit, and it does not replace qualified guidance. Suggestions are starting points for experience and discussion, not instructions for choosing a study path or career.',
    dimensions: {
      R: { name: 'Realistic', description: 'Interest in practical work, tools, building, repair, or the physical environment.', activities: ['Build or repair a simple object', 'Try a safe hands-on or outdoor activity', 'Work with learning tools or equipment'] },
      I: { name: 'Investigative', description: 'Interest in asking questions, analysis, patterns, and understanding why things happen.', activities: ['Research a science question and record findings', 'Analyze simple data or solve a problem', 'Design a small, safe experiment'] },
      A: { name: 'Artistic', description: 'Interest in creative expression, design, storytelling, and developing original ideas.', activities: ['Design a creative piece or product', 'Write, photograph, or create short media', 'Reimagine an idea in your own way'] },
      S: { name: 'Social', description: 'Interest in learning with others, teaching, support, and collaboration.', activities: ['Teach a topic to a peer', 'Join an age-appropriate service activity', 'Find a practical way to help address a need'] },
      E: { name: 'Enterprising', description: 'Interest in moving ideas forward, influence, negotiation, and organizing group activity.', activities: ['Coordinate a small group project', 'Present an idea and gather feedback', 'Plan a small event'] },
      C: { name: 'Conventional', description: 'Interest in order, accuracy, organizing information, and following clear processes.', activities: ['Create a schedule or tracking sheet', 'Sort and organize information', 'Manage a small project with a checklist'] },
    },
  },
  ar: {
    title: 'تقرير توكبا التعليمي لاستكشاف الميول وفق إطار RIASEC', summaryTitle: 'ملخص النتيجة',
    patternTitle: 'نظرة عامة على الدرجات', profileTitle: 'أبرز ثلاثة ميول',
    explorationTitle: 'مجالات يمكن استكشافها', environmentTitle: 'بيئات التعلم والنشاط',
    planTitle: 'خطة مقترحة لمدة ٩٠ يوماً', reflectionTitle: 'أسئلة للتفكير',
    disclaimerTitle: 'حدود مهمة للنتيجة',
    intro: 'أُعد هذا التقرير بناءً على إجاباتك في أداة توكبا التعليمية لاستكشاف الميول وفق إطار RIASEC. وهو يعكس الميول التي ظهرت في إجاباتك، ولا يحدد شخصيتك أو قدراتك أو مستقبلك بصورة نهائية.',
    codeLabel: 'رمز هولاند الثلاثي',
    noNorms: 'الدرجات هي متوسط الإجابات على مقياس من ١ إلى ٥. لا تتوفر معايير سكانية موثقة لهذه النسخة، لذلك لا نعرض نسباً مئوية أو مستويات قدرة أو مقارنات مع الآخرين.',
    plan: [
      'الشهر الأول: جرّب ثلاثة أنشطة قصيرة ومنخفضة التكلفة مرتبطة بميولك الأبرز، وسجّل ما كان ممتعاً أو صعباً بعد كل تجربة.',
      'الشهر الثاني: حوّل أحد الأنشطة إلى مشروع صغير؛ أنشئ نموذجاً أو ابحث سؤالاً أو ساعد شخصاً بطريقة محدودة ومناسبة.',
      'الشهر الثالث: راجع تجاربك مع شخص بالغ تثق به أو أحد الوالدين أو مرشد تعليمي، ثم اختر خطوة تالية واقعية.',
    ],
    prompts: [
      'أي نشاط جعلك لا تشعر بمرور الوقت؟',
      'أي تجربة جعلتك ترغب في التعلم أكثر أو الاستمرار؟',
      'أي جزء من النتيجة لا ينسجم مع تجربتك الواقعية ويحتاج إلى مراجعة؟',
    ],
    disclaimer: 'هذه أداة توكبا التعليمية لاستكشاف الميول وفق إطار RIASEC، وليست أداة O*NET Interest Profiler الرسمية ولا اختباراً نفسياً موثق الصلاحية. لا تتوفر لهذه النسخة معايير سكانية معتمدة أو أدلة تحقق نفسي مثبتة. وهي تدعم الاستكشاف الذاتي فقط؛ ولا تحدد بمفردها الاستعداد أو المهارة أو الشخصية أو الصحة النفسية أو الملاءمة النهائية لمهنة، ولا تغني عن الإرشاد المؤهل. الاقتراحات نقاط بداية للتجربة والنقاش وليست تعليمات لاختيار الدراسة أو المهنة.',
    dimensions: {
      R: { name: 'الواقعي', description: 'اهتمام بالعمل العملي والأدوات والبناء والإصلاح والبيئة المادية.', activities: ['صنع شيء بسيط أو إصلاحه', 'تجربة نشاط عملي آمن أو نشاط في الهواء الطلق', 'استخدام أدوات أو معدات تعليمية'] },
      I: { name: 'الباحث', description: 'اهتمام بطرح الأسئلة والتحليل واكتشاف الأنماط وفهم الأسباب.', activities: ['بحث سؤال علمي وتدوين النتائج', 'تحليل بيانات بسيطة أو حل مسألة', 'تصميم تجربة صغيرة وآمنة'] },
      A: { name: 'الفني', description: 'اهتمام بالتعبير الإبداعي والتصميم والسرد وتطوير الأفكار الجديدة.', activities: ['تصميم عمل أو منتج إبداعي', 'الكتابة أو التصوير أو إنشاء محتوى قصير', 'إعادة ابتكار فكرة بأسلوبك'] },
      S: { name: 'الاجتماعي', description: 'اهتمام بالتعلم مع الآخرين والتعليم والدعم والتعاون.', activities: ['شرح موضوع لزميل', 'المشاركة في نشاط خدمة مناسب للعمر', 'ابتكار طريقة للمساعدة في تلبية حاجة واقعية'] },
      E: { name: 'المبادر', description: 'اهتمام بتحريك الأفكار والتأثير والتفاوض وتنظيم الأنشطة الجماعية.', activities: ['تنسيق مشروع جماعي صغير', 'عرض فكرة وجمع الآراء', 'التخطيط لفعالية صغيرة'] },
      C: { name: 'التقليدي المنظم', description: 'اهتمام بالنظام والدقة وتنظيم المعلومات واتباع الخطوات الواضحة.', activities: ['إنشاء جدول أو قائمة متابعة', 'تصنيف المعلومات وترتيبها', 'إدارة مشروع صغير باستخدام قائمة تحقق'] },
    },
  },
  zh: {
    title: 'Tookepa 基于 RIASEC 框架的教育性兴趣探索报告', summaryTitle: '结果摘要',
    patternTitle: '兴趣分数概览', profileTitle: '最突出的三项兴趣',
    explorationTitle: '值得探索的方向', environmentTitle: '学习与活动环境',
    planTitle: '建议的 90 天计划', reflectionTitle: '思考问题',
    disclaimerTitle: '重要说明与局限',
    intro: '本报告依据你在 Tookepa 基于 RIASEC 框架的教育性兴趣探索测评中的作答生成，反映的是你在回答中表达出的兴趣，并不构成对个性、能力或未来的固定判断。',
    codeLabel: '三字母 Holland 代码',
    noNorms: '分数是 1 至 5 分量表上的平均作答。当前版本没有经过验证的群体常模，因此不提供百分位、能力等级或与他人的高低比较。',
    plan: [
      '第 1 个月：尝试三项与突出兴趣相关、时间短且成本较低的活动。每次结束后记录有趣或困难的部分。',
      '第 2 个月：把其中一项活动变成小项目，例如制作样品、研究一个问题，或以适当且有限的方式帮助他人。',
      '第 3 个月：与可信任的成年人、家长或教育顾问回顾体验，然后选择一个现实可行的下一步。',
    ],
    prompts: [
      '哪项活动让你感觉时间过得特别快？',
      '哪次体验让你想继续学习或深入尝试？',
      '结果中的哪些部分与你的真实体验不一致，值得进一步了解？',
    ],
    disclaimer: '本工具是 Tookepa 基于 RIASEC 框架开发的教育性兴趣探索测评，并非官方 O*NET Interest Profiler，也不是经过心理测量学验证的测验。本版本尚无成熟的群体常模或心理测量验证证据。它仅用于自我探索，不能单独判断天赋、技能、人格、心理健康或某项职业是否适合你，也不能替代专业指导。建议只是进一步体验和讨论的起点，而非专业或职业选择指令。',
    dimensions: {
      R: { name: '现实型', description: '对动手实践、工具、建造、维修或实体环境感兴趣。', activities: ['制作或维修一件简单物品', '尝试安全的动手或户外活动', '使用学习工具或设备'] },
      I: { name: '研究型', description: '对提问、分析、发现规律和理解事物原因感兴趣。', activities: ['研究一个科学问题并记录发现', '分析简单数据或解决问题', '设计一个小型且安全的实验'] },
      A: { name: '艺术型', description: '对创意表达、设计、叙事和原创想法感兴趣。', activities: ['设计一件创意作品或产品', '写作、摄影或制作短内容', '用自己的方式重新构思一个想法'] },
      S: { name: '社会型', description: '对与他人共同学习、教学、支持和合作感兴趣。', activities: ['向同伴讲解一个主题', '参加适合年龄的服务活动', '寻找帮助解决实际需求的方法'] },
      E: { name: '企业型', description: '对推动想法、影响他人、协商和组织团队活动感兴趣。', activities: ['协调一个小组项目', '展示一个想法并收集反馈', '策划一项小型活动'] },
      C: { name: '常规型', description: '对秩序、准确性、信息整理和按步骤完成任务感兴趣。', activities: ['制作日程或进度表', '分类并整理信息', '用清单管理一个小项目'] },
    },
  },
};

function formatScore(score: number, locale: ReportLocale): string {
  const languageTag = {
    fa: 'fa-IR',
    en: 'en-US',
    ar: 'ar',
    zh: 'zh-CN',
  }[locale];
  return new Intl.NumberFormat(languageTag, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(score);
}

function ageGuidance(ageBand: LlmReportInput['ageBand'], locale: ReportLocale): string {
  const copy: Record<ReportLocale, Record<LlmReportInput['ageBand'], string>> = {
    fa: {
      '7-10': 'در این سن، تجربه‌های کوتاه، بازی‌محور و همراهی بزرگسال قابل اعتماد مناسب‌ترند.',
      '11-14': 'در این سن، پروژه‌های کوچک و فرصت امتحان‌کردن چند فعالیت متفاوت می‌توانند به شناخت بهتر علاقه‌ها کمک کنند.',
      '15-18': 'در این سن، تجربه پروژه‌ای، گفت‌وگو با افراد شاغل و بررسی مسیرهای آموزشی می‌تواند به تصمیم آگاهانه‌تر کمک کند.',
    },
    en: {
      '7-10': 'At this age, short playful experiences with a trusted adult are usually the most useful starting point.',
      '11-14': 'At this age, small projects and trying different activities can help clarify interests.',
      '15-18': 'At this age, project experience, conversations with practitioners, and exploring learning pathways can support informed choices.',
    },
    ar: {
      '7-10': 'في هذا العمر، تكون التجارب القصيرة القائمة على اللعب وبمرافقة شخص بالغ موثوق نقطة بداية مناسبة.',
      '11-14': 'في هذا العمر، تساعد المشاريع الصغيرة وتجربة أنشطة متنوعة على توضيح الميول.',
      '15-18': 'في هذا العمر، قد تدعم المشاريع والحوار مع أصحاب الخبرة واستكشاف المسارات التعليمية اتخاذ خيارات أكثر وعياً.',
    },
    zh: {
      '7-10': '这个年龄段适合从简短、有趣并由可信任成年人陪伴的体验开始。',
      '11-14': '这个年龄段可以通过小项目和尝试不同活动来逐步了解兴趣。',
      '15-18': '这个年龄段可通过项目实践、与从业者交流和了解学习路径来支持更审慎的选择。',
    },
  };
  return copy[locale][ageBand];
}

@Injectable()
export class DeterministicReportProvider implements LlmProvider {
  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    const copy = COPY[input.locale];
    const top = input.ranking.slice(0, 3);
    const topNames = top.map(({ dimension }) => copy.dimensions[dimension].name);
    const hasTiedScores = new Set(input.ranking.map(({ score }) => score)).size < input.ranking.length;
    const tieNote = {
      fa: 'برخی بُعدها امتیاز یکسان دارند. ترتیب نمایش و کد سه‌حرفی از قاعده ثابت مرتب‌سازی پیروی می‌کند و برتری قطعی سه علاقه اول را نشان نمی‌دهد.',
      en: 'Some dimensions have equal scores. The displayed order and three-letter code follow a fixed sorting rule and do not prove that the first three interests are definitively stronger.',
      ar: 'تحصل بعض الأبعاد على درجات متساوية. يتبع ترتيب العرض والرمز الثلاثي قاعدة ثابتة ولا يثبت تفوق الميول الثلاثة الأولى بصورة قاطعة.',
      zh: '部分维度分数相同。展示顺序和三字母代码遵循固定排序规则，并不能证明前三项兴趣必然更强。',
    }[input.locale];
    const scorePatternBody = copy.noNorms + (hasTiedScores ? ' ' + tieNote : '');
    const agePlans: Record<ReportLocale, Record<LlmReportInput['ageBand'], string[]>> = {
      fa: {
        '7-10': ['ماه اول: با همراهی بزرگسال قابل اعتماد، سه بازی یا فعالیت کوتاه و امن را امتحان کن؛ لذت و تجربه مهم‌تر از نتیجه است.', 'ماه دوم: یکی از فعالیت‌ها را به کاردستی، بازی یا آزمایش کوچک تبدیل کن و درباره آن گفت‌وگو کن.', 'ماه سوم: با کمک خانواده یا مربی یک فعالیت سرگرم‌کننده دیگر انتخاب کن؛ نیازی به تصمیم‌گیری درباره شغل آینده نیست.'],
        '11-14': ['ماه اول: سه فعالیت متفاوت مرتبط با علاقه‌ها را در مدرسه، خانه یا محیط آموزشی امن امتحان و ثبت کن.', 'ماه دوم: یک پروژه کوچک انفرادی یا گروهی انجام بده؛ هدف تجربه و یادگیری است، نه عملکرد حرفه‌ای.', 'ماه سوم: آموخته‌ها را با والد، معلم یا مشاور مرور کن و یک مهارت یا تجربه بعدی را انتخاب کن.'],
        '15-18': ['ماه اول: سه تجربه هدفمند مانند پروژه کوتاه، کارگاه مقدماتی یا گفت‌وگو با فرد آگاه برنامه‌ریزی کن.', 'ماه دوم: یک پروژه قابل ارائه یا تجربه آموزشی/داوطلبانه متناسب با سن انجام بده و مهارت‌ها و چالش‌ها را ثبت کن.', 'ماه سوم: علاقه‌ها را در کنار مهارت‌های واقعی، ارزش‌ها، شرایط تحصیلی و فرصت‌ها بررسی کن و مسیرهای آموزشی را برای تحقیق بیشتر فهرست کن؛ فقط بر پایه این گزارش تصمیم نهایی نگیر.'],
      },
      en: {
        '7-10': ['Month 1: With a trusted adult, try three short, safe games or activities; enjoyment and experience matter more than outcomes.', 'Month 2: Turn one activity into a simple craft, game, or small experiment and talk about what you enjoyed.', 'Month 3: Choose another enjoyable activity with family or a mentor; there is no need to decide on a future career.'],
        '11-14': ['Month 1: Try and briefly record three different interest-related activities at school, at home, or in a safe learning setting.', 'Month 2: Complete a small individual or group project; the goal is exploration and learning, not professional performance.', 'Month 3: Review what you learned with a parent, teacher, or adviser and choose a skill or experience to explore next.'],
        '15-18': ['Month 1: Plan three purposeful experiences, such as a short project, introductory workshop, or conversation with a knowledgeable person.', 'Month 2: Complete an age-appropriate portfolio project or learning/volunteer experience and record the skills and challenges involved.', 'Month 3: Consider interests alongside demonstrated skills, values, study requirements, and opportunities. List learning pathways for further research; do not make a final decision from this report alone.'],
      },
      ar: {
        '7-10': ['الشهر الأول: جرّب مع شخص بالغ موثوق ثلاث ألعاب أو أنشطة قصيرة وآمنة؛ فالاستمتاع والتجربة أهم من النتيجة.', 'الشهر الثاني: حوّل أحد الأنشطة إلى عمل يدوي أو لعبة أو تجربة صغيرة، وتحدث عما استمتعت به.', 'الشهر الثالث: اختر مع الأسرة أو المرشد نشاطاً ممتعاً آخر؛ لا حاجة لاتخاذ قرار بشأن مهنة المستقبل.'],
        '11-14': ['الشهر الأول: جرّب وسجّل ثلاثة أنشطة مختلفة مرتبطة بالميول في المدرسة أو المنزل أو بيئة تعليمية آمنة.', 'الشهر الثاني: أنجز مشروعاً صغيراً فردياً أو جماعياً؛ فالهدف هو الاستكشاف والتعلم لا الأداء المهني.', 'الشهر الثالث: راجع ما تعلمته مع أحد الوالدين أو المعلم أو المرشد، ثم اختر مهارة أو تجربة تالية.'],
        '15-18': ['الشهر الأول: خطط لثلاث تجارب هادفة مثل مشروع قصير أو ورشة تمهيدية أو حوار مع شخص ذي خبرة.', 'الشهر الثاني: أنجز مشروعاً مناسباً لعمرك يمكن عرضه أو تجربة تعليمية/تطوعية، وسجّل المهارات والتحديات.', 'الشهر الثالث: راجع الميول مع المهارات والقيم ومتطلبات الدراسة والفرص المتاحة، وحدد مسارات تعليمية لمزيد من البحث؛ لا تتخذ قراراً نهائياً اعتماداً على التقرير وحده.'],
      },
      zh: {
        '7-10': ['第 1 个月：在可信任成年人的陪伴下，尝试三项安全、有趣的短时活动；体验比结果更重要。', '第 2 个月：把其中一项活动变成简单手工、游戏或小实验，并聊聊喜欢的部分。', '第 3 个月：与家人或导师一起选择另一项有趣活动；无需决定未来职业。'],
        '11-14': ['第 1 个月：在学校、家中或安全的学习环境中尝试并记录三项与兴趣相关的不同活动。', '第 2 个月：完成一个小型个人或团队项目；目标是探索和学习，而非达到职业水平。', '第 3 个月：与家长、老师或顾问回顾收获，再选择一项技能或体验继续探索。'],
        '15-18': ['第 1 个月：安排三项有目的的体验，例如短期项目、入门工作坊或与相关领域人士交流。', '第 2 个月：完成一项适龄作品集项目或学习/志愿体验，并记录使用的技能和遇到的挑战。', '第 3 个月：结合已展现的技能、价值观、学习要求和现实机会审视兴趣，列出值得进一步研究的学习路径；不要仅凭本报告作最终决定。'],
      },
    };
    const plan = agePlans[input.locale][input.ageBand];
    const nameSeparator = { fa: '، ', en: ', ', ar: '، ', zh: '、' }[input.locale];
    const explorationIntro = {
      fa: 'این فعالیت‌ها پیشنهاد شغلی قطعی نیستند؛ آن‌ها را به‌عنوان تجربه‌هایی برای شناخت بهتر علاقه‌ها در نظر بگیرید.',
      en: 'These activities are not definitive career recommendations; use them as experiences to learn more about your interests.',
      ar: 'هذه الأنشطة ليست توصيات مهنية نهائية؛ استخدمها كتجارب لفهم ميولك بصورة أفضل.',
      zh: '这些活动不是确定的职业建议，而是帮助你进一步了解兴趣的体验。',
    }[input.locale];

    const sections: ReportContentSection[] = [
      {
        id: 'summary',
        title: copy.summaryTitle,
        body: copy.intro + ' ' + ageGuidance(input.ageBand, input.locale),
        bullets: [copy.codeLabel + ': ' + input.hollandCode, ...top.map(({ dimension, score }) =>
          copy.dimensions[dimension].name + ': ' + formatScore(score, input.locale) + ' / ' + formatScore(5, input.locale))],
      },
      {
        id: 'score-pattern',
        title: copy.patternTitle,
        body: scorePatternBody,
        bullets: input.ranking.map(({ dimension, score, rank }) =>
          rank + '. ' + copy.dimensions[dimension].name + ' — ' + formatScore(score, input.locale) + ' / ' + formatScore(5, input.locale)),
      },
      {
        id: 'leading-interests',
        title: copy.profileTitle,
        body: topNames.join(nameSeparator),
        bullets: top.map(({ dimension }) =>
          copy.dimensions[dimension].name + ': ' + copy.dimensions[dimension].description),
      },
      {
        id: 'exploration',
        title: copy.explorationTitle,
        body: explorationIntro,
        bullets: top.flatMap(({ dimension }) =>
          copy.dimensions[dimension].activities.map((activity) =>
            copy.dimensions[dimension].name + ': ' + activity)),
      },
      {
        id: 'environment',
        title: copy.environmentTitle,
        body: top.map(({ dimension }) => copy.dimensions[dimension].description).join(' '),
      },
      {
        id: '90-day-plan',
        title: copy.planTitle,
        body: plan.join('\n\n'),
        bullets: plan,
      },
      {
        id: 'reflection',
        title: copy.reflectionTitle,
        body: copy.prompts.join('\n'),
        bullets: copy.prompts,
      },
      {
        id: 'limitations',
        title: copy.disclaimerTitle,
        body: copy.disclaimer,
      },
    ];

    const text = '# ' + copy.title + '\n\n' + sections.map((section) => {
      const bullets = section.bullets?.length
        ? '\n' + section.bullets.map((item) => '- ' + item).join('\n')
        : '';
      return '## ' + section.title + '\n' + section.body + bullets;
    }).join('\n\n');

    return {
      text,
      model: 'deterministic-report-v1',
      tokensUsed: 0,
      sections,
    };
  }
}
