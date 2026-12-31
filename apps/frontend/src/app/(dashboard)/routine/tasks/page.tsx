'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type Task = { id: number; title: string; groupId: number; completed: boolean; priority: 'veryHigh' | 'high' | 'normal' | 'low' | 'none'; due: string; dueTime: string; subtasks: string[] };
type TaskGroup = { id: number; title: string };

const COPY: Record<Locale, {
  title: string; status: string; todo: string; add: string; addGroup: string; name: string;
  assignee: string; due: string; priority: string; veryHigh: string; high: string; normal: string; low: string; none: string;
  empty: string; placeholder: string; groupPlaceholder: string; cancel: string; save: string;
  groups: string[]; tasks: string[]; filterAll: string; filterOpen: string; filterDone: string;
  search: string; completed: string; pending: string; subtasks: string; date: string; time: string;
}> = {
  fa: {
    title: 'فهرست کارها', status: 'وضعیت', todo: 'در انتظار انجام', add: 'افزودن کار جدید',
    addGroup: 'افزودن گروه', name: 'نام کار', assignee: 'مسئول', due: 'موعد انجام',
    priority: 'اولویت', veryHigh: 'خیلی زیاد', high: 'زیاد', normal: 'عادی', low: 'کم', none: 'مهم نیست', empty: 'کاری در این گروه وجود ندارد.',
    placeholder: 'عنوان کار را وارد کنید...', groupPlaceholder: 'نام گروه جدید...', cancel: 'انصراف',
    save: 'ثبت', groups: ['سازمان‌ها', 'کاربر', 'تماس با ما', 'شبکه اجتماعی', 'صفحه تعرفه'],
    tasks: ['باید اختیار ثبت کاربر را داشته باشد', 'برترین سازمان‌ها باید لیست شود', 'هر سازمان باید صفحه شخصی داشته باشد', 'صفحه درآمد', 'تکمیل اطلاعات حساب', 'بازبینی دسترسی‌ها', 'طراحی صفحه ارتباط با ما', 'فرم تماس و پیگیری', 'انتشار محتوای شبکه اجتماعی', 'بازبینی تعرفه‌ها'],
    filterAll: 'همه', filterOpen: 'باز', filterDone: 'انجام‌شده', search: 'جست‌وجوی کارها',
    completed: 'انجام‌شده', pending: 'انجام‌نشده', subtasks: 'زیرمجموعه‌ها', date: 'انتخاب تاریخ', time: 'انتخاب ساعت و دقیقه',
  },
  en: {
    title: 'Task list', status: 'Status', todo: 'To do', add: 'Add a new task', addGroup: 'Add group',
    name: 'Name', assignee: 'Assignee', due: 'Due date', priority: 'Priority', veryHigh: 'Very high', high: 'High',
    normal: 'Normal', low: 'Low', none: 'Not important', empty: 'There are no tasks in this group.', placeholder: 'Enter a task title...',
    groupPlaceholder: 'New group name...', cancel: 'Cancel', save: 'Save',
    groups: ['Organizations', 'Users', 'Contact us', 'Social network', 'Pricing page'],
    tasks: ['Allow users to register tasks', 'List the top organizations', 'Give each organization a profile page', 'Revenue page', 'Complete account details', 'Review access permissions', 'Design the contact page', 'Contact and follow-up form', 'Publish social content', 'Review pricing'],
    filterAll: 'All', filterOpen: 'Open', filterDone: 'Done', search: 'Search tasks', completed: 'Completed', pending: 'Not completed', subtasks: 'Subtasks', date: 'Choose date', time: 'Choose time',
  },
  ar: {
    title: 'قائمة المهام', status: 'الحالة', todo: 'قيد التنفيذ', add: 'إضافة مهمة جديدة', addGroup: 'إضافة مجموعة',
    name: 'اسم المهمة', assignee: 'المسؤول', due: 'تاريخ الاستحقاق', priority: 'الأولوية', veryHigh: 'مرتفع جدًا', high: 'مرتفع',
    normal: 'عادي', low: 'منخفض', none: 'غير مهم', empty: 'لا توجد مهام في هذه المجموعة.', placeholder: 'أدخل عنوان المهمة...',
    groupPlaceholder: 'اسم المجموعة الجديدة...', cancel: 'إلغاء', save: 'حفظ',
    groups: ['المؤسسات', 'المستخدم', 'اتصل بنا', 'الشبكة الاجتماعية', 'صفحة الأسعار'],
    tasks: ['يجب السماح بتسجيل المستخدم', 'عرض أفضل المؤسسات', 'صفحة خاصة لكل مؤسسة', 'صفحة الإيرادات', 'استكمال بيانات الحساب', 'مراجعة الصلاحيات', 'تصميم صفحة التواصل', 'نموذج الاتصال والمتابعة', 'نشر محتوى اجتماعي', 'مراجعة الأسعار'],
    filterAll: 'الكل', filterOpen: 'مفتوحة', filterDone: 'مكتملة', search: 'البحث عن المهام', completed: 'مكتملة', pending: 'غير مكتملة', subtasks: 'المهام الفرعية', date: 'اختر التاريخ', time: 'اختر الساعة والدقيقة',
  },
  zh: {
    title: '任务列表', status: '状态', todo: '待办', add: '添加新任务', addGroup: '添加分组',
    name: '任务名称', assignee: '负责人', due: '截止日期', priority: '优先级', veryHigh: '非常高', high: '高',
    normal: '普通', low: '低', none: '不重要', empty: '此分组暂无任务。', placeholder: '输入任务名称...',
    groupPlaceholder: '新分组名称...', cancel: '取消', save: '保存',
    groups: ['组织', '用户', '联系我们', '社交网络', '价格页面'],
    tasks: ['允许用户注册任务', '列出优秀组织', '为每个组织建立个人页面', '收入页面', '完善账户信息', '检查访问权限', '设计联系页面', '联系与跟进表单', '发布社交内容', '检查价格'],
    filterAll: '全部', filterOpen: '未完成', filterDone: '已完成', search: '搜索任务', completed: '已完成', pending: '未完成', subtasks: '子任务', date: '选择日期', time: '选择小时和分钟',
  },
};


