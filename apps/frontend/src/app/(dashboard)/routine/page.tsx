'use client';

import { useState, type FormEvent } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type Task = { id: number; title: string; tone: string };

const COPY = {
  fa: {
    title: 'برنامه کاری', subtitle: 'کارهایت را در طول هفته برنامه‌ریزی و پیشرفتت را ثبت کن.',
    taskList: 'فهرست کارها', addTask: 'افزودن کار جدید', placeholder: 'عنوان کار جدید را بنویس...',
    add: 'افزودن کار', empty: 'هنوز کاری در فهرست نیست.', taskColumn: 'کارها',
    days: ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'],
    samples: ['مطالعه کتاب', 'پیاده‌روی', 'تمرین زبان', 'مرور اهداف هفته', 'تمرین ورزشی'],
    invalid: 'عنوان کار را وارد کن.', done: 'انجام‌شده', notDone: 'انجام‌نشده',
    hint: 'برای ثبت انجام کار، خانه مربوط به آن روز را انتخاب کن.',
  },
  en: {
    title: 'Work planner', subtitle: 'Plan your tasks throughout the week and track your progress.',
    taskList: 'Task list', addTask: 'Add a new task', placeholder: 'Enter a task title...',
    add: 'Add task', empty: 'Your task list is empty.', taskColumn: 'Tasks',
    days: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    samples: ['Read a book', 'Go for a walk', 'Practice a language', 'Review weekly goals', 'Exercise'],
    invalid: 'Enter a task title.', done: 'Completed', notDone: 'Not completed',
    hint: 'Select a cell to mark that task as completed for the day.',
  },
  ar: {
    title: 'مخطط العمل', subtitle: 'خطط لمهامك خلال الأسبوع وتابع تقدمك.',
    taskList: 'قائمة المهام', addTask: 'إضافة مهمة جديدة', placeholder: 'اكتب عنوان المهمة...',
    add: 'إضافة مهمة', empty: 'قائمة المهام فارغة.', taskColumn: 'المهام',
    days: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
    samples: ['قراءة كتاب', 'المشي', 'ممارسة لغة', 'مراجعة أهداف الأسبوع', 'التمرين'],
    invalid: 'يرجى إدخال عنوان المهمة.', done: 'مكتملة', notDone: 'غير مكتملة',
    hint: 'اختر الخلية لتحديد إنجاز المهمة في ذلك اليوم.',
  },
  zh: {
    title: '工作计划', subtitle: '安排一周任务并记录完成情况。',
    taskList: '任务列表', addTask: '添加新任务', placeholder: '输入任务名称...',
    add: '添加任务', empty: '任务列表为空。', taskColumn: '任务',
    days: ['周六', '周日', '周一', '周二', '周三', '周四', '周五'],
    samples: ['阅读一本书', '散步', '语言练习', '回顾每周目标', '锻炼'],
    invalid: '请输入任务名称。', done: '已完成', notDone: '未完成',
    hint: '选择单元格以标记该任务当天是否完成。',
  },
} as const;

const TONES = [
  'border-violet-200 bg-violet-50 text-violet-900',
  'border-rose-200 bg-rose-50 text-rose-900',
  'border-sky-200 bg-sky-50 text-sky-900',
  'border-amber-200 bg-amber-50 text-amber-900',
  'border-emerald-200 bg-emerald-50 text-emerald-900',
];

const INITIAL_COMPLETIONS: Record<string, boolean> = {
  '1-0': true, '1-2': true, '1-4': true,
  '2-1': true, '2-3': true,
  '3-0': true, '3-1': true, '3-2': true,
  '4-5': true,
  '5-2': true, '5-4': true,
};

