'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type Task = { id: number; title: string; time?: string; day?: number; tone: string };

const COPY = {
  fa: {
    title: 'برنامه هفتگی', subtitle: 'کارهایت را در طول هفته ببین و برای زمانت برنامه‌ریزی کن.',
    taskList: 'فهرست کارها', addTask: 'افزودن کار جدید', placeholder: 'عنوان کار جدید را بنویس...',
    add: 'افزودن', empty: 'هنوز کاری در فهرست نیست.', week: 'شنبه تا جمعه',
    days: ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'],
    samples: ['مطالعه کتاب', 'پیاده‌روی', 'تمرین زبان', 'مرور اهداف هفته', 'تمرین ورزشی'],
    times: ['۰۸:۳۰', '۱۷:۰۰', '۲۰:۰۰'], scheduled: 'برنامه‌ریزی‌شده',
  },
  en: {
    title: 'Weekly planner', subtitle: 'See your tasks across the week and plan your time.',
    taskList: 'Task list', addTask: 'Add a new task', placeholder: 'Enter a task title...',
    add: 'Add task', empty: 'Your task list is empty.', week: 'Saturday to Friday',
    days: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    samples: ['Read a book', 'Go for a walk', 'Practice a language', 'Review weekly goals', 'Exercise'],
    times: ['08:30', '17:00', '20:00'], scheduled: 'Scheduled',
  },
  ar: {
    title: 'المخطط الأسبوعي', subtitle: 'تابع مهامك خلال الأسبوع ونظّم وقتك.',
    taskList: 'قائمة المهام', addTask: 'إضافة مهمة جديدة', placeholder: 'اكتب عنوان المهمة...',
    add: 'إضافة', empty: 'قائمة المهام فارغة.', week: 'السبت إلى الجمعة',
    days: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
    samples: ['قراءة كتاب', 'المشي', 'ممارسة لغة', 'مراجعة أهداف الأسبوع', 'التمرين'],
    times: ['08:30', '17:00', '20:00'], scheduled: 'مجدول',
  },
  zh: {
    title: '每周计划', subtitle: '查看一周任务并安排你的时间。',
    taskList: '任务列表', addTask: '添加新任务', placeholder: '输入任务名称...',
    add: '添加', empty: '任务列表为空。', week: '周六至周五',
    days: ['周六', '周日', '周一', '周二', '周三', '周四', '周五'],
    samples: ['阅读一本书', '散步', '语言练习', '回顾每周目标', '锻炼'],
    times: ['08:30', '17:00', '20:00'], scheduled: '已安排',
  },
} as const;

const INITIAL_TASKS: Task[] = [
  { id: 1, title: 'مطالعه کتاب', time: '۰۸:۳۰', day: 0, tone: 'violet' },
  { id: 2, title: 'پیاده‌روی', time: '۱۷:۰۰', day: 1, tone: 'rose' },
  { id: 3, title: 'تمرین زبان', time: '۲۰:۰۰', day: 2, tone: 'blue' },
  { id: 4, title: 'مرور اهداف هفته', day: 4, tone: 'amber' },
  { id: 5, title: 'تمرین ورزشی', time: '۱۸:۰۰', day: 5, tone: 'green' },
];

const TONES: Record<string, string> = {
  violet: 'border-violet-200 bg-violet-50 text-violet-900',
  rose: 'border-rose-200 bg-rose-50 text-rose-900',
  blue: 'border-sky-200 bg-sky-50 text-sky-900',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
};