type CalendarParts = { year: number; month: number; day: number };
function calendarParts(date: Date, locale: Locale): CalendarParts {
  const calendar = locale === 'fa' ? 'persian' : locale === 'ar' ? 'islamic' : 'gregory';
  const formatter = new Intl.DateTimeFormat(`en-US-u-ca-${calendar}-nu-latn`, { year: 'numeric', month: 'numeric', day: 'numeric' });
  const parts = formatter.formatToParts(date);
  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value),
  };
}
function sameCalendarMonth(a: Date, b: Date, locale: Locale) {
  const left = calendarParts(a, locale);
  const right = calendarParts(b, locale);
  return left.year === right.year && left.month === right.month;
}
function moveCalendarMonth(anchor: Date, offset: -1 | 1, locale: Locale) {
  const current = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  for (let step = 1; step <= 40; step += 1) {
    const candidate = new Date(current);
    candidate.setDate(candidate.getDate() + step * offset);
    if (!sameCalendarMonth(candidate, current, locale)) return candidate;
  }
  return current;
}
function calendarMonthDays(anchor: Date, locale: Locale) {
  const target = calendarParts(anchor, locale);
  const dates: Array<{ date: Date; day: number }> = [];
  for (let offset = -20; offset <= 45; offset += 1) {
    const date = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + offset);
    const parts = calendarParts(date, locale);
    if (parts.year === target.year && parts.month === target.month) dates.push({ date, day: parts.day });
  }
  return dates;
}
function localDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function parseLocalDate(value: string) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}
function formatLocalizedDigits(value: string | number, locale: Locale) {
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  return String(value).replace(/\\d/g, (digit) => digits.format(Number(digit)));
}

