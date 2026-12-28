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
    title: 'گزارش مسیرسنجی علاقه‌های شغلی', summaryTitle: 'خلاصه نتیجه',
    patternTitle: 'نمای کلی امتیازها', profileTitle: 'سه علاقه برجسته',
    explorationTitle: 'زمینه‌های پیشنهادی برای کاوش', environmentTitle: 'محیط‌های یادگیری و فعالیت',
    planTitle: 'نقشه پیشنهادی ۹۰ روزه', reflectionTitle: 'پرسش‌هایی برای فکر کردن',
    disclaimerTitle: 'محدودیت‌ها و توضیح مهم',
    intro: 'این گزارش بر اساس پاسخ‌های ثبت‌شده در آزمون علاقه‌سنجی RIASEC تهیه شده است. نتیجه، تصویری از علاقه‌های ابرازشده در همین آزمون است؛ نه تعریف قطعی شخصیت یا آینده شما.',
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
    disclaimer: 'این ابزار برای خودشناسی و آشنایی آموزشی با علاقه‌های شغلی طراحی شده است. آزمون به‌تنهایی استعداد، مهارت، شخصیت، سلامت روان یا تناسب قطعی با یک شغل را تعیین نمی‌کند و جایگزین گفت‌وگو با مشاور آگاه نیست. پیشنهادها فقط نقطه شروعی برای تجربه و بررسی بیشتر هستند.',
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
    title: 'Career-interest exploration report', summaryTitle: 'Your summary',
    patternTitle: 'Score overview', profileTitle: 'Your three leading interests',
    explorationTitle: 'Areas to explore', environmentTitle: 'Learning and activity environments',
    planTitle: 'A suggested 90-day plan', reflectionTitle: 'Questions for reflection',
    disclaimerTitle: 'Important limitations',
    intro: 'This report is based on your recorded RIASEC interest responses. It describes interests expressed in this assessment, not a fixed definition of your personality or future.',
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
    disclaimer: 'This tool supports self-exploration and educational career-interest awareness. On its own, it does not determine aptitude, skill, personality, mental health, or definitive fit for a job, and it is not a substitute for a qualified adviser. Suggestions are starting points for further experience and discussion.',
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
    title: 'تقرير استكشاف الميول المهنية', summaryTitle: 'ملخص النتيجة',
    patternTitle: 'نظرة عامة على الدرجات', profileTitle: 'أبرز ثلاثة ميول',
    explorationTitle: 'مجالات يمكن استكشافها', environmentTitle: 'بيئات التعلم والنشاط',
    planTitle: 'خطة مقترحة لمدة ٩٠ يوماً', reflectionTitle: 'أسئلة للتفكير',
    disclaimerTitle: 'حدود مهمة للنتيجة',
    intro: 'أُعد هذا التقرير بناءً على إجاباتك المسجلة في مقياس الميول RIASEC. وهو يعرض الميول التي ظهرت في هذا الاختبار، ولا يحدد شخصيتك أو مستقبلك بصورة نهائية.',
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
    disclaimer: 'هذه الأداة مخصصة للاستكشاف الذاتي والتوعية التعليمية بالميول المهنية. ولا تحدد وحدها الاستعداد أو المهارة أو الشخصية أو الصحة النفسية أو الملاءمة النهائية لمهنة، ولا تغني عن الحوار مع مرشد مؤهل. الاقتراحات نقاط بداية للتجربة والنقاش فقط.',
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
    title: '职业兴趣探索报告', summaryTitle: '结果摘要',
    patternTitle: '兴趣分数概览', profileTitle: '最突出的三项兴趣',
    explorationTitle: '值得探索的方向', environmentTitle: '学习与活动环境',
    planTitle: '建议的 90 天计划', reflectionTitle: '思考问题',
    disclaimerTitle: '重要说明与局限',
    intro: '本报告依据你在 RIASEC 兴趣测评中的作答生成，反映的是本次测评中表达出的兴趣，并不构成对个性或未来的固定判断。',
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
    disclaimer: '本工具用于自我探索和职业兴趣教育，不单独判断天赋、技能、人格、心理健康，也不能确定某项职业是否适合你，更不能替代专业顾问的交流。建议仅作为进一步体验和讨论的起点。',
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
        body: copy.noNorms,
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
        body: copy.plan.join('\n\n'),
        bullets: copy.plan,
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
