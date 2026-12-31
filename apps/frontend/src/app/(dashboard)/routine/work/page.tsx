'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type Task = { id: number; title: string };

const COPY: Record<Locale, {
  title: string; subtitle: string; taskColumn: string; addTask: string; addPlaceholder: string;
  add: string; cancel: string; completed: string; pending: string; today: string;
  empty: string; demo: string; days: string; close: string;
  samples: string[];
}> = {
  fa: {
    title: 'برنامه کاری', subtitle: 'پیگیری روزانه کارها در ۳۰ روز گذشته',
    taskColumn: 'فهرست کارها', addTask: 'افزودن کار جدید', addPlaceholder: 'عنوان کار را وارد کنید...',
    add: 'افزودن', cancel: 'انصراف', completed: 'انجام‌شده', pending: 'انجام‌نشده',
    today: 'امروز', empty: 'هنوز کاری اضافه نشده است.', demo: 'اطلاعات این صفحه آزمایشی است و در سرور ذخیره نمی‌شود.',
    days: 'روز', close: 'بستن',
    samples: ['مطالعه و یادگیری', 'ورزش روزانه', 'تمرین زبان انگلیسی', 'برنامه‌ریزی روز بعد', 'مطالعه کتاب', 'رسیدگی به امور شخصی', 'مرور اهداف هفتگی', 'تمرین مهارت تخصصی', 'پیاده‌روی', 'مرور و ثبت پیشرفت روزانه'],
  },
  en: {
    title: 'Work plan', subtitle: 'Track your tasks across the past 30 days',
    taskColumn: 'Task list', addTask: 'Add a task', addPlaceholder: 'Enter a task title...',
    add: 'Add', cancel: 'Cancel', completed: 'Completed', pending: 'Not completed',
    today: 'Today', empty: 'No tasks have been added yet.', demo: 'This page uses demo data; changes are not saved to the server.',
    days: 'Days', close: 'Close',
    samples: ['Study and learning', 'Daily exercise', 'English practice', 'Plan the next day', 'Read a book', 'Personal errands', 'Review weekly goals', 'Practice a professional skill', 'Take a walk', 'Review daily progress'],
  },
  ar: {
    title: 'خطة العمل', subtitle: 'متابعة المهام خلال آخر 30 يومًا',
    taskColumn: 'قائمة المهام', addTask: 'إضافة مهمة', addPlaceholder: 'أدخل عنوان المهمة...',
    add: 'إضافة', cancel: 'إلغاء', completed: 'مكتملة', pending: 'غير مكتملة',
    today: 'اليوم', empty: 'لم تتم إضافة مهام بعد.', demo: 'هذه الصفحة تجريبية ولا تُحفظ التغييرات على الخادم.',
    days: 'الأيام', close: 'إغلاق',
    samples: ['الدراسة والتعلم', 'التمارين اليومية', 'ممارسة الإنجليزية', 'التخطيط لليوم التالي', 'قراءة كتاب', 'المهام الشخصية', 'مراجعة الأهداف الأسبوعية', 'تطوير مهارة مهنية', 'المشي', 'مراجعة التقدم اليومي'],
  },
  zh: {
    title: '工作计划', subtitle: '跟踪过去 30 天的任务完成情况',
    taskColumn: '任务列表', addTask: '添加任务', addPlaceholder: '输入任务名称…',
    add: '添加', cancel: '取消', completed: '已完成', pending: '未完成',
    today: '今天', empty: '尚未添加任务。', demo: '此页面使用演示数据，修改不会保存到服务器。',
    days: '天', close: '关闭',
    samples: ['学习与进修', '每日锻炼', '英语练习', '规划第二天', '阅读书籍', '个人事务', '回顾每周目标', '专业技能练习', '散步', '回顾并记录每日进展'],
  },
};

const pad = (value: number) => String(value).padStart(2, '0');