function formatDueDate(value: string, locale: Locale) {
  const date = parseLocalDate(value);
  if (!date) return value;
  const displayLocale = locale === 'fa'
    ? 'fa-IR-u-ca-persian'
    : locale === 'ar'
      ? 'ar-u-ca-islamic'
      : locale === 'zh'
        ? 'zh-CN-u-ca-gregory'
        : 'en-US-u-ca-gregory';
  return new Intl.DateTimeFormat(displayLocale, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

const PRIORITY_STYLE: Record<Task['priority'], string> = {
  veryHigh: 'text-rose-600',
  high: 'text-orange-500',
  normal: 'text-sky-600',
  low: 'text-emerald-600',
  none: 'text-slate-300',
};

const PRIORITY_OPTIONS: Task['priority'][] = ['veryHigh', 'high', 'normal', 'low', 'none'];

export default function RoutineTasksPage() {
  const { locale: rawLocale, direction } = useLocale();
  const locale: Locale = rawLocale === 'en' || rawLocale === 'ar' || rawLocale === 'zh' ? rawLocale : 'fa';
  const copy = COPY[locale];
  const [groups, setGroups] = useState<TaskGroup[]>(() => copy.groups.map((title, index) => ({ id: index + 1, title })));
  const [tasks, setTasks] = useState<Task[]>(() => copy.tasks.map((title, index) => ({
    id: index + 1, title, groupId: index < 4 ? 1 : index < 6 ? 2 : index < 8 ? 3 : index < 9 ? 4 : 5,
    completed: false, priority: index === 1 || index === 2 ? 'high' : 'normal', due: '', dueTime: '', subtasks: [],
  })));
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 1: true, 2: false, 3: false, 4: false, 5: false });
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [addingTo, setAddingTo] = useState<number | null>(null);
  const [taskName, setTaskName] = useState('');
  const [priorityMenuFor, setPriorityMenuFor] = useState<number | null>(null);
  const [dueEditorFor, setDueEditorFor] = useState<number | null>(null);
  const [calendarAnchor, setCalendarAnchor] = useState<Date>(() => new Date());

  const visibleTasks = useMemo(() => tasks.filter((task) =>
    (filter === 'all' || (filter === 'done' ? task.completed : !task.completed)) &&
    task.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  ), [tasks, filter, search]);

  function toggleTask(id: number) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
  }

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = taskName.trim();
    if (!title || addingTo === null) return;
    setTasks((current) => [...current, { id: Math.max(0, ...current.map((task) => task.id)) + 1, title, groupId: addingTo, completed: false, priority: 'normal', due: '', dueTime: '', subtasks: [] }]);
    setTaskName('');
    setAddingTo(null);
    setExpanded((current) => ({ ...current, [addingTo]: true }));
  }

  function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = groupName.trim();
    if (!title) return;
    const id = Math.max(0, ...groups.map((group) => group.id)) + 1;
    setGroups((current) => [...current, { id, title }]);
    setExpanded((current) => ({ ...current, [id]: true }));
    setGroupName('');
    setAddingGroup(false);
  }

  return (
    <main dir={direction} className="mx-auto w-full max-w-[1760px] space-y-4">
      <section className="overflow-hidden rounded-xl border border-[#dedbe5] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e6ec] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ded7ed] bg-[#f4f0fa] px-3 py-1.5 text-xs font-semibold text-[#5b477b]">
              <span className="h-2 w-2 rounded-full bg-[#7655a6]" />{copy.status}
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-0.5" role="group" aria-label={copy.status}>
              {(['all', 'open', 'done'] as const).map((value) => (
                <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value}
                  className={['rounded-md px-2.5 py-1.5 text-[11px] font-medium transition', filter === value ? 'bg-[#39296a] text-white' : 'text-slate-600 hover:bg-slate-100'].join(' ')}>
                  {value === 'all' ? copy.filterAll : value === 'open' ? copy.filterOpen : copy.filterDone}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">{copy.search}</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.search}
                className="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none transition placeholder:text-slate-400 focus:border-[#7655a6] sm:w-52" />
            </label>
            <button type="button" onClick={() => setAddingGroup(true)} className="rounded-lg border border-[#d9d3e3] px-3 py-2 text-xs font-semibold text-[#594477] hover:bg-[#f7f5fa]">{copy.addGroup}</button>
            <button type="button" onClick={() => { setAddingTo(groups[0]?.id ?? null); setExpanded((current) => ({ ...current, [groups[0]?.id ?? 0]: true })); }} className="rounded-lg bg-[#24232a] px-3 py-2 text-xs font-semibold text-white hover:bg-[#39296a]">+ {copy.add}</button>
          </div>
        </div>

        {addingGroup && (
          <form onSubmit={submitGroup} className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-[#faf9fc] px-4 py-3">
            <input autoFocus value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder={copy.groupPlaceholder}
              className="min-w-48 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#7655a6]" />
            <button type="submit" disabled={!groupName.trim()} className="rounded-lg bg-[#39296a] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{copy.save}</button>
            <button type="button" onClick={() => { setAddingGroup(false); setGroupName(''); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">{copy.cancel}</button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="h-11 border-b border-[#e8e6ec] bg-[#fbfafc] text-slate-500">
                <th scope="col" className="w-[58%] px-4 text-start font-medium">{copy.name}</th>
                <th scope="col" className="w-[14%] px-3 text-start font-medium">{copy.assignee}</th>
                <th scope="col" className="w-[14%] px-3 text-start font-medium">{copy.due}</th>
                <th scope="col" className="w-[14%] px-3 text-start font-medium">{copy.priority}</th>
              </tr>
            </thead>
            {groups.map((group) => {
                const groupTasks = visibleTasks.filter((task) => task.groupId === group.id);
                const groupItems = tasks.filter((task) => task.groupId === group.id);
                const total = groupItems.length;
                const isGroupCompleted = total > 0 && groupItems.every((task) => task.completed);
                const isExpanded = Boolean(expanded[group.id]);
                return (
                  <tbody key={group.id}>
                    <tr className="h-10 border-b border-[#e9e7ec] bg-white hover:bg-[#fcfbfd]">
                      <td className="px-3 text-start" colSpan={4}>
                        <div className="flex items-center gap-2">
                          <button type="button" aria-label={isExpanded ? 'Collapse group' : 'Expand group'} aria-expanded={isExpanded}
                            onClick={() => setExpanded((current) => ({ ...current, [group.id]: !current[group.id] }))}
                            className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-100">
                            <svg viewBox="0 0 12 12" className={['h-3 w-3 transition-transform', isExpanded ? 'rotate-90' : ''].join(' ')} fill="currentColor" aria-hidden="true"><path d="M3 1.5 9 6l-6 4.5z" /></svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => setTasks((current) => current.map((task) => task.groupId === group.id ? { ...task, completed: !isGroupCompleted } : task))}
                            disabled={total === 0}
                            aria-pressed={isGroupCompleted}
                            aria-label={isGroupCompleted ? copy.completed : copy.pending}
                            className={['inline-flex h-5 w-5 items-center justify-center rounded-full border align-middle transition disabled:cursor-not-allowed disabled:opacity-40', isGroupCompleted ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 text-transparent hover:border-[#7655a6]'].join(' ')}
                          >
                            {isGroupCompleted ? '✓' : ''}
                          </button>
                          <span className={isGroupCompleted ? 'font-semibold text-slate-400 line-through' : 'font-semibold text-[#35313d]'}>{group.title}</span>
                          {total > 0 && (
                            <span
                              className="ms-0 inline-flex items-center gap-0.5 text-[13px] font-semibold leading-none text-[#a1a1aa]"
                              title={`${total} ${copy.subtasks}`}
                              aria-label={`${copy.subtasks}: ${total}`}
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="6" cy="4.5" r="2.5" />
                                <circle cx="18" cy="19.5" r="2.5" />
                                <path d="M6 7c0 6 2.5 9 8 10.5H15.5" />
                              </svg>
                              <span className="tabular-nums">{formatLocalizedDigits(total, locale)}</span>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && groupTasks.map((task) => (
                      <tr key={task.id} className="h-10 border-b border-[#efedf1] bg-white hover:bg-[#faf9fc]">
                        <td className="px-4 text-start">
                          <button type="button" onClick={() => toggleTask(task.id)} aria-pressed={task.completed}
                            aria-label={task.completed ? copy.completed : copy.pending}
                            className={['me-3 inline-flex h-4 w-4 items-center justify-center rounded-full border align-middle transition', task.completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 text-transparent hover:border-[#7655a6]'].join(' ')}>
                            {task.completed ? '✓' : ''}
                          </button>
                          <span className={task.completed ? 'text-[13px] text-slate-400 line-through' : 'text-[13px] font-medium text-[#35313d]'}>{task.title}</span>

                        </td>
                        <td className="px-3 text-start text-slate-300"><span aria-hidden="true">♙</span></td>
                        <td className="px-3 text-start">
                          <div className="relative inline-flex items-center gap-1.5">
                            <button type="button" onClick={() => { setCalendarAnchor(parseLocalDate(task.due) ?? new Date()); setDueEditorFor((current) => current === task.id ? null : task.id); }}
                              aria-label={copy.due} aria-expanded={dueEditorFor === task.id}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${task.due ? 'text-[#7655a6]' : 'text-slate-400'}`}>
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3.5" y="5" width="17" height="16" rx="2" />
                                <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
                              </svg>
                            </button>
                            {task.due && <span className="whitespace-nowrap text-[11px] text-slate-500">{formatDueDate(task.due, locale)}{task.dueTime ? ` · ${formatLocalizedDigits(task.dueTime, locale)}` : ''}</span>}
                            {dueEditorFor === task.id && (
                              <div className="absolute end-0 top-full z-40 mt-1 grid min-w-56 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
                                <div className="grid gap-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, -1, locale))} aria-label="Previous month" className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">‹</button>
                                    <span className="text-xs font-semibold text-slate-700">
                                      {new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar-u-ca-islamic' : locale === 'zh' ? 'zh-CN-u-ca-gregory' : 'en-US-u-ca-gregory', { year: 'numeric', month: 'long' }).format(calendarAnchor)}
                                    </span>
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, 1, locale))} aria-label="Next month" className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">›</button>
                                  </div>
                                  <div className="grid grid-cols-7 gap-x-1 gap-y-0">
                                    {Array.from({ length: 7 }, (_, index) => {
                                      const weekStart = locale === 'en' ? 0 : locale === 'zh' ? 1 : 6;
                                      const date = new Date(2024, 0, 7 + ((weekStart + index) % 7));
                                      return <span key={index} className="py-0.5 text-center text-[10px] font-medium text-slate-400">{new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(date).slice(0, 1)}</span>;
                                    })}
                                    {(() => {
                                      const days = calendarMonthDays(calendarAnchor, locale);
                                      const firstWeekday = (days[0]?.date.getDay() ?? 0);
                                      const weekStart = locale === 'en' ? 0 : locale === 'zh' ? 1 : 6;
                                      const leading = (firstWeekday - weekStart + 7) % 7;
                                      return <>{Array.from({ length: leading }, (_, index) => <span key={`blank-${index}`} />)}
                                        {days.map(({ date, day }) => {
                                          const value = localDateValue(date);
                                          const selected = task.due === value;
                                          return <button key={value} type="button" onClick={() => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, due: value } : item))}
                                            className={`h-7 rounded-md text-[11px] transition hover:bg-[#f1edf7] ${selected ? 'bg-[#39296a] font-semibold text-white hover:bg-[#39296a]' : 'text-slate-700'}`}>{new Intl.NumberFormat(locale, { useGrouping: false }).format(day)}</button>;
                                        })}
                                      </>;
                                    })()}
                                  </div>
                                  <button type="button" onClick={() => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, due: '', dueTime: '' } : item))} className="justify-self-start text-[10px] text-slate-500 underline">{locale === 'fa' ? 'پاک کردن تاریخ' : locale === 'ar' ? 'مسح التاريخ' : locale === 'zh' ? '清除日期' : 'Clear date'}</button>
                                </div>
                                {task.due && (
                                  <div className="grid gap-1 text-[11px] font-medium text-slate-600">
                                    <span>{copy.time}</span>
                                    <div className="flex items-center gap-1.5" dir="ltr">
                                      <select aria-label={locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'الساعة' : locale === 'zh' ? '小时' : 'Hour'}
                                        value={task.dueTime.split(':')[0] ?? ''}
                                        onChange={(event) => setTasks((current) => current.map((item) => {
                                          if (item.id !== task.id) return item;
                                          const minute = item.dueTime.split(':')[1] ?? '00';
                                          return { ...item, dueTime: `${event.target.value}:${minute}` };
                                        }))}
                                        className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-[#7655a6]">
                                        <option value="">HH</option>
                                        {Array.from({ length: 24 }, (_, hour) => <option key={hour} value={String(hour).padStart(2, '0')}>{formatLocalizedDigits(String(hour).padStart(2, '0'), locale)}</option>)}
                                      </select>
                                      <span>:</span>
                                      <select aria-label={locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'الدقيقة' : locale === 'zh' ? '分钟' : 'Minute'}
                                        value={task.dueTime.split(':')[1] ?? ''}
                                        onChange={(event) => setTasks((current) => current.map((item) => {
                                          if (item.id !== task.id) return item;
                                          const hour = item.dueTime.split(':')[0] ?? '00';
                                          return { ...item, dueTime: `${hour}:${event.target.value}` };
                                        }))}
                                        className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-[#7655a6]">
                                        <option value="">MM</option>
                                        {Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, '0')}>{formatLocalizedDigits(String(minute).padStart(2, '0'), locale)}</option>)}
                                      </select>
                                    </div>
                                  </div>
                                )}
                                <button type="button" onClick={() => setDueEditorFor(null)} className="justify-self-end rounded-md bg-[#39296a] px-3 py-1.5 text-[11px] font-semibold text-white">{copy.save}</button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-3 text-start">
                          <div className="relative inline-flex">
                            <button
                              type="button"
                              onClick={() => setPriorityMenuFor((current) => current === task.id ? null : task.id)}
                              aria-label={`${copy.priority}: ${copy[task.priority]}`}
                              aria-haspopup="menu"
                              aria-expanded={priorityMenuFor === task.id}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${PRIORITY_STYLE[task.priority]}`}
                            >
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                                <path d="M5 21V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                <path d="M6 4.5C10 1.5 14 7.5 19 4.5V14.5C14 17.5 10 11.5 6 14.5V4.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                              </svg>
                            </button>
                            {priorityMenuFor === task.id && (
                              <div role="menu" aria-label={copy.priority} className="absolute end-0 top-full z-30 mt-1 min-w-40 overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                                {PRIORITY_OPTIONS.map((value) => (
                                  <button
                                    key={value}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={task.priority === value}
                                    onClick={() => {
                                      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, priority: value } : item));
                                      setPriorityMenuFor(null);
                                    }}
                                    className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-xs transition hover:bg-slate-50 ${task.priority === value ? 'bg-slate-50 font-semibold' : ''}`}
                                  >
                                    <svg viewBox="0 0 24 24" className={`h-6 w-6 shrink-0 ${PRIORITY_STYLE[value]}`} fill="none" aria-hidden="true">
                                      <path d="M5 21V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                      <path d="M6 4.5C10 1.5 14 7.5 19 4.5V14.5C14 17.5 10 11.5 6 14.5V4.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                                    </svg>
                                    <span>{copy[value]}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {isExpanded && addingTo === group.id && (
                      <tr>
                        <td colSpan={4} className="border-b border-slate-200 bg-[#faf9fc] px-4 py-2">
                          <form onSubmit={submitTask} className="flex items-center gap-2">
                            <input autoFocus value={taskName} onChange={(event) => setTaskName(event.target.value)} placeholder={copy.placeholder}
                              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#7655a6]" />
                            <button type="submit" disabled={!taskName.trim()} className="rounded-lg bg-[#39296a] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{copy.save}</button>
                            <button type="button" onClick={() => { setAddingTo(null); setTaskName(''); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">{copy.cancel}</button>
                          </form>
                        </td>
                      </tr>
                    )}
                    {isExpanded && groupTasks.length === 0 && (
                      <tr><td colSpan={4} className="border-b border-slate-100 px-12 py-3 text-start text-xs text-slate-400">{copy.empty}</td></tr>
                    )}
                  </tbody>
                );
            })}
          </table>
        </div>
      </section>
    </main>
  );
}