export default function RoutinePage() {
  const { locale, direction } = useLocale();
  const copy = COPY[locale as Locale] ?? COPY.fa;
  const [tasks, setTasks] = useState<Task[]>(() =>
    copy.samples.map((title, index) => ({ id: index + 1, title, tone: TONES[index % TONES.length] })),
  );
  const [completions, setCompletions] = useState<Record<string, boolean>>(INITIAL_COMPLETIONS);
  const [newTask, setNewTask] = useState('');
  const [nextId, setNextId] = useState(6);
  const [error, setError] = useState(false);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) {
      setError(true);
      return;
    }
    setTasks((current) => [...current, { id: nextId, title, tone: TONES[(nextId - 1) % TONES.length] }]);
    setNextId((current) => current + 1);
    setNewTask('');
    setError(false);
  }

  function toggleCompletion(taskId: number, dayIndex: number) {
    const key = `${taskId}-${dayIndex}`;
    setCompletions((current) => ({ ...current, [key]: !current[key] }));
  }

  return (
    <main dir={direction} className="tk-dashboard-page-content min-h-[70vh] w-full p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <header>
          <p className="mb-2 text-xs font-semibold tracking-wide text-[#83205e]">{copy.taskList}</p>
          <h1 className="text-2xl font-bold text-[#39296a] sm:text-3xl">{copy.title}</h1>
          <p className="mt-2 text-sm text-slate-600">{copy.subtitle}</p>
        </header>

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-[#ded8e8] bg-white p-4 shadow-sm">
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
                aria-describedby={error ? 'routine-task-error' : undefined}
                className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-[#7655a6]/15 ${error ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-[#7655a6]'}`}
              />
              {error && <p id="routine-task-error" role="alert" className="text-xs text-red-600">{copy.invalid}</p>}
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#39296a] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4b367f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e] focus-visible:ring-offset-2">
                <span aria-hidden="true" className="text-lg leading-none">+</span>{copy.add}
              </button>
            </form>

            <div className="space-y-2">
              {tasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">{copy.empty}</p>
              ) : tasks.map((task, index) => (
                <div key={task.id} className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-3 text-sm ${task.tone}`}>
                  <span className="text-xs font-semibold opacity-60">{index + 1}.</span>
                  <span className="font-medium">{task.title}</span>
                </div>
              ))}
            </div>
          </aside>

          <section className="min-w-0 rounded-2xl border border-[#ded8e8] bg-white p-3 shadow-sm sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <h2 className="text-base font-bold text-[#39296a]">{copy.title}</h2>
              <span className="text-xs text-slate-500">{copy.days.length} {locale === 'en' ? 'days' : locale === 'zh' ? 'days' : locale === 'ar' ? 'أيام' : 'روز'}</span>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[780px] overflow-hidden rounded-xl border border-slate-200">
                <div className="grid" style={{ gridTemplateColumns: 'minmax(150px, 1.7fr) repeat(7, minmax(64px, 1fr))' }}>
                  <div className="flex min-h-[64px] items-center justify-center border-b border-slate-200 bg-[#f1edf7] px-2 text-xs font-bold text-[#39296a]">
                    {copy.taskColumn}
                  </div>
                  {copy.days.map((day, index) => (
                    <div key={day} className={`flex min-h-[64px] items-center justify-center border-b border-slate-200 bg-[#f7f5fa] px-1 text-center text-xs font-bold text-[#39296a] ${index === 0 ? 'border-s-2 border-s-[#7655a6]' : ''} ${index === 6 ? 'border-e-2 border-e-[#7655a6]' : ''} ${index > 0 ? 'border-s border-slate-200' : ''}`}>
                      {day}
                    </div>
                  ))}
                  {tasks.map((task, taskIndex) => (
                    <div key={task.id} className="contents">
                      <div className={`flex min-h-[68px] items-center gap-2 border-b border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 ${task.tone}`}>
                        <span className="opacity-60">{taskIndex + 1}.</span>
                        <span>{task.title}</span>
                      </div>
                      {copy.days.map((day, dayIndex) => {
                        const completed = Boolean(completions[`${task.id}-${dayIndex}`]);
                        return (
                          <button
                            key={`${task.id}-${dayIndex}`}
                            type="button"
                            aria-label={`${task.title} — ${day}: ${completed ? copy.done : copy.notDone}`}
                            aria-pressed={completed}
                            title={`${task.title} — ${day}: ${completed ? copy.done : copy.notDone}`}
                            onClick={() => toggleCompletion(task.id, dayIndex)}
                            className={`flex min-h-[68px] items-center justify-center border-b border-slate-200 transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7655a6] ${indexBorder(dayIndex)} ${completed ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-white text-slate-300 hover:bg-[#f7f5fa]'}`}
                          >
                            {completed ? <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white" aria-hidden="true">✓</span> : <span className="text-lg" aria-hidden="true">·</span>}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-slate-500">{copy.hint}</p>
          </section>
        </div>
      </div>
    </main>
  );
}

function indexBorder(index: number) {
  if (index === 0) return 'border-s-2 border-s-[#7655a6]';
  if (index === 6) return 'border-e-2 border-e-[#7655a6]';
  return 'border-s border-slate-200';
}