export default function RoutinePage() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale as Locale] ?? COPY.fa;
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [newTask, setNewTask] = useState('');
  const [nextId, setNextId] = useState(6);
  const [error, setError] = useState(false);
  const unscheduled = useMemo(() => tasks.filter((task) => task.day === undefined), [tasks]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) {
      setError(true);
      return;
    }
    setTasks((current) => [...current, { id: nextId, title, tone: 'violet' }]);
    setNextId((current) => current + 1);
    setNewTask('');
    setError(false);
  }

  return (
    <main dir={direction} className="tk-dashboard-page-content min-h-[70vh] w-full p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-[#83205e]">{copy.week}</p>
            <h1 className="text-2xl font-bold text-[#39296a] sm:text-3xl">{copy.title}</h1>
            <p className="mt-2 text-sm text-slate-600">{copy.subtitle}</p>
          </div>
          <span className="rounded-full border border-[#d9d1e7] bg-[#f5f1f9] px-3 py-1.5 text-xs font-medium text-[#51416f]">{copy.scheduled}</span>
        </header>

        <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="order-2 rounded-2xl border border-[#ded8e8] bg-white p-4 shadow-sm xl:order-1">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#39296a]">{copy.taskList}</h2>
              <span className="rounded-full bg-[#f1edf7] px-2.5 py-1 text-xs font-semibold text-[#5b477b]">{tasks.length}</span>
            </div>
            <form onSubmit={addTask} className="mb-4 space-y-2">
              <label htmlFor="routine-new-task" className="block text-xs font-medium text-slate-600">{copy.addTask}</label>
              <input
                id="routine-new-task"
                value={newTask}
                onChange={(event) => { setNewTask(event.target.value); setError(false); }}
                placeholder={copy.placeholder}
                aria-invalid={error}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#7655a6] focus:ring-2 focus:ring-[#7655a6]/15"
              />
              {error && <p className="text-xs text-red-600">{locale === 'en' ? 'Enter a task title.' : locale === 'ar' ? 'يرجى إدخال عنوان المهمة.' : locale === 'zh' ? '请输入任务名称。' : 'عنوان کار را وارد کن.'}</p>}
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#39296a] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4b367f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e] focus-visible:ring-offset-2">
                <span aria-hidden="true" className="text-lg leading-none">+</span>{copy.add}
              </button>
            </form>
            <div className="space-y-2">
              {unscheduled.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">{copy.empty}</p> : unscheduled.map((task) => (
                <div key={task.id} className={`rounded-xl border px-3 py-3 text-sm ${TONES[task.tone] ?? TONES.violet}`}>
                  <span className="font-medium">{task.title}</span>
                </div>
              ))}
            </div>
          </aside>

          <section className="order-1 min-w-0 rounded-2xl border border-[#ded8e8] bg-white p-3 shadow-sm sm:p-4 xl:order-2">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-base font-bold text-[#39296a]">{copy.title}</h2>
              <span className="text-xs text-slate-500">{copy.days.length} {locale === 'en' ? 'days' : locale === 'zh' ? '天' : locale === 'ar' ? 'أيام' : 'روز'}</span>
            </div>
            <div className="overflow-x-auto pb-2">
              <div className="grid min-w-[840px] grid-cols-7 overflow-hidden rounded-xl border border-slate-200">
                {copy.days.map((day, index) => (
                  <div key={day} className={`min-h-[76px] border-b border-slate-200 bg-[#f7f5fa] px-2 py-3 text-center ${index === 0 ? 'border-s-2 border-s-[#7655a6]' : ''} ${index === 6 ? 'border-e-2 border-e-[#7655a6]' : ''} ${index > 0 ? 'border-s border-slate-200' : ''}`}>
                    <span className="text-xs font-bold text-[#39296a] sm:text-sm">{day}</span>
                  </div>
                ))}
                {copy.days.map((day, index) => {
                  const dayTasks = tasks.filter((task) => task.day === index);
                  return (
                    <div key={`cell-${day}`} className={`min-h-[420px] space-y-2 border-slate-200 bg-white p-2 ${index === 0 ? 'border-s-2 border-s-[#7655a6]' : ''} ${index === 6 ? 'border-e-2 border-e-[#7655a6]' : ''} ${index > 0 ? 'border-s border-slate-200' : ''}`}>
                      {dayTasks.map((task) => (
                        <article key={task.id} className={`rounded-lg border p-2.5 text-start shadow-sm ${TONES[task.tone] ?? TONES.violet}`}>
                          {task.time && <p className="mb-1 text-[10px] font-semibold opacity-70">{task.time}</p>}
                          <p className="text-xs font-semibold leading-5">{task.title}</p>
                        </article>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-slate-500">{locale === 'en' ? 'The sample tasks are for layout preview. New tasks are added to the task list.' : locale === 'ar' ? 'المهام المعروضة أمثلة لتوضيح التصميم. تُضاف المهام الجديدة إلى القائمة.' : locale === 'zh' ? '示例任务仅用于预览布局。新任务会添加到任务列表。' : 'کارهای نمایش‌داده‌شده نمونه هستند و کارهای جدید به فهرست کارها اضافه می‌شوند.'}</p>
          </section>
        </div>
      </div>
    </main>
  );
}
