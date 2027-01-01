'use client';

import { Fragment, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { getDefaultRoutineCategories, readRoutineCategories, type RoutineCategoryIcon } from '@/lib/routine-categories';
import { ROUTINE_TASKS_STORAGE_KEY } from '@/lib/routine-tasks';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type WorkStatus = 'notStarted' | 'inProgress' | 'waiting' | 'paused' | 'completed' | 'cancelled';
type Subtask = { id: number; title: string; groupId: number | null; completed: boolean; assignee?: string; due?: string; dueTime?: string; priority?: Task['priority']; status?: WorkStatus; score?: number | null; report?: string; subtasks: Subtask[] };
type Task = { id: number; title: string; groupId: number | null; completed: boolean; status?: WorkStatus; score?: number | null; report?: string; assignee: string; priority: 'veryHigh' | 'high' | 'normal' | 'low' | 'none'; due: string; dueTime: string; subtasks: Subtask[] };
type TaskGroup = { id: number; title: string; icon?: RoutineCategoryIcon; assignee: string; due: string; dueTime: string; priority: Task['priority']; completed?: boolean; status?: WorkStatus; score?: number | null; report?: string };

function updateSubtaskTree(items: Subtask[], id: number, update: (item: Subtask) => Subtask): Subtask[] {
  return items.map((item) => item.id === id ? update(item) : { ...item, subtasks: updateSubtaskTree(item.subtasks, id, update) });
}

function maxSubtaskId(items: Subtask[]): number {
  return items.reduce((max, item) => Math.max(max, item.id, maxSubtaskId(item.subtasks)), 0);
}

const COPY: Record<Locale, {
  title: string; status: string; todo: string; add: string; addGroup: string; name: string;
  assignee: string; due: string; priority: string; veryHigh: string; high: string; normal: string; low: string; none: string;
  empty: string; placeholder: string; groupPlaceholder: string; cancel: string; save: string;
  groups: string[]; tasks: string[]; filterAll: string; filterOpen: string; filterDone: string;
  search: string; completed: string; pending: string; subtasks: string; date: string; time: string;
  addSubtask: string; rename: string; changeGroup: string; subtaskPlaceholder: string;
}> = {
  fa: {
    title: 'فهرست کارها', status: 'وضعیت', todo: 'در انتظار انجام', add: 'افزودن کار جدید',
    addGroup: 'افزودن گروه', name: 'لیست کار:', assignee: 'مسئول', due: 'موعد انجام',
    priority: 'اولویت', veryHigh: 'خیلی زیاد', high: 'زیاد', normal: 'عادی', low: 'کم', none: 'مهم نیست', empty: 'کاری در این گروه وجود ندارد.',
    placeholder: 'عنوان کار را وارد کنید...', groupPlaceholder: 'نام گروه جدید...', cancel: 'انصراف',
    save: 'ثبت', groups: ['سازمان‌ها', 'کاربر', 'تماس با ما', 'شبکه اجتماعی', 'صفحه تعرفه'],
    tasks: ['باید اختیار ثبت کاربر را داشته باشد', 'برترین سازمان‌ها باید لیست شود', 'هر سازمان باید صفحه شخصی داشته باشد', 'صفحه درآمد', 'تکمیل اطلاعات حساب', 'بازبینی دسترسی‌ها', 'طراحی صفحه ارتباط با ما', 'فرم تماس و پیگیری', 'انتشار محتوای شبکه اجتماعی', 'بازبینی تعرفه‌ها'],
    filterAll: 'همه', filterOpen: 'باز', filterDone: 'انجام‌شده', search: 'جست‌وجوی کارها',
    completed: 'انجام‌شده', pending: 'انجام‌نشده', subtasks: 'زیرمجموعه‌ها', date: 'انتخاب تاریخ', time: 'انتخاب ساعت و دقیقه', addSubtask: 'افزودن زیرکار', rename: 'تغییر عنوان', changeGroup: 'تغییر دسته‌بندی', subtaskPlaceholder: 'عنوان زیرکار...',
  },
  en: {
    title: 'Task list', status: 'Status', todo: 'To do', add: 'Add a new task', addGroup: 'Add group',
    name: 'Task list:', assignee: 'Assignee', due: 'Due date', priority: 'Priority', veryHigh: 'Very high', high: 'High',
    normal: 'Normal', low: 'Low', none: 'Not important', empty: 'There are no tasks in this group.', placeholder: 'Enter a task title...',
    groupPlaceholder: 'New group name...', cancel: 'Cancel', save: 'Save',
    groups: ['Organizations', 'Users', 'Contact us', 'Social network', 'Pricing page'],
    tasks: ['Allow users to register tasks', 'List the top organizations', 'Give each organization a profile page', 'Revenue page', 'Complete account details', 'Review access permissions', 'Design the contact page', 'Contact and follow-up form', 'Publish social content', 'Review pricing'],
    filterAll: 'All', filterOpen: 'Open', filterDone: 'Done', search: 'Search tasks', completed: 'Completed', pending: 'Not completed', subtasks: 'Subtasks', date: 'Choose date', time: 'Choose time', addSubtask: 'Add subtask', rename: 'Rename', changeGroup: 'Change category', subtaskPlaceholder: 'Subtask title...',
  },
  ar: {
    title: 'قائمة المهام', status: 'الحالة', todo: 'قيد التنفيذ', add: 'إضافة مهمة جديدة', addGroup: 'إضافة مجموعة',
    name: 'قائمة المهام:', assignee: 'المسؤول', due: 'تاريخ الاستحقاق', priority: 'الأولوية', veryHigh: 'مرتفع جدًا', high: 'مرتفع',
    normal: 'عادي', low: 'منخفض', none: 'غير مهم', empty: 'لا توجد مهام في هذه المجموعة.', placeholder: 'أدخل عنوان المهمة...',
    groupPlaceholder: 'اسم المجموعة الجديدة...', cancel: 'إلغاء', save: 'حفظ',
    groups: ['المؤسسات', 'المستخدم', 'اتصل بنا', 'الشبكة الاجتماعية', 'صفحة الأسعار'],
    tasks: ['يجب السماح بتسجيل المستخدم', 'عرض أفضل المؤسسات', 'صفحة خاصة لكل مؤسسة', 'صفحة الإيرادات', 'استكمال بيانات الحساب', 'مراجعة الصلاحيات', 'تصميم صفحة التواصل', 'نموذج الاتصال والمتابعة', 'نشر محتوى اجتماعي', 'مراجعة الأسعار'],
    filterAll: 'الكل', filterOpen: 'مفتوحة', filterDone: 'مكتملة', search: 'البحث عن المهام', completed: 'مكتملة', pending: 'غير مكتملة', subtasks: 'المهام الفرعية', date: 'اختر التاريخ', time: 'اختر الساعة والدقيقة', addSubtask: 'إضافة مهمة فرعية', rename: 'تغيير العنوان', changeGroup: 'تغيير التصنيف', subtaskPlaceholder: 'عنوان المهمة الفرعية...',
  },
  zh: {
    title: '任务列表', status: '状态', todo: '待办', add: '添加新任务', addGroup: '添加分组',
    name: '任务列表：', assignee: '负责人', due: '截止日期', priority: '优先级', veryHigh: '非常高', high: '高',
    normal: '普通', low: '低', none: '不重要', empty: '此分组暂无任务。', placeholder: '输入任务名称...',
    groupPlaceholder: '新分组名称...', cancel: '取消', save: '保存',
    groups: ['组织', '用户', '联系我们', '社交网络', '价格页面'],
    tasks: ['允许用户注册任务', '列出优秀组织', '为每个组织建立个人页面', '收入页面', '完善账户信息', '检查访问权限', '设计联系页面', '联系与跟进表单', '发布社交内容', '检查价格'],
    filterAll: '全部', filterOpen: '未完成', filterDone: '已完成', search: '搜索任务', completed: '已完成', pending: '未完成', subtasks: '子任务', date: '选择日期', time: '选择小时和分钟', addSubtask: '添加子任务', rename: '修改标题', changeGroup: '更改分类', subtaskPlaceholder: '子任务标题...',
  },
};



type RoutineView = 'list' | 'board' | 'calendar' | 'timeline' | 'activity' | 'workload' | 'mindmap' | 'table' | 'map' | 'gantt';
type ActivityEntry = { id: number; message: string; at: Date };
const VIEW_ORDER: RoutineView[] = ['list', 'board', 'calendar', 'timeline', 'activity', 'workload', 'mindmap', 'table', 'map', 'gantt'];

const VIEW_ICON_COLORS: Record<RoutineView, string> = {
  list: 'text-violet-600',
  board: 'text-blue-600',
  calendar: 'text-rose-600',
  timeline: 'text-indigo-600',
  activity: 'text-emerald-600',
  workload: 'text-amber-600',
  mindmap: 'text-fuchsia-600',
  table: 'text-cyan-700',
  map: 'text-teal-600',
  gantt: 'text-orange-600',
};
const VIEW_ICON_PATHS: Record<RoutineView, string> = {
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  board: 'M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v16h-4z',
  calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',
  timeline: 'M3 12h18M6 8l-3 4 3 4M18 8l3 4-3 4M8 6v12M16 6v12',
  activity: 'M3 12h4l3-7 4 14 3-7h4',
  workload: 'M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6',
  mindmap: 'M12 12V5M12 12H5M12 12h7M12 12v7M9 5a3 3 0 1 1 6 0 3 3 0 0 1-6 0M2 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0M16 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0M9 19a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
  table: 'M3 4h18v16H3zM3 10h18M9 4v16M15 4v16',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  gantt: 'M3 5h18M3 10h18M3 15h18M3 20h18M6 3v4M10 8v4M14 13v4M18 18v4',
};
function ViewIcon({ view }: { view: RoutineView }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 ${VIEW_ICON_COLORS[view]}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={VIEW_ICON_PATHS[view]} /></svg>;
}

const VIEW_COPY: Record<Locale, Record<RoutineView, string>> = {
 fa: {list:'فهرست',board:'برد',calendar:'تقویم',timeline:'خط زمانی',activity:'فعالیت‌ها',workload:'حجم کار',mindmap:'نقشه ذهنی',table:'جدول',map:'نقشه',gantt:'گانت'},
 en: {list:'List',board:'Board',calendar:'Calendar',timeline:'Timeline',activity:'Activity',workload:'Workload',mindmap:'Mind Map',table:'Table',map:'Map',gantt:'Gantt'},
 ar: {list:'القائمة',board:'لوحة',calendar:'التقويم',timeline:'الخط الزمني',activity:'النشاط',workload:'عبء العمل',mindmap:'الخريطة الذهنية',table:'جدول',map:'الخريطة',gantt:'مخطط جانت'},
 zh: {list:'列表',board:'看板',calendar:'日历',timeline:'时间线',activity:'活动',workload:'工作量',mindmap:'思维导图',table:'表格',map:'地图',gantt:'甘特图'},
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
  return String(value).replace(/\d/g, (digit) => digits.format(Number(digit)));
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
  const [groups, setGroups] = useState<TaskGroup[]>(() => getDefaultRoutineCategories(locale).map((category) => ({ id: category.id, title: category.titles[locale], icon: category.icon, assignee: '', due: '', dueTime: '', priority: 'normal' })));
  useEffect(() => {
    const storedCategories = readRoutineCategories(locale);
    setGroups((current) => storedCategories.map((category) => {
      const existing = current.find((group) => group.id === category.id);
      return { ...existing, id: category.id, title: category.titles[locale], icon: category.icon, assignee: existing?.assignee ?? '', due: existing?.due ?? '', dueTime: existing?.dueTime ?? '', priority: existing?.priority ?? 'normal' };
    }));
  }, [locale]);
  const [tasks, setTasks] = useState<Task[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(ROUTINE_TASKS_STORAGE_KEY);
        if (stored) {
          const parsed: unknown = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed as Task[];
        }
      } catch { /* Use the initial task list when stored data is invalid. */ }
    }
    return copy.tasks.map((title, index) => ({
      id: index + 1, title, groupId: index < 4 ? 1 : index < 6 ? 2 : index < 8 ? 3 : index < 9 ? 4 : 5,
      completed: false, assignee: '', priority: index === 1 || index === 2 ? 'high' : 'normal', due: '', dueTime: '', subtasks: [],
    }));
  });
  useEffect(() => {
    window.localStorage.setItem(ROUTINE_TASKS_STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 1: true, 2: false, 3: false, 4: false, 5: false });
  const [collapsedSubtasks, setCollapsedSubtasks] = useState<Record<number, boolean>>({});
  const [collapsedTaskSubtasks, setCollapsedTaskSubtasks] = useState<Record<number, boolean>>({});
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [addingTo, setAddingTo] = useState<number | 'unassigned' | null>(null);
  const [taskName, setTaskName] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [draggedGroupId, setDraggedGroupId] = useState<number | null>(null);
  const [draggedSubtask, setDraggedSubtask] = useState<{ taskId: number; subtaskId: number } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; after: boolean } | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null);
  const [editingGroupTitle, setEditingGroupTitle] = useState('');
  const [addingSubtaskFor, setAddingSubtaskFor] = useState<string | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState<number | null>(null);
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('');
  const [categoryMenuFor, setCategoryMenuFor] = useState<number | string | null>(null);
  const [priorityMenuFor, setPriorityMenuFor] = useState<number | null>(null);
  const [assigneeEditorFor, setAssigneeEditorFor] = useState<number | null>(null);
  const [groupAssigneeEditorFor, setGroupAssigneeEditorFor] = useState<number | null>(null);
  const [groupPriorityMenuFor, setGroupPriorityMenuFor] = useState<number | null>(null);
  const [groupDueEditorFor, setGroupDueEditorFor] = useState<number | null>(null);
  const [dueEditorFor, setDueEditorFor] = useState<number | null>(null);
  const [calendarAnchor, setCalendarAnchor] = useState<Date>(() => new Date());
  const [calendarTrigger, setCalendarTrigger] = useState<HTMLElement | null>(null);
  const [calendarPopupPosition, setCalendarPopupPosition] = useState({ top: 0, left: 0 });
  useEffect(() => {
    if (!calendarTrigger || (groupDueEditorFor === null && dueEditorFor === null)) return;
    const updatePosition = () => {
      const rect = calendarTrigger.getBoundingClientRect();
      const popupWidth = 224;
      const left = Math.max(8, Math.min(rect.right - popupWidth, window.innerWidth - popupWidth - 8));
      setCalendarPopupPosition({ top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - 360)), left });
    };
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [calendarTrigger, groupDueEditorFor, dueEditorFor]);
  useEffect(() => {
    if (groupDueEditorFor === null && dueEditorFor === null) return;
    function closeCalendarsOnOutsideClick(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest('[data-due-calendar]')) return;
      setGroupDueEditorFor(null);
      setDueEditorFor(null);
      setCalendarTrigger(null);
    }
    document.addEventListener('pointerdown', closeCalendarsOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeCalendarsOnOutsideClick);
  }, [groupDueEditorFor, dueEditorFor]);
  const [progressTarget, setProgressTarget] = useState<{ taskId: number | null; groupId: number | null; subtaskId: number | null; title: string } | null>(null);
  const [isProgressDialogClosing, setIsProgressDialogClosing] = useState(false);
  const [progressStatus, setProgressStatus] = useState<WorkStatus>('notStarted');
  const [progressScore, setProgressScore] = useState('');
  const [progressReport, setProgressReport] = useState('');
  const [view, setView] = useState<RoutineView>('list');
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [viewMonth, setViewMonth] = useState<Date>(() => new Date());
  const viewCopy = VIEW_COPY[locale];
  const recordActivity = (message: string) => setActivity((current) => [{ id: Date.now(), message, at: new Date() }, ...current].slice(0, 100));

  const visibleTasks = useMemo(() => tasks.filter((task) =>
    (filter === 'all' || (filter === 'done' ? task.completed : !task.completed)) &&
    task.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  ), [tasks, filter, search]);

  function closeProgressDialog() {
    setIsProgressDialogClosing(true);
  }

  function openTaskProgress(taskId: number, subtaskId: number | null = null) {
    setIsProgressDialogClosing(false);
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    let target: Subtask | undefined;
    if (subtaskId !== null) {
      const find = (items: Subtask[]): Subtask | undefined => {
        for (const item of items) {
          if (item.id === subtaskId) return item;
          const nested = find(item.subtasks);
          if (nested) return nested;
        }
        return undefined;
      };
      target = find(task.subtasks);
      if (!target) return;
    }
    const currentStatus = target?.status ?? (target?.completed || (!target && task.completed) ? 'completed' : 'notStarted');
    setProgressTarget({ taskId, groupId: null, subtaskId, title: target?.title ?? task.title });
    setProgressStatus(currentStatus);
    setProgressScore(target?.score != null ? String(target.score) : !target && task.score != null ? String(task.score) : '');
    setProgressReport(target?.report ?? (!target ? task.report ?? '' : ''));
  }

  function openGroupProgress(groupId: number) {
    setIsProgressDialogClosing(false);
    const group = groups.find((item) => item.id === groupId);
    if (!group) return;
    setProgressTarget({ taskId: null, groupId, subtaskId: null, title: group.title });
    setProgressStatus(group.status ?? (group.completed ? 'completed' : 'notStarted'));
    setProgressScore(group.score != null ? String(group.score) : '');
    setProgressReport(group.report ?? '');
  }

  function saveTaskProgress() {
    if (!progressTarget) return;
    const score = progressStatus === 'completed' && progressScore.trim() !== '' ? Number(progressScore) : null;
    const completed = progressStatus === 'completed';
    const { taskId, groupId, subtaskId, title } = progressTarget;
    if (groupId !== null) {
      setGroups((current) => current.map((group) => group.id === groupId ? { ...group, completed, status: progressStatus, score, report: progressReport.trim() } : group));
    } else if (taskId !== null && subtaskId === null) {
      setTasks((current) => current.map((task) => task.id === taskId ? { ...task, completed, status: progressStatus, score, report: progressReport.trim() } : task));
    } else if (taskId !== null && subtaskId !== null) {
      setTasks((current) => current.map((task) => task.id !== taskId ? task : {
        ...task,
        subtasks: updateSubtaskTree(task.subtasks, subtaskId, (item) => ({ ...item, completed, status: progressStatus, score, report: progressReport.trim() })),
      }));
    }
    const statusLabels: Record<WorkStatus, string> = { notStarted: 'شروع‌نشده', inProgress: 'در حال انجام', waiting: 'در انتظار', paused: 'متوقف‌شده', completed: 'پایان کار', cancelled: 'لغو‌شده' };
    recordActivity(`${title}: ${statusLabels[progressStatus]}`);
    closeProgressDialog();
  }

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = taskName.trim();
    if (!title) return;
    setTasks((current) => [...current, { id: Math.max(0, ...current.map((task) => task.id)) + 1, title, groupId: null, completed: false, assignee: '', priority: 'normal', due: '', dueTime: '', subtasks: [] }]);
    recordActivity(`${copy.add}: ${title}`);
    setTaskName('');
    setAddingTo(null);
  }

  function moveGroup(draggedId: number, targetId: number, insertAfter: boolean) {
    if (draggedId === targetId) return;
    setGroups((current) => {
      const sourceIndex = current.findIndex((group) => group.id === draggedId);
      const targetIndex = current.findIndex((group) => group.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      const next = [...current];
      const [moved] = next.splice(sourceIndex, 1);
      const adjustedTarget = next.findIndex((group) => group.id === targetId);
      next.splice(adjustedTarget + (insertAfter ? 1 : 0), 0, moved);
      return next;
    });
    setDraggedGroupId(null);
  }

  function updateDropTarget(id: string, after: boolean) {
    setDropTarget((current) => current?.id === id && current.after === after ? current : { id, after });
  }

  function setDragPreview(event: React.DragEvent, source: HTMLElement) {
    const preview = source.cloneNode(true) as HTMLElement;
    preview.style.position = 'fixed'; preview.style.top = '-1000px'; preview.style.left = '-1000px';
    const rect = source.getBoundingClientRect();
    preview.style.width = `${Math.min(rect.width, window.innerWidth - 24)}px`;
    preview.style.maxWidth = `${window.innerWidth - 24}px`;
    preview.style.setProperty('opacity', '1', 'important'); preview.style.setProperty('filter', 'none', 'important'); preview.style.background = '#fff'; preview.style.boxShadow = '0 12px 28px rgba(35, 24, 60, .18)';
    preview.style.border = '0'; preview.style.borderRadius = '6px'; preview.style.transform = 'none';
    preview.style.pointerEvents = 'none';
    document.body.appendChild(preview);
    event.dataTransfer.setDragImage(preview, Math.max(12, event.clientX - rect.left), Math.max(8, event.clientY - rect.top));
    window.setTimeout(() => preview.remove(), 0);
  }

  function moveTask(draggedId: number, targetGroupId: number | null, targetTaskId?: number, insertAfter = false) {
    setTasks((current) => {
      const dragged = current.find((task) => task.id === draggedId);
      if (!dragged || draggedId === targetTaskId) return current;
      const remaining = current.filter((task) => task.id !== draggedId);
      const moved = { ...dragged, groupId: targetGroupId };
      let insertionIndex = remaining.length;
      if (targetTaskId !== undefined) {
        const targetIndex = remaining.findIndex((task) => task.id === targetTaskId);
        if (targetIndex < 0) return current;
        insertionIndex = targetIndex + (insertAfter ? 1 : 0);
      } else {
        const groupIndexes = remaining.reduce<number[]>((indexes, task, index) => task.groupId === targetGroupId ? [...indexes, index] : indexes, []);
        if (groupIndexes.length) insertionIndex = groupIndexes[groupIndexes.length - 1] + 1;
        else {
          const nextGroupIndex = remaining.findIndex((task) => groups.findIndex((group) => group.id === task.groupId) > groups.findIndex((group) => group.id === targetGroupId));
          if (nextGroupIndex >= 0) insertionIndex = nextGroupIndex;
        }
      }
      const next = [...remaining];
      next.splice(insertionIndex, 0, moved);
      return next;
    });
    if (targetGroupId !== null) setExpanded((current) => ({ ...current, [targetGroupId]: true }));
    setDraggedTaskId(null);
  }

  function removeSubtaskTree(items: Subtask[], subtaskId: number): { items: Subtask[]; removed: Subtask | null } {
    for (let index = 0; index < items.length; index += 1) {
      if (items[index].id === subtaskId) return { items: items.filter((_, itemIndex) => itemIndex !== index), removed: items[index] };
      const nested = removeSubtaskTree(items[index].subtasks, subtaskId);
      if (nested.removed) return { items: items.map((item, itemIndex) => itemIndex === index ? { ...item, subtasks: nested.items } : item), removed: nested.removed };
    }
    return { items, removed: null };
  }
  function findSubtask(items: Subtask[], subtaskId: number): Subtask | null {
    for (const item of items) { if (item.id === subtaskId) return item; const nested = findSubtask(item.subtasks, subtaskId); if (nested) return nested; }
    return null;
  }
  function containsSubtask(item: Subtask, subtaskId: number): boolean {
    return item.id === subtaskId || item.subtasks.some((child) => containsSubtask(child, subtaskId));
  }
  function insertSubtaskRelative(items: Subtask[], targetId: number, moved: Subtask, insertAfter: boolean): { items: Subtask[]; inserted: boolean } {
    const targetIndex = items.findIndex((item) => item.id === targetId);
    if (targetIndex >= 0) {
      const insertionIndex = targetIndex + (insertAfter ? 1 : 0);
      const next = [...items];
      next.splice(insertionIndex, 0, moved);
      return { items: next, inserted: true };
    }
    for (let index = 0; index < items.length; index += 1) {
      const nested = insertSubtaskRelative(items[index].subtasks, targetId, moved, insertAfter);
      if (nested.inserted) return { items: items.map((item, itemIndex) => itemIndex === index ? { ...item, subtasks: nested.items } : item), inserted: true };
    }
    return { items, inserted: false };
  }

  function moveSubtask(draggedTaskId: number, draggedSubtaskId: number, targetTaskId: number, targetSubtaskId?: number, insertAfter = false) {
    if (draggedTaskId === targetTaskId && draggedSubtaskId === targetSubtaskId) return;
    setTasks((current) => {
      const sourceTask = current.find((task) => task.id === draggedTaskId);
      const sourceSubtask = sourceTask ? findSubtask(sourceTask.subtasks, draggedSubtaskId) : null;
      if (!sourceTask || !sourceSubtask || (targetSubtaskId !== undefined && containsSubtask(sourceSubtask, targetSubtaskId))) return current;
      let moved: Subtask | null = null;
      let next = current.map((task) => {
        const result = removeSubtaskTree(task.subtasks, draggedSubtaskId);
        if (result.removed) moved = result.removed;
        return result.removed ? { ...task, subtasks: result.items } : task;
      });
      if (!moved) return current;
      let inserted = false;
      next = next.map((task) => {
        if (task.id !== targetTaskId) return task;
        if (targetSubtaskId === undefined) { inserted = true; return { ...task, subtasks: [...task.subtasks, moved!] }; }
        const result = insertSubtaskRelative(task.subtasks, targetSubtaskId, moved!, insertAfter);
        inserted = result.inserted;
        return result.inserted ? { ...task, subtasks: result.items } : task;
      });
      return inserted ? next : current;
    });
    setDraggedSubtask(null); setDraggedTaskId(null);
  }

  function addSubtask(taskId: number, parentId: number | null, title: string) {
    const id = Math.max(0, ...tasks.map((task) => maxSubtaskId(task.subtasks))) + 1;
    const newSubtask: Subtask = { id, title, groupId: tasks.find((task) => task.id === taskId)?.groupId ?? null, completed: false, assignee: '', due: '', dueTime: '', priority: 'normal', subtasks: [] };
    setTasks((current) => current.map((task) => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: parentId === null
        ? [...task.subtasks, newSubtask]
        : updateSubtaskTree(task.subtasks, parentId, (parent) => ({ ...parent, subtasks: [...parent.subtasks, newSubtask] })) };
    }));
  }

  function renameSubtask(taskId: number, subtaskId: number, title: string) {
    setTasks((current) => current.map((task) => task.id !== taskId ? task : {
      ...task, subtasks: updateSubtaskTree(task.subtasks, subtaskId, (item) => ({ ...item, title })),
    }));
  }

  function renderSubtasks(items: Subtask[], taskId: number, depth = 0): ReactNode {
    return items.map((subtask) => {
      const key = `subtask-${subtask.id}`;
      const update = (patch: Partial<Subtask>) => setTasks((current) => current.map((task) => task.id !== taskId ? task : { ...task, subtasks: updateSubtaskTree(task.subtasks, subtask.id, (entry) => ({ ...entry, ...patch })) }));
      const isDragging = draggedSubtask?.subtaskId === subtask.id;
      const rowId = `subtask-${subtask.id}`;
      return <Fragment key={subtask.id}>
        <tr
          onDragOver={(event) => {
            if (draggedSubtask && draggedSubtask.subtaskId !== subtask.id) {
              event.preventDefault();
              const rect = event.currentTarget.getBoundingClientRect();
              updateDropTarget(rowId, event.clientY > rect.top + rect.height / 2);
            }
          }}
          onDragLeave={() => setDropTarget((current) => current?.id === rowId ? null : current)}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            const after = event.clientY > event.currentTarget.getBoundingClientRect().top + event.currentTarget.getBoundingClientRect().height / 2;
            setDropTarget(null);
            if (draggedSubtask) moveSubtask(draggedSubtask.taskId, draggedSubtask.subtaskId, taskId, subtask.id, after);
          }}
          className={`group h-10 border-b border-dotted border-slate-200 bg-white hover:bg-[#faf9fc] transition-colors ${isDragging ? 'opacity-40' : dropTarget?.id === rowId ? (dropTarget.after ? 'routine-drop-after' : 'routine-drop-before') : ''}`}
        >
          <td className="py-1 pe-4 ps-14 text-start">
            <div className="flex min-w-0 items-center gap-2" style={{ paddingInlineStart: `${Math.min(depth, 5) * 16}px` }}>
              <button type="button" draggable onDragStart={(event) => {
                event.stopPropagation();
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('application/x-tookepa-subtask', String(subtask.id));
                setDragPreview(event, event.currentTarget.closest('tr') as HTMLElement);
                setDraggedSubtask({ taskId, subtaskId: subtask.id });
                setDraggedTaskId(null);
                setDraggedGroupId(null);
              }} onDragEnd={() => { setDraggedSubtask(null); setDropTarget(null); }}
                title={locale === 'fa' ? 'جابجایی زیرکار' : 'Drag to move subtask'} aria-label={locale === 'fa' ? 'جابجایی زیرکار' : 'Move subtask'}
                className="routine-drag-handle inline-flex h-5 w-4 shrink-0 cursor-grab items-center justify-center rounded text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-slate-600 group-hover:opacity-100 active:cursor-grabbing">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.2"/><circle cx="11" cy="3" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="13" r="1.2"/><circle cx="11" cy="13" r="1.2"/></svg>
              </button>
              {subtask.subtasks.length > 0 ? <button type="button" aria-label={collapsedSubtasks[subtask.id] ? 'Expand subtasks' : 'Collapse subtasks'} aria-expanded={!collapsedSubtasks[subtask.id]}
                onClick={() => setCollapsedSubtasks((current) => ({ ...current, [subtask.id]: !current[subtask.id] }))}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100">
                <svg viewBox="0 0 12 12" className={['h-3 w-3 transition-transform', collapsedSubtasks[subtask.id] ? (direction === 'rtl' ? 'rotate-180' : '') : 'rotate-90'].join(' ')} fill="currentColor" aria-hidden="true"><path d="M3 1.5 9 6l-6 4.5z" /></svg>
              </button> : <span className="inline-flex h-5 w-5 shrink-0" />}
              <button type="button" onClick={() => openTaskProgress(taskId, subtask.id)} aria-haspopup="dialog" aria-label={subtask.completed ? copy.completed : copy.pending}
                className={['inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition', subtask.completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 text-transparent hover:border-[#7655a6]'].join(' ')}>{subtask.completed ? '✓' : ''}</button>
              {editingSubtaskId === subtask.id ? (
                <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={(event) => { event.preventDefault(); const title = editingSubtaskTitle.trim(); if (title) renameSubtask(taskId, subtask.id, title); setEditingSubtaskId(null); }}>
                  <input autoFocus value={editingSubtaskTitle} onChange={(event) => setEditingSubtaskTitle(event.target.value)} className="min-w-0 flex-1 rounded border border-[#cfc5df] bg-white px-2 py-1 text-xs outline-none focus:border-[#7655a6]" />
                  <button type="submit" title={copy.save} aria-label={copy.save} className="rounded px-2 py-1 text-xs text-[#39296a]">✓</button>
                  <button type="button" title={copy.cancel} aria-label={copy.cancel} onClick={() => setEditingSubtaskId(null)} className="rounded px-2 py-1 text-xs text-slate-500">×</button>
                </form>
              ) : <span className={['min-w-0 flex-1 truncate text-[13px]', subtask.completed ? 'text-slate-400 line-through' : 'font-medium text-[#35313d]'].join(' ')}>{subtask.title}</span>}
              <div className="ms-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                <button type="button" title={copy.addSubtask} aria-label={copy.addSubtask} onClick={() => { setAddingSubtaskFor((current) => current === key ? null : key); setSubtaskTitle(''); }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700"><svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M10 4v12M4 10h12" /></svg></button>
                <button type="button" title={copy.rename} aria-label={copy.rename} onClick={() => { setEditingSubtaskId(subtask.id); setEditingSubtaskTitle(subtask.title); }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /><path d="m15 5 4 4" /></svg></button>
                <div className="relative">
                  <button type="button" title={copy.changeGroup} aria-label={copy.changeGroup} aria-expanded={categoryMenuFor === taskId} onClick={() => setCategoryMenuFor((current) => current === taskId ? null : taskId)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 5.5h6l1.7 2h7.3v7.8a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2z" /><path d="M2.5 5.5V4.7a1.2 1.2 0 0 1 1.2-1.2h4l1.5 2" /></svg>
                  </button>
                  {categoryMenuFor === taskId && <div className="absolute end-0 top-8 z-30 min-w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {groups.map((option) => <button key={option.id} type="button" onClick={() => { setTasks((current) => current.map((item) => item.id === taskId ? { ...item, groupId: option.id } : item)); setCategoryMenuFor(null); }} className={['block w-full rounded px-3 py-2 text-start text-xs hover:bg-[#f4f0fa]', groups.find((item) => item.id === option.id)?.id === tasks.find((item) => item.id === taskId)?.groupId ? 'font-semibold text-[#39296a]' : 'text-slate-600'].join(' ')}>{option.title}</button>)}
                  </div>}
                </div>
              </div>
            </div>
            {addingSubtaskFor === key && <form className="ms-10 mt-1 flex max-w-md items-center gap-2" onSubmit={(event) => { event.preventDefault(); const title = subtaskTitle.trim(); if (!title) return; addSubtask(taskId, subtask.id, title); setSubtaskTitle(''); setAddingSubtaskFor(null); }}>
              <input autoFocus value={subtaskTitle} onChange={(event) => setSubtaskTitle(event.target.value)} placeholder={copy.subtaskPlaceholder} className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
              <button type="submit" disabled={!subtaskTitle.trim()} className="rounded bg-[#39296a] px-2 py-1.5 text-xs text-white disabled:opacity-40">{copy.save}</button>
              <button type="button" onClick={() => setAddingSubtaskFor(null)} className="text-xs text-slate-500">{copy.cancel}</button>
            </form>}
          </td>
          <td className="px-3 text-start">
            {assigneeEditorFor === -subtask.id ? <input autoFocus value={subtask.assignee ?? ''} onChange={(event) => update({ assignee: event.target.value })} onBlur={() => setAssigneeEditorFor(null)}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === 'Escape') setAssigneeEditorFor(null); }} placeholder={copy.assignee} aria-label={copy.assignee}
              className="w-full min-w-20 rounded-md border border-[#d9d3e3] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
              : <button type="button" onClick={() => setAssigneeEditorFor(-subtask.id)} aria-label={copy.assignee} title={copy.assignee} className="max-w-full truncate rounded-md px-2 py-1 text-start text-xs text-slate-400 hover:bg-slate-100">
                {subtask.assignee || <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="7.5" r="3" /><path d="M2.5 19c.6-3.1 2.4-4.8 5.5-4.8s4.9 1.7 5.5 4.8M19 10v8M15 14h8" /></svg>}
              </button>}
          </td>
          <td className="px-3 text-start">
                          <div data-due-calendar className="relative inline-flex items-center gap-1.5">
                            <button type="button" onClick={(event) => { const opening = dueEditorFor !== -subtask.id; setCalendarTrigger(opening ? event.currentTarget : null); setCalendarAnchor(parseLocalDate((subtask.due ?? '')) ?? new Date()); setDueEditorFor(opening ? -subtask.id : null); }}
                              aria-label={copy.due} aria-expanded={dueEditorFor === -subtask.id}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${(subtask.due ?? '') ? 'text-[#7655a6]' : 'text-slate-400'}`}>
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3.5" y="5" width="17" height="16" rx="2" />
                                <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
                              </svg>
                            </button>
                            {(subtask.due ?? '') && <span dir="ltr" className="whitespace-nowrap text-[11px] text-slate-500">{formatDueDate((subtask.due ?? ''), locale)}{(subtask.dueTime ?? '') ? ` · ${formatLocalizedDigits((subtask.dueTime ?? ''), locale)}` : ''}</span>}
                            {dueEditorFor === -subtask.id && createPortal(
                              <div data-due-calendar className="fixed z-[1000] grid min-w-56 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg" style={{ top: calendarPopupPosition.top, left: calendarPopupPosition.left }}>
                                <div className="grid gap-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, -1, locale))} aria-label={locale === 'fa' ? 'ماه قبل' : locale === 'ar' ? 'الشهر السابق' : locale === 'zh' ? '上个月' : 'Previous month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">‹</button>
                                    <span className="text-xs font-semibold text-slate-700">
                                      {new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar-u-ca-islamic' : locale === 'zh' ? 'zh-CN-u-ca-gregory' : 'en-US-u-ca-gregory', { year: 'numeric', month: 'long' }).format(calendarAnchor)}
                                    </span>
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, 1, locale))} aria-label={locale === 'fa' ? 'ماه بعد' : locale === 'ar' ? 'الشهر التالي' : locale === 'zh' ? '下个月' : 'Next month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">›</button>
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
                                          const selected = (subtask.due ?? '') === value;
                                          return <button key={value} type="button" onClick={() => update({ due: value })}
                                            className={`h-7 rounded-md text-[11px] transition hover:bg-[#f1edf7] ${selected ? 'bg-[#39296a] font-semibold text-white hover:bg-[#39296a]' : 'text-slate-700'}`}>{new Intl.NumberFormat(locale, { useGrouping: false }).format(day)}</button>;
                                        })}
                                      </>;
                                    })()}
                                  </div>
                                  <button type="button" onClick={() => update({ due: '', dueTime: '' })} className="justify-self-start text-[10px] text-slate-500 underline">{locale === 'fa' ? 'پاک کردن تاریخ' : locale === 'ar' ? 'مسح التاريخ' : locale === 'zh' ? '清除日期' : 'Clear date'}</button>
                                </div>
                                <div className="grid gap-1 text-[11px] font-medium text-slate-600">
                                    <span>{copy.time}</span>
                                    <div className="flex items-center gap-1.5" dir="ltr">
                                      <select aria-label={locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'الساعة' : locale === 'zh' ? '小时' : 'Hour'}
                                        value={(subtask.dueTime ?? '').split(':')[0] ?? ''}
                                        onChange={(event) => update({ dueTime: `${event.target.value}:${(subtask.dueTime ?? '').split(':')[1] ?? '00'}` })}
                                        className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-[#7655a6]">
                                        <option value="">{locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'ساعة' : locale === 'zh' ? '小时' : 'Hour'}</option>
                                        {Array.from({ length: 24 }, (_, hour) => <option key={hour} value={String(hour).padStart(2, '0')}>{formatLocalizedDigits(String(hour).padStart(2, '0'), locale)}</option>)}
                                      </select>
                                      <span>:</span>
                                      <select aria-label={locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'الدقيقة' : locale === 'zh' ? '分钟' : 'Minute'}
                                        value={(subtask.dueTime ?? '').split(':')[1] ?? ''}
                                        onChange={(event) => update({ dueTime: `${(subtask.dueTime ?? '').split(':')[0] ?? '00'}:${event.target.value}` })}
                                        className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-[#7655a6]">
                                        <option value="">{locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'دقيقة' : locale === 'zh' ? '分钟' : 'Minute'}</option>
                                        {Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, '0')}>{formatLocalizedDigits(String(minute).padStart(2, '0'), locale)}</option>)}
                                      </select>
                                    </div>
                                  </div>
                                                                <button type="button" onClick={() => setDueEditorFor(null)} className="justify-self-end rounded-md bg-[#39296a] px-3 py-1.5 text-[11px] font-semibold text-white">{copy.save}</button>
                              </div>,
                              document.body,
                            )}
                          </div>
                        </td>
          <td className="px-3 text-start">
                          <div className="relative inline-flex">
                            <button
                              type="button"
                              onClick={() => setPriorityMenuFor((current) => current === -subtask.id ? null : -subtask.id)}
                              aria-label={`${copy.priority}: ${copy[(subtask.priority ?? 'normal')]}`}
                              aria-haspopup="menu"
                              aria-expanded={priorityMenuFor === -subtask.id}
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${PRIORITY_STYLE[(subtask.priority ?? 'normal')]}`}
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
                                <path d="M5 21V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                <path d="M6 4.5C10 1.5 14 7.5 19 4.5V14.5C14 17.5 10 11.5 6 14.5V4.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                              </svg>
                            </button>
                            {priorityMenuFor === -subtask.id && (
                              <div role="menu" aria-label={copy.priority} className="absolute end-0 top-full z-30 mt-1 min-w-40 overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                                {PRIORITY_OPTIONS.map((value) => (
                                  <button
                                    key={value}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={(subtask.priority ?? 'normal') === value}
                                    onClick={() => {
                                      update({ priority: value });
                                      setPriorityMenuFor(null);
                                    }}
                                    className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-xs transition hover:bg-slate-50 ${(subtask.priority ?? 'normal') === value ? 'bg-slate-50 font-semibold' : ''}`}
                                  >
                                    <svg viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 ${PRIORITY_STYLE[value]}`} fill="none" aria-hidden="true">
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
        {!collapsedSubtasks[subtask.id] && renderSubtasks(subtask.subtasks, taskId, depth + 1)}
      </Fragment>;
    });
  }
  function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = groupName.trim();
    if (!title) return;
    const id = Math.max(0, ...groups.map((group) => group.id)) + 1;
    setGroups((current) => [...current, { id, title, assignee: '', due: '', dueTime: '', priority: 'normal' }]);
    recordActivity(`${copy.addGroup}: ${title}`);
    setExpanded((current) => ({ ...current, [id]: true }));
    setGroupName('');
    setAddingGroup(false);
  }

  return (
    <main dir={direction} className="tk-dashboard-page-content mx-auto min-h-[70vh] w-full max-w-[1760px] space-y-4">
      <section className="overflow-hidden rounded-xl border border-[#dedbe5] bg-[#edeef3] shadow-sm">
        <div className="flex items-center gap-0.5 overflow-x-auto border-b border-[#e8e6ec] bg-white px-3 py-2" role="tablist" aria-label={copy.title}>
          {VIEW_ORDER.map((item) => <button key={item} type="button" role="tab" aria-selected={view === item} onClick={() => setView(item)}
            className={['inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-2 text-xs font-semibold transition', view === item ? 'border-b-2 border-[#39296a] bg-[#f4f0fa] text-[#39296a]' : 'text-slate-500 hover:bg-slate-50'].join(' ')}><ViewIcon view={item} /><span>{viewCopy[item]}</span></button>)}
          <button type="button" disabled className="shrink-0 rounded-md px-3 py-2 text-xs font-semibold text-slate-300">＋ {locale === 'fa' ? 'نمای جدید' : locale === 'ar' ? 'عرض جديد' : locale === 'zh' ? '新视图' : 'View'}</button>
        </div>

        {addingGroup && (
          <form onSubmit={submitGroup} className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-[#faf9fc] px-4 py-3">
            <input autoFocus value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder={copy.groupPlaceholder}
              className="min-w-48 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#7655a6]" />
            <button type="submit" disabled={!groupName.trim()} className="rounded-lg bg-[#39296a] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{copy.save}</button>
            <button type="button" onClick={() => { setAddingGroup(false); setGroupName(''); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">{copy.cancel}</button>
          </form>
        )}


        {view !== 'list' && (
          <div className="min-h-[420px] bg-[#fcfbfd] p-4">
            {view === 'board' && <div className="grid min-w-[720px] grid-cols-3 gap-3">{[{label:copy.filterOpen,items:visibleTasks.filter(t=>!t.completed)},{label:copy.filterDone,items:visibleTasks.filter(t=>t.completed)},{label:copy.filterAll,items:visibleTasks}].map((col,i)=><section key={i} className="rounded-xl border border-slate-200 bg-white p-3"><h3 className="mb-3 text-sm font-semibold">{col.label} <span className="text-slate-400">{formatLocalizedDigits(col.items.length,locale)}</span></h3>{col.items.map(task=><article key={task.id} className="mb-2 rounded-lg border border-slate-200 p-3"><button type="button" onClick={()=>openTaskProgress(task.id)} aria-haspopup="dialog" className="float-end text-slate-400">{task.completed?'✓':'○'}</button><p className="text-xs font-medium">{task.title}</p><p className="mt-2 text-[10px] text-slate-400">{groups.find(g=>g.id===task.groupId)?.title}</p></article>)}</section>)}</div>}
            {view === 'calendar' && <section className="rounded-xl border border-slate-200 bg-white p-3"><div className="mb-3 flex items-center justify-between"><button type="button" onClick={()=>setViewMonth(d=>moveCalendarMonth(d,-1,locale))}>‹</button><h3 className="text-sm font-semibold">{new Intl.DateTimeFormat(locale==='fa'?'fa-IR-u-ca-persian':locale==='ar'?'ar-u-ca-islamic':locale==='zh'?'zh-CN-u-ca-gregory':'en-US-u-ca-gregory',{month:'long',year:'numeric'}).format(viewMonth)}</h3><button type="button" onClick={()=>setViewMonth(d=>moveCalendarMonth(d,1,locale))}>›</button></div><div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-slate-200">{Array.from({length:7},(_,i)=><div key={i} className="bg-slate-50 p-2 text-center text-[10px]">{new Intl.DateTimeFormat(locale,{weekday:'short'}).format(new Date(2024,0,7+i))}</div>)}{(()=>{const days=calendarMonthDays(viewMonth,locale);const leading=(days[0]?.date.getDay()??0);return <>{Array.from({length:leading},(_,i)=><div key={'b'+i} className="min-h-24 bg-white"/>)}{days.map(({date,day})=><div key={localDateValue(date)} className="min-h-24 bg-white p-1"><div className="text-[11px]">{formatLocalizedDigits(day,locale)}</div>{visibleTasks.filter(t=>t.due===localDateValue(date)).map(t=><button key={t.id} onClick={()=>openTaskProgress(t.id)} className="mb-1 block w-full truncate rounded bg-[#f1edf7] p-1 text-start text-[10px] text-[#39296a]">{t.title}</button>)}</div>)}</>;})()}</div><p className="mt-3 text-xs text-slate-400">{locale==='fa'?'کارهای بدون موعد در تقویم روزانه نمایش داده نمی‌شوند.':'Tasks without due dates are not shown on calendar days.'}</p></section>}
            {(view === 'timeline' || view === 'gantt') && <section className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-sm font-semibold">{viewCopy[view]}</h3>{[...visibleTasks].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).map(task=><div key={task.id} className="mb-3 grid grid-cols-[minmax(130px,1fr)_2fr] items-center gap-3 border-b pb-3"><div><p className="text-xs">{task.title}</p><p className="text-[10px] text-slate-400">{task.due?formatDueDate(task.due,locale):(locale==='fa'?'بدون موعد':'Unscheduled')}</p></div><div className="h-3 rounded-full bg-slate-100"><div className={['h-full rounded-full',task.completed?'w-full bg-emerald-500':task.due?'w-2/3 bg-[#7655a6]':'w-1/4 bg-slate-300'].join(' ')}/></div></div>)}<p className="text-[10px] text-slate-400">{locale==='fa'?'نوارها وضعیت انجام را نشان می‌دهند؛ زمان‌بندی دقیق به تاریخ شروع و پایان نیاز دارد.':'Bars show completion state; precise scheduling needs start and end dates.'}</p></section>}
            {view === 'activity' && <section className="rounded-xl border bg-white p-4"><h3 className="mb-3 text-sm font-semibold">{viewCopy.activity}</h3>{activity.length?activity.map(entry=><div key={entry.id} className="mb-3 border-b pb-3"><p className="text-xs">{entry.message}</p><time className="text-[10px] text-slate-400">{new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short'}).format(entry.at)}</time></div>):<p className="py-10 text-center text-xs text-slate-400">{locale==='fa'?'هنوز فعالیتی در این نشست ثبت نشده است.':'No activity recorded in this session yet.'}</p>}</section>}
            {view === 'workload' && <section className="rounded-xl border bg-white p-8 text-center"><h3 className="mb-3 text-sm font-semibold">{viewCopy.workload}</h3><p className="text-xs text-slate-500">{locale==='fa'?'برای محاسبه حجم کار، ابتدا باید مسئول هر کار مشخص شود.':'Assign task owners to calculate workload.'}</p></section>}
            {view === 'mindmap' && <section className="rounded-xl border bg-white p-4"><h3 className="mb-4 text-sm font-semibold">{viewCopy.mindmap}</h3><div className="mb-4 text-center"><span className="inline-block rounded-xl bg-[#39296a] px-5 py-3 text-sm font-bold text-white">{copy.title}</span></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{groups.map(group=><div key={group.id} className="rounded-lg border border-[#dcd5e8] bg-[#f8f6fb] p-3"><p className="mb-2 font-semibold text-[#39296a]">{group.title}</p>{tasks.filter(t=>t.groupId===group.id).map(task=><p key={task.id} className="mb-1 rounded bg-white px-2 py-1.5 text-xs">{task.title}</p>)}</div>)}</div></section>}
            {view === 'table' && <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full min-w-[680px] text-xs"><thead className="bg-slate-50"><tr><th className="p-3 text-start">{copy.name}</th><th className="p-3 text-start">{copy.status}</th><th className="p-3 text-start">{copy.due}</th><th className="p-3 text-start">{copy.priority}</th></tr></thead><tbody>{visibleTasks.map(task=><tr key={task.id} className="border-t"><td className="p-3">{task.title}</td><td className="p-3"><button onClick={()=>openTaskProgress(task.id)} aria-haspopup="dialog">{task.completed?copy.completed:copy.pending}</button></td><td className="p-3">{task.due?formatDueDate(task.due,locale):'—'}</td><td className="p-3">{copy[task.priority]}</td></tr>)}</tbody></table></div>}
            {view === 'map' && <section className="rounded-xl border bg-white p-8 text-center"><div className="mx-auto mb-3 flex h-56 max-w-2xl items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-3xl text-slate-300">⌖</div><p className="text-xs font-semibold">{locale==='fa'?'اطلاعات مکانی ثبت نشده است':'No location data available'}</p><p className="mt-2 text-xs text-slate-400">{locale==='fa'?'برای نمایش کارها روی نقشه باید مکان یا نشانی به هر کار اضافه شود.':'Add a location or address to tasks before plotting them on a map.'}</p></section>}
          </div>
        )}
        {view === 'list' && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="h-11 border-b border-[#e8e6ec] bg-[#fbfafc] text-slate-500">
                <th scope="col" className="w-[58%] px-4 text-start font-medium">
                  <div className="flex items-center gap-3">
                    <span>{copy.name}</span>
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.search}
                      aria-label={copy.search}
                      className="w-72 min-w-[18rem] rounded-md border border-[#cfc5df] bg-[#f7f5fa] px-2.5 py-1.5 text-xs font-normal text-[#35313d] outline-none transition placeholder:text-slate-400 focus:border-[#7655a6] focus:bg-white focus:ring-1 focus:ring-[#7655a6]/20" />
                  </div>
                </th>
                <th scope="col" className="w-[14%] px-3 text-start font-medium">{copy.assignee}</th>
                <th scope="col" className="w-[14%] px-3 text-start font-medium">{copy.due}</th>
                <th scope="col" className="w-[14%] px-3 text-start font-medium">{copy.priority}</th>
              </tr>
            </thead>
            {groups.map((group) => {
                const groupTasks = visibleTasks.filter((task) => task.groupId === group.id);
                const groupItems = tasks.filter((task) => task.groupId === group.id);
                const total = groupItems.length;
                const isGroupCompleted = group.status ? group.status === 'completed' : Boolean(group.completed) || (total > 0 && groupItems.every((task) => task.completed));
                const isExpanded = Boolean(expanded[group.id]);
                if (search.trim() && groupTasks.length === 0) return null;
                return (
                  <tbody key={group.id}>
                    <tr onDragOver={(event) => { if (draggedGroupId !== null || (draggedTaskId !== null && !draggedSubtask)) { event.preventDefault(); const rect = event.currentTarget.getBoundingClientRect(); updateDropTarget(`group-${group.id}`, event.clientY > rect.top + rect.height / 2); } }} onDragLeave={() => setDropTarget((current) => current?.id === `group-${group.id}` ? null : current)} onDrop={(event) => { event.preventDefault(); event.stopPropagation(); setDropTarget(null); if (draggedGroupId !== null) { moveGroup(draggedGroupId, group.id, event.clientY > event.currentTarget.getBoundingClientRect().top + event.currentTarget.getBoundingClientRect().height / 2); return; } const draggedId = Number(event.dataTransfer.getData('text/plain')) || draggedTaskId; if (draggedId && !draggedSubtask) moveTask(draggedId, group.id); }} className={`group h-10 border-b border-[#e9e7ec] bg-white hover:bg-[#fcfbfd] transition-colors duration-150 ${draggedGroupId === group.id ? 'opacity-0' : dropTarget?.id === `group-${group.id}` ? (dropTarget.after ? 'routine-drop-after' : 'routine-drop-before') : ''}`}>
                      <td className="px-3 text-start">
                        <div className="flex items-center gap-2">
                          <button type="button" draggable onDragStart={(event) => { event.stopPropagation(); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-tookepa-group', String(group.id)); setDragPreview(event, event.currentTarget.closest('tr') as HTMLElement); setDraggedGroupId(group.id); setDraggedTaskId(null); setDraggedSubtask(null); }} onDragEnd={() => { setDraggedGroupId(null); setDropTarget(null); }} title={locale === 'fa' ? 'جابجایی گروه' : 'Drag to move group'} aria-label={locale === 'fa' ? 'جابجایی گروه' : 'Move group'} className="routine-drag-handle inline-flex h-6 w-5 shrink-0 cursor-grab items-center justify-center rounded text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing"><svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.2"/><circle cx="11" cy="3" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="13" r="1.2"/><circle cx="11" cy="13" r="1.2"/></svg></button>
                          <button type="button" aria-label={isExpanded ? 'Collapse group' : 'Expand group'} aria-expanded={isExpanded}
                            onClick={() => setExpanded((current) => ({ ...current, [group.id]: !current[group.id] }))}
                            className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-100">
                            <svg viewBox="0 0 12 12" className={['h-3 w-3 transition-transform', isExpanded ? 'rotate-90' : direction === 'rtl' ? 'rotate-180' : ''].join(' ')} fill="currentColor" aria-hidden="true"><path d="M3 1.5 9 6l-6 4.5z" /></svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => openGroupProgress(group.id)}
                            disabled={total === 0}
                            aria-pressed={isGroupCompleted}
                            aria-label={isGroupCompleted ? copy.completed : copy.pending}
                            className={['inline-flex h-5 w-5 items-center justify-center rounded-full border align-middle transition disabled:cursor-not-allowed disabled:opacity-40', isGroupCompleted ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 text-transparent hover:border-[#7655a6]'].join(' ')}
                          >
                            {isGroupCompleted ? '✓' : ''}
                          </button>
                          {editingGroupId === group.id ? (
                            <form className="flex min-w-0 items-center gap-1" onSubmit={(event) => { event.preventDefault(); const title = editingGroupTitle.trim(); if (title) setGroups((current) => current.map((item) => item.id === group.id ? { ...item, title } : item)); setEditingGroupId(null); }}>
                              <input autoFocus value={editingGroupTitle} onChange={(event) => setEditingGroupTitle(event.target.value)} className="min-w-0 rounded border border-[#cfc5df] bg-white px-2 py-1 text-xs outline-none focus:border-[#7655a6]" />
                              <button type="submit" title={copy.save} aria-label={copy.save} className="rounded px-2 py-1 text-xs text-[#39296a]">✓</button>
                              <button type="button" title={copy.cancel} aria-label={copy.cancel} onClick={() => setEditingGroupId(null)} className="rounded px-2 py-1 text-xs text-slate-500">×</button>
                            </form>
                          ) : <span className={isGroupCompleted ? 'font-semibold text-slate-400 line-through' : 'font-semibold text-[#35313d]'}>{group.title}</span>}
                          <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] text-[#7655a6]">{group.title}</span>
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
                          <div className="routine-row-actions ms-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity">
                            <button type="button" title={copy.add} aria-label={copy.add} onClick={() => { setAddingTo(group.id); setTaskName(''); setExpanded((current) => ({ ...current, [group.id]: true })); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700"><svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M10 4v12M4 10h12" /></svg></button>
                            <button type="button" title={copy.rename} aria-label={copy.rename} onClick={() => { setEditingGroupId(group.id); setEditingGroupTitle(group.title); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /><path d="m15 5 4 4" /></svg>
                            </button>
                            <div className="relative">
                              <button type="button" title={copy.changeGroup} aria-label={copy.changeGroup} aria-expanded={categoryMenuFor === `group-${group.id}`}
                                onClick={() => setCategoryMenuFor((current) => current === `group-${group.id}` ? null : `group-${group.id}`)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 5.5h6l1.7 2h7.3v7.8a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2z" /><path d="M2.5 5.5V4.7a1.2 1.2 0 0 1 1.2-1.2h4l1.5 2" /></svg>
                              </button>
                              {categoryMenuFor === `group-${group.id}` && <div className="absolute end-0 top-8 z-30 min-w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                                {groups.filter((option) => option.id !== group.id).map((option) => <button key={option.id} type="button"
                                  onClick={() => { setTasks((current) => current.map((item) => item.groupId === group.id ? { ...item, groupId: option.id } : item)); setCategoryMenuFor(null); }}
                                  className="block w-full rounded px-3 py-2 text-start text-xs text-slate-600 hover:bg-[#f4f0fa]">{option.title}</button>)}
                                {groups.length <= 1 && <span className="block px-3 py-2 text-xs text-slate-400">{locale === 'fa' ? 'گروه دیگری وجود ندارد' : locale === 'ar' ? 'لا توجد مجموعة أخرى' : locale === 'zh' ? '没有其他分组' : 'No other groups'}</span>}
                              </div>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 text-start">
                        {groupAssigneeEditorFor === group.id ? (
                          <input autoFocus value={group.assignee} onChange={(event) => setGroups((current) => current.map((item) => item.id === group.id ? { ...item, assignee: event.target.value } : item))}
                            onBlur={() => setGroupAssigneeEditorFor(null)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === 'Escape') setGroupAssigneeEditorFor(null); }}
                            placeholder={copy.assignee} aria-label={copy.assignee} className="w-full min-w-20 rounded-md border border-[#d9d3e3] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
                        ) : <button type="button" onClick={() => setGroupAssigneeEditorFor(group.id)} aria-label={copy.assignee} title={copy.assignee} className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-100">{group.assignee || <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="7.5" r="3" /><path d="M2.5 19c.6-3.1 2.4-4.8 5.5-4.8s4.9 1.7 5.5 4.8M19 10v8M15 14h8" /></svg>}</button>}
                      </td>
                      <td className="px-3 text-start">
                        <div data-due-calendar className="relative inline-flex items-center gap-1.5">
                          <button type="button" onClick={(event) => { const opening = groupDueEditorFor !== group.id; setCalendarTrigger(opening ? event.currentTarget : null); setCalendarAnchor(parseLocalDate(group.due) ?? new Date()); setGroupDueEditorFor(opening ? group.id : null); }}
                            aria-label={copy.due} aria-expanded={groupDueEditorFor === group.id}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${group.due ? 'text-[#7655a6]' : 'text-slate-400'}`}>
                            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <rect x="3.5" y="5" width="17" height="16" rx="2" />
                              <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
                            </svg>
                          </button>
                          {group.due && <span dir="ltr" className="whitespace-nowrap text-[11px] text-slate-500">{formatDueDate(group.due, locale)}{group.dueTime ? ` · ${formatLocalizedDigits(group.dueTime, locale)}` : ''}</span>}
                          {groupDueEditorFor === group.id && createPortal(
                            <div data-due-calendar className="fixed z-[1000] grid min-w-56 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg" style={{ top: calendarPopupPosition.top, left: calendarPopupPosition.left }}>
                              <div className="grid gap-2">
                                <div className="flex items-center justify-between gap-2">
                                  <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, -1, locale))} aria-label={locale === 'fa' ? 'ماه قبل' : locale === 'ar' ? 'الشهر السابق' : locale === 'zh' ? '上个月' : 'Previous month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">‹</button>
                                  <span className="text-xs font-semibold text-slate-700">
                                    {new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar-u-ca-islamic' : locale === 'zh' ? 'zh-CN-u-ca-gregory' : 'en-US-u-ca-gregory', { year: 'numeric', month: 'long' }).format(calendarAnchor)}
                                  </span>
                                  <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, 1, locale))} aria-label={locale === 'fa' ? 'ماه بعد' : locale === 'ar' ? 'الشهر التالي' : locale === 'zh' ? '下个月' : 'Next month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">›</button>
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
                                        const selected = group.due === value;
                                        return <button key={value} type="button" onClick={() => setGroups((current) => current.map((item) => item.id === group.id ? { ...item, due: value } : item))}
                                          className={`h-7 rounded-md text-[11px] transition hover:bg-[#f1edf7] ${selected ? 'bg-[#39296a] font-semibold text-white hover:bg-[#39296a]' : 'text-slate-700'}`}>{new Intl.NumberFormat(locale, { useGrouping: false }).format(day)}</button>;
                                      })}
                                    </>;
                                  })()}
                                </div>
                                <button type="button" onClick={() => setGroups((current) => current.map((item) => item.id === group.id ? { ...item, due: '', dueTime: '' } : item))} className="justify-self-start text-[10px] text-slate-500 underline">{locale === 'fa' ? 'پاک کردن تاریخ' : locale === 'ar' ? 'مسح التاريخ' : locale === 'zh' ? '清除日期' : 'Clear date'}</button>
                              </div>
                              <div className="grid gap-1 text-[11px] font-medium text-slate-600">
                                  <span>{copy.time}</span>
                                  <div className="flex items-center gap-1.5" dir="ltr">
                                    <select aria-label={locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'الساعة' : locale === 'zh' ? '小时' : 'Hour'}
                                      value={group.dueTime.split(':')[0] ?? ''}
                                      onChange={(event) => setGroups((current) => current.map((item) => {
                                        if (item.id !== group.id) return item;
                                        const minute = item.dueTime.split(':')[1] ?? '00';
                                        return { ...item, dueTime: `${event.target.value}:${minute}` };
                                      }))}
                                      className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-[#7655a6]">
                                      <option value="">{locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'ساعة' : locale === 'zh' ? '小时' : 'Hour'}</option>
                                      {Array.from({ length: 24 }, (_, hour) => <option key={hour} value={String(hour).padStart(2, '0')}>{formatLocalizedDigits(String(hour).padStart(2, '0'), locale)}</option>)}
                                    </select>
                                    <span>:</span>
                                    <select aria-label={locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'الدقيقة' : locale === 'zh' ? '分钟' : 'Minute'}
                                      value={group.dueTime.split(':')[1] ?? ''}
                                      onChange={(event) => setGroups((current) => current.map((item) => {
                                        if (item.id !== group.id) return item;
                                        const hour = item.dueTime.split(':')[0] ?? '00';
                                        return { ...item, dueTime: `${hour}:${event.target.value}` };
                                      }))}
                                      className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-[#7655a6]">
                                      <option value="">{locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'دقيقة' : locale === 'zh' ? '分钟' : 'Minute'}</option>
                                      {Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, '0')}>{formatLocalizedDigits(String(minute).padStart(2, '0'), locale)}</option>)}
                                    </select>
                                  </div>
                                </div>
                                                            <button type="button" onClick={() => setGroupDueEditorFor(null)} className="justify-self-end rounded-md bg-[#39296a] px-3 py-1.5 text-[11px] font-semibold text-white">{copy.save}</button>
                            </div>,
                            document.body,
                          )}
                        </div>
                      </td>
                      <td className="px-3 text-start">
                        <div className="relative inline-flex">
                          <button type="button" onClick={() => setGroupPriorityMenuFor((current) => current === group.id ? null : group.id)} aria-label={`${copy.priority}: ${copy[group.priority]}`} aria-expanded={groupPriorityMenuFor === group.id}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-lg hover:bg-slate-100 ${PRIORITY_STYLE[group.priority]}`}>
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M5 21V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M6 4.5C10 1.5 14 7.5 19 4.5V14.5C14 17.5 10 11.5 6 14.5V4.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                          </button>
                          {groupPriorityMenuFor === group.id && <div role="menu" aria-label={copy.priority} className="absolute end-0 top-full z-30 mt-1 min-w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                            {PRIORITY_OPTIONS.map((value) => <button key={value} type="button" role="menuitemradio" aria-checked={group.priority === value} onClick={() => { setGroups((current) => current.map((item) => item.id === group.id ? { ...item, priority: value } : item)); setGroupPriorityMenuFor(null); }}
                              className="flex w-full items-center gap-2 rounded-md px-3 py-1 text-start text-[11px] hover:bg-slate-50">
                              <svg viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 ${PRIORITY_STYLE[value]}`} fill="none" aria-hidden="true"><path d="M5 21V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M6 4.5C10 1.5 14 7.5 19 4.5V14.5C14 17.5 10 11.5 6 14.5V4.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                              {copy[value]}
                            </button>)}
                          </div>}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && groupTasks.map((task) => (
                      <Fragment key={task.id}>
                      <tr key={task.id} onDragOver={(event) => { if (draggedTaskId !== null || draggedSubtask) { event.preventDefault(); const rect = event.currentTarget.getBoundingClientRect(); updateDropTarget(`task-${task.id}`, event.clientY > rect.top + rect.height / 2); } }} onDragLeave={() => setDropTarget((current) => current?.id === `task-${task.id}` ? null : current)} onDrop={(event) => { event.preventDefault(); event.stopPropagation(); setDropTarget(null); if (draggedSubtask) { moveSubtask(draggedSubtask.taskId, draggedSubtask.subtaskId, task.id); return; } const draggedId = Number(event.dataTransfer.getData('text/plain')) || draggedTaskId; if (draggedId) moveTask(draggedId, group.id, task.id, event.clientY > event.currentTarget.getBoundingClientRect().top + event.currentTarget.getBoundingClientRect().height / 2); }} className={`group h-10 border-b border-[#efedf1] bg-white hover:bg-[#faf9fc] transition-colors duration-150 ${draggedTaskId === task.id ? 'opacity-0' : dropTarget?.id === `task-${task.id}` ? (dropTarget.after ? 'routine-drop-after' : 'routine-drop-before') : ''}`}>
                        <td className="py-1 pe-4 ps-14 text-start">
                          <div className="flex min-w-0 items-center gap-2">
                            <button type="button" draggable onDragStart={(event) => { event.stopPropagation(); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(task.id)); setDragPreview(event, event.currentTarget.closest('tr') as HTMLElement); setDraggedTaskId(task.id); setDraggedSubtask(null); setDraggedGroupId(null); }} onDragEnd={() => { setDraggedTaskId(null); setDropTarget(null); }} title={locale === 'fa' ? 'جابجایی کار' : 'Drag to move task'} aria-label={locale === 'fa' ? 'جابجایی کار' : 'Move task'} className="routine-drag-handle inline-flex h-6 w-5 shrink-0 cursor-grab items-center justify-center rounded text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing">
                              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.2"/><circle cx="11" cy="3" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="13" r="1.2"/><circle cx="11" cy="13" r="1.2"/></svg>
                            </button>
                            {task.subtasks.length > 0 ? (
                              <button type="button" aria-label={collapsedTaskSubtasks[task.id] ? 'Expand task subtasks' : 'Collapse task subtasks'}
                                aria-expanded={!collapsedTaskSubtasks[task.id]}
                                onClick={() => setCollapsedTaskSubtasks((current) => ({ ...current, [task.id]: !current[task.id] }))}
                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100">
                                <svg viewBox="0 0 12 12" className={['h-3 w-3 transition-transform', collapsedTaskSubtasks[task.id] ? (direction === 'rtl' ? 'rotate-180' : '') : 'rotate-90'].join(' ')} fill="currentColor" aria-hidden="true"><path d="M3 1.5 9 6l-6 4.5z" /></svg>
                              </button>
                            ) : (
                              <span aria-hidden="true" className="inline-flex h-5 w-5 shrink-0" />
                            )}
                            <button type="button" onClick={() => openTaskProgress(task.id)} aria-haspopup="dialog"
                              aria-label={task.completed ? copy.completed : copy.pending}
                              className={['inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border align-middle transition', task.completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 text-transparent hover:border-[#7655a6]'].join(' ')}>
                              {task.completed ? '✓' : ''}
                            </button>
                            {editingTaskId === task.id ? (
                              <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={(event) => { event.preventDefault(); const title = editingTaskTitle.trim(); if (title) setTasks((current) => current.map((item) => item.id === task.id ? { ...item, title } : item)); setEditingTaskId(null); }}>
                                <input autoFocus value={editingTaskTitle} onChange={(event) => setEditingTaskTitle(event.target.value)} className="min-w-0 flex-1 rounded border border-[#cfc5df] bg-white px-2 py-1 text-xs outline-none focus:border-[#7655a6]" />
                                <button type="submit" title={copy.save} aria-label={copy.save} className="rounded px-2 py-1 text-xs text-[#39296a]">✓</button>
                                <button type="button" title={copy.cancel} aria-label={copy.cancel} onClick={() => setEditingTaskId(null)} className="rounded px-2 py-1 text-xs text-slate-500">×</button>
                              </form>
                            ) : (
                              <>
                                <span className={['min-w-0 truncate', task.completed ? 'text-[13px] text-slate-400 line-through' : 'text-[13px] font-medium text-[#35313d]'].join(' ')}>{task.title}</span>
                                <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] text-[#7655a6]">{group.title}</span>
                              </>
                            )}
                            <div className="ms-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                              <button type="button" title={copy.addSubtask} aria-label={copy.addSubtask} onClick={() => { setAddingSubtaskFor((current) => current === `task-${task.id}` ? null : `task-${task.id}`); setSubtaskTitle(''); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M10 4v12M4 10h12" /></svg>
                              </button>
                              <button type="button" title={copy.rename} aria-label={copy.rename} onClick={() => { setEditingTaskId(task.id); setEditingTaskTitle(task.title); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /><path d="m15 5 4 4" /></svg>
                              </button>
                              <div className="relative">
                                <button type="button" title={copy.changeGroup} aria-label={copy.changeGroup} aria-expanded={categoryMenuFor === task.id} onClick={() => setCategoryMenuFor((current) => current === task.id ? null : task.id)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 5.5h6l1.7 2h7.3v7.8a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2z" /><path d="M2.5 5.5V4.7a1.2 1.2 0 0 1 1.2-1.2h4l1.5 2" /></svg>
                                </button>
                                {categoryMenuFor === task.id && <div className="absolute end-0 top-8 z-30 min-w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                                  {groups.map((option) => <button key={option.id} type="button" onClick={() => { setTasks((current) => current.map((item) => item.id === task.id ? { ...item, groupId: option.id } : item)); setCategoryMenuFor(null); }} className={['block w-full rounded px-3 py-2 text-start text-xs hover:bg-[#f4f0fa]', option.id === task.groupId ? 'font-semibold text-[#39296a]' : 'text-slate-600'].join(' ')}>{option.title}</button>)}
                                </div>}
                              </div>
                            </div>
                          </div>
                          {addingSubtaskFor === `task-${task.id}` && <form className="ms-10 mt-2 flex max-w-md items-center gap-2" onSubmit={(event) => { event.preventDefault(); const title = subtaskTitle.trim(); if (!title) return; addSubtask(task.id, null, title); setSubtaskTitle(''); setAddingSubtaskFor(null); }}>
                            <input autoFocus value={subtaskTitle} onChange={(event) => setSubtaskTitle(event.target.value)} placeholder={copy.subtaskPlaceholder} className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
                            <button type="submit" disabled={!subtaskTitle.trim()} className="rounded bg-[#39296a] px-2 py-1.5 text-xs text-white disabled:opacity-40">{copy.save}</button>
                            <button type="button" onClick={() => setAddingSubtaskFor(null)} className="text-xs text-slate-500">{copy.cancel}</button>
                          </form>}
                        </td>
                        <td className="px-3 text-start">
                          {assigneeEditorFor === task.id ? (
                            <input autoFocus value={task.assignee} onChange={(event) => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, assignee: event.target.value } : item))}
                              onBlur={() => setAssigneeEditorFor(null)} onKeyDown={(event) => { if (event.key === 'Enter') setAssigneeEditorFor(null); if (event.key === 'Escape') setAssigneeEditorFor(null); }}
                              placeholder={copy.assignee} aria-label={copy.assignee} className="w-full min-w-20 rounded-md border border-[#d9d3e3] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
                          ) : (
                            <button type="button" onClick={() => setAssigneeEditorFor(task.id)} aria-label={copy.assignee} title={copy.assignee}
                              className="max-w-full truncate rounded-md px-2 py-1 text-start text-xs text-slate-400 hover:bg-slate-100">
                              {task.assignee || <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="7.5" r="3" /><path d="M2.5 19c.6-3.1 2.4-4.8 5.5-4.8s4.9 1.7 5.5 4.8M19 10v8M15 14h8" /></svg>}
                            </button>
                          )}
                        </td>
                        <td className="px-3 text-start">
                          <div data-due-calendar className="relative inline-flex items-center gap-1.5">
                            <button type="button" onClick={(event) => { const opening = dueEditorFor !== task.id; setCalendarTrigger(opening ? event.currentTarget : null); setCalendarAnchor(parseLocalDate(task.due) ?? new Date()); setDueEditorFor(opening ? task.id : null); }}
                              aria-label={copy.due} aria-expanded={dueEditorFor === task.id}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${task.due ? 'text-[#7655a6]' : 'text-slate-400'}`}>
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3.5" y="5" width="17" height="16" rx="2" />
                                <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
                              </svg>
                            </button>
                            {task.due && <span dir="ltr" className="whitespace-nowrap text-[11px] text-slate-500">{formatDueDate(task.due, locale)}{task.dueTime ? ` · ${formatLocalizedDigits(task.dueTime, locale)}` : ''}</span>}
                            {dueEditorFor === task.id && createPortal(
                              <div data-due-calendar className="fixed z-[1000] grid min-w-56 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg" style={{ top: calendarPopupPosition.top, left: calendarPopupPosition.left }}>
                                <div className="grid gap-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, -1, locale))} aria-label={locale === 'fa' ? 'ماه قبل' : locale === 'ar' ? 'الشهر السابق' : locale === 'zh' ? '上个月' : 'Previous month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">‹</button>
                                    <span className="text-xs font-semibold text-slate-700">
                                      {new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar-u-ca-islamic' : locale === 'zh' ? 'zh-CN-u-ca-gregory' : 'en-US-u-ca-gregory', { year: 'numeric', month: 'long' }).format(calendarAnchor)}
                                    </span>
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, 1, locale))} aria-label={locale === 'fa' ? 'ماه بعد' : locale === 'ar' ? 'الشهر التالي' : locale === 'zh' ? '下个月' : 'Next month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">›</button>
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
                                        <option value="">{locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'ساعة' : locale === 'zh' ? '小时' : 'Hour'}</option>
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
                                        <option value="">{locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'دقيقة' : locale === 'zh' ? '分钟' : 'Minute'}</option>
                                        {Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, '0')}>{formatLocalizedDigits(String(minute).padStart(2, '0'), locale)}</option>)}
                                      </select>
                                    </div>
                                  </div>
                                                                <button type="button" onClick={() => setDueEditorFor(null)} className="justify-self-end rounded-md bg-[#39296a] px-3 py-1.5 text-[11px] font-semibold text-white">{copy.save}</button>
                              </div>,
                              document.body,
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
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${PRIORITY_STYLE[task.priority]}`}
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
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
                                    <svg viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 ${PRIORITY_STYLE[value]}`} fill="none" aria-hidden="true">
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
                      {!collapsedTaskSubtasks[task.id] && renderSubtasks(task.subtasks, task.id)}
                      </Fragment>
                    ))}
                    {isExpanded && groupTasks.length === 0 && (
                      <tr><td colSpan={4} className="border-b border-slate-100 px-12 py-3 text-start text-xs text-slate-400">{copy.empty}</td></tr>
                    )}
                  </tbody>
                );
            })}
            {visibleTasks.some((task) => task.groupId === null) && (
              <tbody>
                {visibleTasks.filter((task) => task.groupId === null).map((task) => (
                  <Fragment key={task.id}>
                  <tr key={task.id} onDragOver={(event) => { if (draggedTaskId !== null || draggedSubtask) { event.preventDefault(); const rect = event.currentTarget.getBoundingClientRect(); updateDropTarget(`task-${task.id}`, event.clientY > rect.top + rect.height / 2); } }} onDragLeave={() => setDropTarget((current) => current?.id === `task-${task.id}` ? null : current)} onDrop={(event) => { event.preventDefault(); event.stopPropagation(); setDropTarget(null); if (draggedSubtask) { moveSubtask(draggedSubtask.taskId, draggedSubtask.subtaskId, task.id); return; } const draggedId = Number(event.dataTransfer.getData('text/plain')) || draggedTaskId; if (draggedId) moveTask(draggedId, null, task.id, event.clientY > event.currentTarget.getBoundingClientRect().top + event.currentTarget.getBoundingClientRect().height / 2); }} className={`group h-10 border-b border-[#e9e7ec] bg-white hover:bg-[#fcfbfd] transition-colors duration-150 ${draggedTaskId === task.id ? 'opacity-0' : dropTarget?.id === `task-${task.id}` ? (dropTarget.after ? 'routine-drop-after' : 'routine-drop-before') : ''}`}>
                        <td className="px-3 text-start">
                          <div className="flex min-w-0 items-center gap-2">
                            <button type="button" draggable onDragStart={(event) => { event.stopPropagation(); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(task.id)); setDragPreview(event, event.currentTarget.closest('tr') as HTMLElement); setDraggedTaskId(task.id); setDraggedSubtask(null); setDraggedGroupId(null); }} onDragEnd={() => { setDraggedTaskId(null); setDropTarget(null); }} title={locale === 'fa' ? 'جابجایی کار' : 'Drag to move task'} aria-label={locale === 'fa' ? 'جابجایی کار' : 'Move task'} className="routine-drag-handle inline-flex h-6 w-5 shrink-0 cursor-grab items-center justify-center rounded text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing">
                              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.2"/><circle cx="11" cy="3" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="13" r="1.2"/><circle cx="11" cy="13" r="1.2"/></svg>
                            </button>
                            {task.subtasks.length > 0 ? (
                              <button type="button" aria-label={collapsedTaskSubtasks[task.id] ? 'Expand task subtasks' : 'Collapse task subtasks'}
                                aria-expanded={!collapsedTaskSubtasks[task.id]}
                                onClick={() => setCollapsedTaskSubtasks((current) => ({ ...current, [task.id]: !current[task.id] }))}
                                className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-100">
                                <svg viewBox="0 0 12 12" className={['h-3 w-3 transition-transform', collapsedTaskSubtasks[task.id] ? (direction === 'rtl' ? 'rotate-180' : '') : 'rotate-90'].join(' ')} fill="currentColor" aria-hidden="true"><path d="M3 1.5 9 6l-6 4.5z" /></svg>
                              </button>
                            ) : (
                              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0" />
                            )}
                            <button type="button" onClick={() => openTaskProgress(task.id)} aria-haspopup="dialog"
                              aria-label={task.completed ? copy.completed : copy.pending}
                              className={['inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border align-middle transition', task.completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 text-transparent hover:border-[#7655a6]'].join(' ')}>
                              {task.completed ? '✓' : ''}
                            </button>
                            {editingTaskId === task.id ? (
                              <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={(event) => { event.preventDefault(); const title = editingTaskTitle.trim(); if (title) setTasks((current) => current.map((item) => item.id === task.id ? { ...item, title } : item)); setEditingTaskId(null); }}>
                                <input autoFocus value={editingTaskTitle} onChange={(event) => setEditingTaskTitle(event.target.value)} className="min-w-0 flex-1 rounded border border-[#cfc5df] bg-white px-2 py-1 text-xs outline-none focus:border-[#7655a6]" />
                                <button type="submit" title={copy.save} aria-label={copy.save} className="rounded px-2 py-1 text-xs text-[#39296a]">✓</button>
                                <button type="button" title={copy.cancel} aria-label={copy.cancel} onClick={() => setEditingTaskId(null)} className="rounded px-2 py-1 text-xs text-slate-500">×</button>
                              </form>
                            ) : (
                              <>
                                <span className={['min-w-0 truncate', task.completed ? 'text-[13px] text-slate-400 line-through' : 'font-semibold text-[#35313d]'].join(' ')}>{task.title}</span>
                                
                              </>
                            )}
                            <div className="ms-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                              <button type="button" title={copy.addSubtask} aria-label={copy.addSubtask} onClick={() => { setAddingSubtaskFor((current) => current === `task-${task.id}` ? null : `task-${task.id}`); setSubtaskTitle(''); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M10 4v12M4 10h12" /></svg>
                              </button>
                              <button type="button" title={copy.rename} aria-label={copy.rename} onClick={() => { setEditingTaskId(task.id); setEditingTaskTitle(task.title); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /><path d="m15 5 4 4" /></svg>
                              </button>
                              <div className="relative">
                                <button type="button" title={copy.changeGroup} aria-label={copy.changeGroup} aria-expanded={categoryMenuFor === task.id} onClick={() => setCategoryMenuFor((current) => current === task.id ? null : task.id)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-[#f7f5fa] hover:text-slate-700">
                                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 5.5h6l1.7 2h7.3v7.8a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2z" /><path d="M2.5 5.5V4.7a1.2 1.2 0 0 1 1.2-1.2h4l1.5 2" /></svg>
                                </button>
                                {categoryMenuFor === task.id && <div className="absolute end-0 top-8 z-30 min-w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                                  {groups.map((option) => <button key={option.id} type="button" onClick={() => { setTasks((current) => current.map((item) => item.id === task.id ? { ...item, groupId: option.id } : item)); setCategoryMenuFor(null); }} className={['block w-full rounded px-3 py-2 text-start text-xs hover:bg-[#f4f0fa]', option.id === task.groupId ? 'font-semibold text-[#39296a]' : 'text-slate-600'].join(' ')}>{option.title}</button>)}
                                </div>}
                              </div>
                            </div>
                          </div>
                          {addingSubtaskFor === `task-${task.id}` && <form className="ms-10 mt-2 flex max-w-md items-center gap-2" onSubmit={(event) => { event.preventDefault(); const title = subtaskTitle.trim(); if (!title) return; addSubtask(task.id, null, title); setSubtaskTitle(''); setAddingSubtaskFor(null); }}>
                            <input autoFocus value={subtaskTitle} onChange={(event) => setSubtaskTitle(event.target.value)} placeholder={copy.subtaskPlaceholder} className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
                            <button type="submit" disabled={!subtaskTitle.trim()} className="rounded bg-[#39296a] px-2 py-1.5 text-xs text-white disabled:opacity-40">{copy.save}</button>
                            <button type="button" onClick={() => setAddingSubtaskFor(null)} className="text-xs text-slate-500">{copy.cancel}</button>
                          </form>}
                        </td>
                        <td className="px-3 text-start">
                          {assigneeEditorFor === task.id ? (
                            <input autoFocus value={task.assignee} onChange={(event) => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, assignee: event.target.value } : item))}
                              onBlur={() => setAssigneeEditorFor(null)} onKeyDown={(event) => { if (event.key === 'Enter') setAssigneeEditorFor(null); if (event.key === 'Escape') setAssigneeEditorFor(null); }}
                              placeholder={copy.assignee} aria-label={copy.assignee} className="w-full min-w-20 rounded-md border border-[#d9d3e3] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#7655a6]" />
                          ) : (
                            <button type="button" onClick={() => setAssigneeEditorFor(task.id)} aria-label={copy.assignee} title={copy.assignee}
                              className="max-w-full truncate rounded-md px-2 py-1 text-start text-xs text-slate-400 hover:bg-slate-100">
                              {task.assignee || <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="7.5" r="3" /><path d="M2.5 19c.6-3.1 2.4-4.8 5.5-4.8s4.9 1.7 5.5 4.8M19 10v8M15 14h8" /></svg>}
                            </button>
                          )}
                        </td>
                        <td className="px-3 text-start">
                          <div data-due-calendar className="relative inline-flex items-center gap-1.5">
                            <button type="button" onClick={(event) => { const opening = dueEditorFor !== task.id; setCalendarTrigger(opening ? event.currentTarget : null); setCalendarAnchor(parseLocalDate(task.due) ?? new Date()); setDueEditorFor(opening ? task.id : null); }}
                              aria-label={copy.due} aria-expanded={dueEditorFor === task.id}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${task.due ? 'text-[#7655a6]' : 'text-slate-400'}`}>
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3.5" y="5" width="17" height="16" rx="2" />
                                <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
                              </svg>
                            </button>
                            {task.due && <span dir="ltr" className="whitespace-nowrap text-[11px] text-slate-500">{formatDueDate(task.due, locale)}{task.dueTime ? ` · ${formatLocalizedDigits(task.dueTime, locale)}` : ''}</span>}
                            {dueEditorFor === task.id && createPortal(
                              <div data-due-calendar className="fixed z-[1000] grid min-w-56 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg" style={{ top: calendarPopupPosition.top, left: calendarPopupPosition.left }}>
                                <div className="grid gap-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, -1, locale))} aria-label={locale === 'fa' ? 'ماه قبل' : locale === 'ar' ? 'الشهر السابق' : locale === 'zh' ? '上个月' : 'Previous month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">‹</button>
                                    <span className="text-xs font-semibold text-slate-700">
                                      {new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'ar' ? 'ar-u-ca-islamic' : locale === 'zh' ? 'zh-CN-u-ca-gregory' : 'en-US-u-ca-gregory', { year: 'numeric', month: 'long' }).format(calendarAnchor)}
                                    </span>
                                    <button type="button" onClick={() => setCalendarAnchor((current) => moveCalendarMonth(current, 1, locale))} aria-label={locale === 'fa' ? 'ماه بعد' : locale === 'ar' ? 'الشهر التالي' : locale === 'zh' ? '下个月' : 'Next month'} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">›</button>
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
                                        <option value="">{locale === 'fa' ? 'ساعت' : locale === 'ar' ? 'ساعة' : locale === 'zh' ? '小时' : 'Hour'}</option>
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
                                        <option value="">{locale === 'fa' ? 'دقیقه' : locale === 'ar' ? 'دقيقة' : locale === 'zh' ? '分钟' : 'Minute'}</option>
                                        {Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, '0')}>{formatLocalizedDigits(String(minute).padStart(2, '0'), locale)}</option>)}
                                      </select>
                                    </div>
                                  </div>
                                                                <button type="button" onClick={() => setDueEditorFor(null)} className="justify-self-end rounded-md bg-[#39296a] px-3 py-1.5 text-[11px] font-semibold text-white">{copy.save}</button>
                              </div>,
                              document.body,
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
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6] ${PRIORITY_STYLE[task.priority]}`}
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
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
                                    <svg viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 ${PRIORITY_STYLE[value]}`} fill="none" aria-hidden="true">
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
                  {!collapsedTaskSubtasks[task.id] && renderSubtasks(task.subtasks, task.id)}
                  </Fragment>
                ))}
              </tbody>
            )}
            <tbody>
              <tr className="border-t border-slate-200 bg-[#faf9fc]">
                <td className="w-[58%] px-3 py-2 text-start">
                  {addingTo !== null ? (
                    <form onSubmit={submitTask} className="flex w-full min-w-0 items-center gap-2">
                      <input autoFocus value={taskName} onChange={(event) => setTaskName(event.target.value)} placeholder={copy.placeholder} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#7655a6]" />
                      <button type="submit" disabled={!taskName.trim()} className="shrink-0 rounded-lg bg-[#39296a] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{copy.save}</button>
                      <button type="button" onClick={() => { setAddingTo(null); setTaskName(''); }} className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">{copy.cancel}</button>
                    </form>
                  ) : (
                    <button type="button" onClick={() => { setAddingTo('unassigned'); setTaskName(''); }} className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-[#7655a6] transition hover:bg-[#f1edf7]">
                      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>{copy.add}
                    </button>
                  )}
                </td>
                <td /><td /><td />
              </tr>
            </tbody>
          </table>
        </div>
        )}
      </section>

      {progressTarget && typeof document !== 'undefined' && createPortal(
        <div className={['fixed inset-0 z-[1100] flex min-h-[100dvh] w-screen items-center justify-center bg-black/45 p-4 backdrop-blur-sm', isProgressDialogClosing ? 'tk-modal-is-closing' : 'tk-modal-is-opening'].join(' ')} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeProgressDialog(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="task-progress-title" dir={direction} onAnimationEnd={() => { if (isProgressDialogClosing) { setProgressTarget(null); setIsProgressDialogClosing(false); } }} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="task-progress-title" className="text-base font-bold text-[#39296a]">{locale === 'fa' ? 'ثبت پیشرفت کار' : locale === 'ar' ? 'تحديث تقدم المهمة' : locale === 'zh' ? '更新任务进度' : 'Update task progress'}</h2>
                <p className="mt-1 truncate text-xs text-slate-500">{progressTarget.title}</p>
              </div>
              <button type="button" onClick={closeProgressDialog} aria-label={copy.cancel} className="rounded-lg px-2 py-1 text-lg text-slate-400 hover:bg-slate-100">×</button>
            </div>
            <div className="grid gap-4">
              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                {locale === 'fa' ? 'وضعیت انجام کار' : locale === 'ar' ? 'حالة المهمة' : locale === 'zh' ? '任务状态' : 'Task status'}
                <select value={progressStatus} onChange={(event) => setProgressStatus(event.target.value as WorkStatus)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#7655a6]">
                  <option value="notStarted">{locale === 'fa' ? 'شروع کار' : locale === 'ar' ? 'لم يبدأ' : locale === 'zh' ? '尚未开始' : 'Not started'}</option>
                  <option value="inProgress">{locale === 'fa' ? 'در حال انجام' : locale === 'ar' ? 'قيد التنفيذ' : locale === 'zh' ? '进行中' : 'In progress'}</option>
                  <option value="waiting">{locale === 'fa' ? 'در انتظار' : locale === 'ar' ? 'قيد الانتظار' : locale === 'zh' ? '等待中' : 'Waiting'}</option>
                  <option value="paused">{locale === 'fa' ? 'متوقف‌شده' : locale === 'ar' ? 'متوقف مؤقتًا' : locale === 'zh' ? '已暂停' : 'Paused'}</option>
                  <option value="completed">{locale === 'fa' ? 'پایان کار' : locale === 'ar' ? 'مكتملة' : locale === 'zh' ? '已完成' : 'Completed'}</option>
                  <option value="cancelled">{locale === 'fa' ? 'انصراف از انجام کار' : locale === 'ar' ? 'إلغاء المهمة' : locale === 'zh' ? '取消任务' : 'Cancelled'}</option>
                </select>
              </label>
              {progressStatus === 'completed' && (
                <label className="grid gap-2 text-xs font-semibold text-slate-700">
                  {locale === 'fa' ? 'از ۲۰ به عملکرد خودت چند می‌دهی؟' : locale === 'ar' ? 'ما تقييمك لأدائك من 20؟' : locale === 'zh' ? '你给自己的表现打几分（满分20）？' : 'How would you rate your performance out of 20?'}
                  <div className="flex items-center gap-3">
                    <input type="range" min="0" max="20" step="1" value={progressScore === '' ? 0 : Number(progressScore)} onChange={(event) => setProgressScore(event.target.value)} className="min-w-0 flex-1 accent-[#39296a]" />
                    <input type="number" min="0" max="20" step="1" value={progressScore} onChange={(event) => setProgressScore(event.target.value)} placeholder={locale === 'fa' ? '۰ تا ۲۰' : locale === 'ar' ? '٠ إلى ٢٠' : locale === 'zh' ? '0 到 20' : '0–20'} className="w-20 rounded-lg border border-slate-300 px-2 py-2 text-center text-sm tabular-nums outline-none focus:border-[#7655a6]" />
                  </div>
                  <span className="font-normal text-slate-400">{locale === 'fa' ? 'ثبت نمره اختیاری است.' : 'Rating is optional.'}</span>
                </label>
              )}
              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                {locale === 'fa' ? 'گزارش یا توضیحات' : locale === 'ar' ? 'التقرير أو التعليقات' : locale === 'zh' ? '报告或备注' : 'Report or comments'}
                <textarea value={progressReport} onChange={(event) => setProgressReport(event.target.value)} rows={4} placeholder={locale === 'fa' ? 'نتیجه، توضیحات یا موانع انجام کار را بنویسید...' : locale === 'ar' ? 'اكتب النتيجة أو التفاصيل أو العوائق...' : locale === 'zh' ? '填写结果、说明或遇到的障碍...' : 'Add results, notes, or blockers...'} className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#7655a6]" />
              </label>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button type="button" onClick={closeProgressDialog} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">{copy.cancel}</button>
              <button type="button" onClick={saveTaskProgress} disabled={progressStatus === 'completed' && progressScore.trim() !== '' && (!Number.isInteger(Number(progressScore)) || Number(progressScore) < 0 || Number(progressScore) > 20)} className="rounded-lg bg-[#39296a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2f215a] disabled:cursor-not-allowed disabled:opacity-40">{copy.save}</button>
            </div>
          </section>
        </div>,
        document.body,
      )}
    
      <style jsx global>{`
        .routine-drop-before > td,
        .routine-drop-after > td {
          position: relative;
        }
        .routine-drop-before > td::before,
        .routine-drop-after > td::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          border-color: #7655a6;
          border-style: dashed;
          border-width: 0;
          opacity: 0;
          pointer-events: none;
          transition: opacity 140ms ease;
        }
        .routine-drop-before > td::before {
          top: 0;
          border-top-width: 2px;
        }
        .routine-drop-after > td::after {
          bottom: 0;
          border-bottom-width: 2px;
        }
        li.routine-drop-before,
        li.routine-drop-after {
          position: relative;
        }
        li.routine-drop-before::before,
        li.routine-drop-after::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          border-color: #7655a6;
          border-style: dashed;
          border-width: 0;
          pointer-events: none;
          opacity: 1;
        }
        li.routine-drop-before::before {
          top: 0;
          border-top-width: 2px;
        }
        li.routine-drop-after::after {
          bottom: 0;
          border-bottom-width: 2px;
        }
        .routine-drop-before > td::before,
        .routine-drop-after > td::after {
          opacity: 1;
        }
      `}</style>
    </main>
  );
}