export default function RoutineWorkPage() {
  const { locale: rawLocale, direction } = useLocale();
  const locale: Locale = rawLocale === 'en' || rawLocale === 'ar' || rawLocale === 'zh' ? rawLocale : 'fa';
  const copy = COPY[locale];
  const [tasks, setTasks] = useState<Task[]>(() => copy.samples.map((title, index) => ({ id: index + 1, title })));
  const [completed, setCompleted] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (let task = 1; task <= 10; task += 1) {
      for (let day = 0; day < 30; day += 1) {
        if ((task * 7 + day * 3) % 11 < 3 && (task + day) % 4 !== 0) initial[`${task}:${day}`] = true;
      }
    }
    return initial;
  });
  const [isAdding, setIsAdding] = useState(false);
  const [newTask, setNewTask] = useState('');
  const today = useMemo(() => new Date(), []);
  const days = useMemo(() => Array.from({ length: 30 }, (_, index) => {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    date.setDate(today.getDate() - (29 - index));
    return date;
  }), [today]);

  const dateLocale = locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar' : locale === 'zh' ? 'zh-CN' : 'en-GB';
  const dateFormatter = new Intl.DateTimeFormat(dateLocale, { day: 'numeric', month: 'short' });
  const weekdayFormatter = new Intl.DateTimeFormat(dateLocale, { weekday: 'short' });
  const numberFormatter = new Intl.NumberFormat(dateLocale);

  function toggle(taskId: number, dayIndex: number) {
    const key = `${taskId}:${dayIndex}`;
    setCompleted((current) => ({ ...current, [key]: !current[key] }));
  }

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    const id = Math.max(0, ...tasks.map((task) => task.id)) + 1;
    setTasks((current) => [...current, { id, title }]);
    setNewTask('');
    setIsAdding(false);
  }

  return (
    <section dir={direction} className="mx-auto w-full max-w-[1760px] space-y-5">
      <header className="rounded-2xl border border-[#d9d3e5] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#f1edf7] px-3 py-1 text-[11px] font-semibold text-[#5b477d]">
              <span className="h-2 w-2 rounded-full bg-[#83205e]" />
              {copy.days} · 30
            </div>
            <h1 className="text-xl font-bold text-[#39296a] sm:text-2xl">{copy.title}</h1>
            <p className="mt-1 text-sm text-[#6d6878]">{copy.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5d6573]">
            <span className="inline-flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-[#b9c0ca] bg-white" />{copy.pending}</span>
            <span className="inline-flex items-center gap-1.5"><span className="flex h-4 w-4 items-center justify-center rounded border border-[#269b64] bg-[#d9f5e6] text-[#147746]">✓</span>{copy.completed}</span>
          </div>
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl border border-[#d7dbe3] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-max min-w-full border-separate border-spacing-0 text-center text-xs" dir={direction}>
            <thead>
              <tr className="bg-[#f3f1f7]">
                <th scope="col" className="sticky right-0 z-20 min-w-[220px] border-b border-[#d8d2e2] bg-[#f3f1f7] px-4 py-3 text-start font-bold text-[#39296a]">
                  {copy.taskColumn}
                </th>
                {days.map((date, index) => {
                  const weekday = date.getDay();
                  const isSaturday = weekday === 6;
                  const isFriday = weekday === 5;
                  const isToday = index === 29;
                  return (
                    <th key={date.toISOString()} scope="col" aria-label={date.toLocaleDateString(dateLocale)} className={`min-w-[48px] border-b border-[#d8d2e2] px-1.5 py-2 ${isSaturday ? 'border-s-[3px] border-s-[#7c6b98]' : ''} ${isFriday ? 'border-e-[3px] border-e-[#7c6b98]' : ''} ${isToday ? 'bg-[#eae4f3]' : ''}`}>
                      <span className="block whitespace-nowrap text-[10px] font-semibold text-[#777084]">{weekdayFormatter.format(date)}</span>
                      <span className={`mt-1 block text-xs font-bold tabular-nums ${isToday ? 'text-[#83205e]' : 'text-[#303846]'}`}>{numberFormatter.format(Number(new Intl.DateTimeFormat(dateLocale, { day: 'numeric' }).format(date)))}</span>
                      <span className="mt-0.5 block whitespace-nowrap text-[9px] text-[#898392]">{dateFormatter.format(date)}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {tasks.map((task, taskIndex) => (
                <tr key={task.id} className={taskIndex % 2 === 0 ? 'bg-white' : 'bg-[#faf9fc]'}>
                  <th scope="row" className={`sticky right-0 z-10 min-w-[220px] border-b border-e border-[#e4e1e9] px-4 py-2.5 text-start font-medium text-[#343044] ${taskIndex % 2 === 0 ? 'bg-white' : 'bg-[#faf9fc]'}`}>
                    <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#f0edf6] text-[10px] font-bold text-[#6a568a]">{numberFormatter.format(taskIndex + 1)}</span>
                    {task.title}
                  </th>
                  {days.map((date, dayIndex) => {
                    const key = `${task.id}:${dayIndex}`;
                    const isDone = Boolean(completed[key]);
                    const weekday = date.getDay();
                    return (
                      <td key={date.toISOString()} className={`border-b border-[#eceaf0] p-0.5 ${weekday === 6 ? 'border-s-[3px] border-s-[#7c6b98]' : ''} ${weekday === 5 ? 'border-e-[3px] border-e-[#7c6b98]' : ''}`}>
                        <button type="button" onClick={() => toggle(task.id, dayIndex)} aria-label={`${task.title}, ${date.toLocaleDateString(dateLocale)}: ${isDone ? copy.completed : copy.pending}`} aria-pressed={isDone} title={`${task.title} · ${dateFormatter.format(date)}`} className={`mx-auto flex h-8 w-8 items-center justify-center rounded-md border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39296a] ${isDone ? 'border-[#269b64] bg-[#d9f5e6] text-[#147746] hover:bg-[#c6efd9]' : 'border-[#e0e3e9] bg-white text-transparent hover:border-[#a99abf] hover:bg-[#f5f2f9]'}`}>
                          {isDone && <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 10 4 4 8-8" /></svg>}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-[#f8f6fa]">
                <td className="sticky right-0 z-10 min-w-[220px] border-t border-[#ddd7e7] bg-[#f8f6fa] p-3 text-start">
                  {isAdding ? (
                    <form onSubmit={submitTask} className="flex min-w-[190px] flex-col gap-2">
                      <input autoFocus value={newTask} onChange={(event) => setNewTask(event.target.value)} placeholder={copy.addPlaceholder} maxLength={100} className="w-full rounded-lg border border-[#cfc8db] bg-white px-3 py-2 text-xs text-[#303846] outline-none focus:border-[#39296a] focus:ring-2 focus:ring-[#39296a]/15" />
                      <div className="flex items-center gap-2">
                        <button type="submit" disabled={!newTask.trim()} className="rounded-lg bg-[#39296a] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{copy.add}</button>
                        <button type="button" onClick={() => { setIsAdding(false); setNewTask(''); }} className="rounded-lg border border-[#d5d1dd] px-3 py-1.5 text-xs text-[#5e5969]">{copy.cancel}</button>
                      </div>
                    </form>
                  ) : (
                    <button type="button" onClick={() => setIsAdding(true)} className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#9a8bb1] bg-white px-3 py-2 text-xs font-semibold text-[#594477] transition hover:border-[#39296a] hover:bg-[#f1edf7]">
                      <span className="text-base leading-none">+</span>{copy.addTask}
                    </button>
                  )}
                </td>
                <td colSpan={30} className="border-t border-[#ddd7e7]" />
              </tr>
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#e6e2ec] bg-[#faf9fc] px-4 py-3 text-[11px] leading-6 text-[#777084]">{copy.demo}</div>
      </div>
    </section>
  );
}
