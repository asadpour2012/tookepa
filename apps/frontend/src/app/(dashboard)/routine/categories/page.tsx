'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import {
  getDefaultRoutineCategories,
  readRoutineCategories,
  writeRoutineCategories,
  type RoutineCategory,
  type RoutineCategoryIcon,
  type RoutineLocale,
} from '@/lib/routine-categories';
import { ROUTINE_TASKS_STORAGE_KEY } from '@/lib/routine-tasks';

const COPY = {
  fa: {
    edit: 'ویرایش', remove: 'حذف', create: 'ایجاد دسته‌بندی جدید', name: 'عنوان دسته‌بندی', icon: 'آیکون',
    save: 'ثبت دسته‌بندی', cancel: 'انصراف', placeholder: 'نام دسته‌بندی را وارد کن...',
    invalid: 'عنوان دسته‌بندی را وارد کن.', empty: 'هنوز دسته‌بندی‌ای ثبت نشده است.',
    icons: { book: 'آموزش', heart: 'سلامتی', game: 'سرگرمی', graduation: 'درس', user: 'شخصی', family: 'خانواده', worship: 'عبادت', community: 'اجتماعی', folder: 'عمومی' },
  },
  en: {
    edit: 'Edit', remove: 'Delete', create: 'Create new category', name: 'Category name', icon: 'Icon',
    save: 'Save category', cancel: 'Cancel', placeholder: 'Enter a category name...',
    invalid: 'Enter a category name.', empty: 'No categories have been added yet.',
    icons: { book: 'Learning', heart: 'Health', game: 'Entertainment', graduation: 'Studies', user: 'Personal', family: 'Family', worship: 'Worship', community: 'Social', folder: 'General' },
  },
  ar: {
    edit: 'تعديل', remove: 'حذف', create: 'إنشاء تصنيف جديد', name: 'اسم التصنيف', icon: 'الأيقونة',
    save: 'حفظ التصنيف', cancel: 'إلغاء', placeholder: 'أدخل اسم التصنيف...',
    invalid: 'يرجى إدخال اسم التصنيف.', empty: 'لم تتم إضافة أي تصنيفات بعد.',
    icons: { book: 'التعلّم', heart: 'الصحة', game: 'الترفيه', graduation: 'الدراسة', user: 'شخصي', family: 'العائلة', worship: 'العبادة', community: 'اجتماعي', folder: 'عام' },
  },
  zh: {
    edit: '编辑', remove: '删除', create: '创建新分类', name: '分类名称', icon: '图标',
    save: '保存分类', cancel: '取消', placeholder: '输入分类名称...',
    invalid: '请输入分类名称。', empty: '尚未添加分类。',
    icons: { book: '学习', heart: '健康', game: '娱乐', graduation: '课程', user: '个人', family: '家庭', worship: '礼拜', community: '社交', folder: '通用' },
  },
} as const;

const ICONS: RoutineCategoryIcon[] = ['book', 'heart', 'game', 'graduation', 'user', 'family', 'worship', 'community', 'folder'];

function CategoryGlyph({ icon, className = 'h-6 w-6' }: { icon: RoutineCategoryIcon; className?: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<RoutineCategoryIcon, ReactNode> = {
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8M8 10h7" /></>,
    heart: <><path d="M20.8 8.8c0 5.2-8.8 10.2-8.8 10.2S3.2 14 3.2 8.8A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8.8 2.3Z" /><path d="M3 12h4l2-3 3 6 2-3h7" /></>,
    game: <><path d="M6.5 8h11a4.5 4.5 0 0 1 4.3 5.8l-1 3.1a2 2 0 0 1-3.2.9L14.5 14h-5l-3.1 3.8a2 2 0 0 1-3.2-.9l-1-3.1A4.5 4.5 0 0 1 6.5 8Z" /><path d="M7 10.5v4M5 12.5h4M16.5 11.5h.01M18.5 13.5h.01" /></>,
    graduation: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3.5 3 8.5 3 12 0v-5M22 9v6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    family: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 14a5 5 0 0 1 6.5 4.8" /></>,
    worship: <><path d="M4 20h16M6 20V9l6-5 6 5v11M9 20v-6h6v6" /><path d="M12 2v2M3 7l2 1M21 7l-2 1" /></>,
    community: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2 20a6 6 0 0 1 12 0M14 15a5 5 0 0 1 8 4" /><path d="M12 3v2M11 4h2" /></>,
    folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M3 9h18" /></>,
  };
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...common}>{paths[icon]}</svg>;
}

export default function RoutineCategoriesPage() {
  const { locale: rawLocale, direction } = useLocale();
  const locale: RoutineLocale = rawLocale === 'en' || rawLocale === 'ar' || rawLocale === 'zh' ? rawLocale : 'fa';
  const copy = COPY[locale];
  const [categories, setCategories] = useState<RoutineCategory[]>(() => getDefaultRoutineCategories(locale));
  const [hydrated, setHydrated] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isModalClosing, setIsModalClosing] = useState(false);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState<RoutineCategoryIcon>('folder');
  const [error, setError] = useState(false);
  const [taskSnapshot, setTaskSnapshot] = useState<Array<{ groupId: number | null; completed: boolean; due: string }>>([]);
  useEffect(() => {
    function readTaskSnapshot() {
      try {
        const stored = window.localStorage.getItem(ROUTINE_TASKS_STORAGE_KEY);
        const parsed: unknown = stored ? JSON.parse(stored) : [];
        setTaskSnapshot(Array.isArray(parsed) ? parsed.filter((task): task is { groupId: number | null; completed: boolean; due: string } =>
          Boolean(task) && typeof task === 'object' &&
          (typeof (task as { groupId?: unknown }).groupId === 'number' || (task as { groupId?: unknown }).groupId === null) &&
          typeof (task as { completed?: unknown }).completed === 'boolean' &&
          typeof (task as { due?: unknown }).due === 'string',
        ) : []);
      } catch {
        setTaskSnapshot([]);
      }
    }
    readTaskSnapshot();
    window.addEventListener('storage', readTaskSnapshot);
    window.addEventListener('focus', readTaskSnapshot);
    return () => {
      window.removeEventListener('storage', readTaskSnapshot);
      window.removeEventListener('focus', readTaskSnapshot);
    };
  }, []);
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  // Temporary random sample values for chart layout preview; not saved as real task data.
  const chartData = categories.map((category) => ({
    id: category.id,
    label: category.titles[locale],
    completed: Math.floor(Math.random() * 18) + 3,
    overdue: Math.floor(Math.random() * 10) + 1,
  }));
  const chartMax = Math.max(1, ...chartData.flatMap((item) => [item.completed, item.overdue]));

  useEffect(() => {
    setCategories(readRoutineCategories(locale));
    setHydrated(true);
  }, [locale]);

  useEffect(() => {
    if (hydrated) writeRoutineCategories(categories);
  }, [categories, hydrated]);

  function closeCategoryModal() {
    if (isModalClosing) return;
    setIsModalClosing(true);
    window.setTimeout(() => {
      setEditingId(null);
      setIsCreating(false);
      setTitle('');
      setError(false);
      setIsModalClosing(false);
    }, 520);
  }

  useEffect(() => {
    if (!isCreating && editingId === null) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeCategoryModal();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isCreating, editingId, isModalClosing]);

  function startCreate() {
    setIsModalClosing(false);
    setEditingId(null);
    setIsCreating(true);
    setTitle('');
    setIcon('folder');
    setError(false);
  }

  function startEdit(category: RoutineCategory) {
    setIsModalClosing(false);
    setOpenMenuId(null);
    setEditingId(category.id);
    setIsCreating(false);
    setTitle(category.titles[locale]);
    setIcon(category.icon);
    setError(false);
  }

  function deleteCategory(categoryId: number) {
    setCategories((current) => current.filter((category) => category.id !== categoryId));
    setOpenMenuId(null);
  }

  function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = title.trim();
    if (!value) {
      setError(true);
      return;
    }
    if (editingId !== null) {
      setCategories((current) => current.map((category) => category.id === editingId
        ? { ...category, titles: { ...category.titles, [locale]: value }, icon }
        : category));
    } else {
      const nextId = Math.max(0, ...categories.map((category) => category.id)) + 1;
      setCategories((current) => [...current, {
        id: nextId,
        icon,
        titles: { fa: value, en: value, ar: value, zh: value },
      }]);
    }
    closeCategoryModal();
  }

  return (
    <main dir={direction} style={{ backgroundColor: "#ffffff" }} className="tk-dashboard-page-content tk-routine-categories-page min-h-[70vh] w-full p-3 sm:p-4 lg:p-5">
      <div className="mx-auto max-w-[1200px] space-y-4 p-2 sm:p-3">
        <aside className="rounded-[var(--tk-section-radius)] border border-[#d8cce9] bg-[#f1edf7] p-4 text-[#39296a] sm:p-5 max-[640px]:rounded-[var(--tk-section-radius-mobile)]">
          <h1 className="flex items-center gap-2 text-base font-bold sm:text-lg">
            <CategoryGlyph icon="folder" className="h-5 w-5 shrink-0" />
            {locale === 'fa' ? 'چرا دسته‌بندی کنیم؟' : locale === 'ar' ? 'لماذا نستخدم التصنيفات؟' : locale === 'zh' ? '为什么要分类？' : 'Why use categories?'}
          </h1>
          <p className="mt-2 text-sm leading-7 text-[#51436d]">
            {locale === 'fa'
              ? 'دسته‌بندی کمک می‌کند تا کارها را منظم‌تر ببینید، بهتر اولویت‌بندی کنید و پیشرفت هر بخش را جداگانه تحلیل و دنبال کنید. به‌طور مثال، دانش‌آموزان و دانشجویان می‌توانند درس‌های خود را، کسب‌وکارها می‌توانند دپارتمان‌های خود را دسته‌بندی کنند و حتی می‌توانید به‌صورت شخصی نیز دسته‌بندی‌های مختلفی برای خود ایجاد کنید.'
              : locale === 'ar'
                ? 'تساعدك التصنيفات على تنظيم المهام وتحديد أولوياتها وتحليل التقدم في كل مجال ومتابعته بشكل منفصل. فمثلًا، يمكن للطلاب تصنيف موادهم الدراسية، ويمكن للشركات تصنيف أقسامها، كما يمكنك إنشاء تصنيفات شخصية متنوعة.'
                : locale === 'zh'
                  ? '分类可以帮助你更有条理地查看任务、安排优先级，并分别分析和跟踪各领域的进展。例如，学生可以为自己的课程分类，企业可以为各部门分类，你也可以创建不同的个人分类。'
                  : 'Categories help you organize tasks, set priorities, and separately analyze and track progress in each area. For example, school and university students can categorize their courses, businesses can categorize their departments, and you can also create different personal categories.'}
          </p>
        </aside>
        {typeof document !== 'undefined' && (isCreating || editingId !== null) ? createPortal(
          <div
            className={isModalClosing ? 'tk-modal-is-closing fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm' : 'tk-modal-is-opening fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm'}
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeCategoryModal();
            }}
          >
            <form onSubmit={saveCategory} role="dialog" aria-modal="true" aria-labelledby="routine-category-dialog-title" className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#dcd5e8] bg-white p-5 shadow-2xl sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 id="routine-category-dialog-title" className="text-base font-bold text-[#39296a]">{isCreating ? copy.create : copy.edit}</h2>
                <button type="button" onClick={closeCategoryModal} disabled={isModalClosing} aria-label={copy.cancel} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
                </button>
              </div>
              <div>
                <label htmlFor="routine-category-title" className="mb-2 block text-xs font-semibold text-slate-700">{copy.name}</label>
                <input id="routine-category-title" autoFocus value={title} onChange={(event) => { setTitle(event.target.value); setError(false); }} placeholder={copy.placeholder} aria-invalid={error}
                  className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:ring-2 focus:ring-[#7655a6]/15 ${error ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-[#7655a6]'}`} />
                {error && <p role="alert" className="mt-1.5 text-xs text-red-600">{copy.invalid}</p>}
              </div>
              <div className="mt-5">
                <p className="mb-3 block text-xs font-semibold text-slate-700">{copy.icon}</p>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                  {ICONS.map((option) => (
                    <button key={option} type="button" onClick={() => setIcon(option)} aria-label={copy.icons[option]} title={copy.icons[option]} aria-pressed={icon === option} disabled={isModalClosing}
                      className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border p-2 transition ${icon === option ? 'border-[#7655a6] bg-[#f1edf7] text-[#39296a] ring-2 ring-[#7655a6]/15' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50'}`}>
                      <CategoryGlyph icon={option} className="h-5 w-5" />
                      <span className="max-w-full truncate text-[10px]">{copy.icons[option]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={closeCategoryModal} disabled={isModalClosing} className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">{copy.cancel}</button>
                <button type="submit" disabled={isModalClosing} className="rounded-xl bg-[#39296a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4b367f] disabled:opacity-60">{copy.save}</button>
              </div>
            </form>
          </div>,
          document.body,
        ) : null}

        ) : null}

        <section className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-3">
          <button type="button" onClick={startCreate} className="mb-3 flex w-full max-w-md items-center justify-center gap-2 rounded-xl border border-[#7655a6] bg-[#f1edf7] px-4 py-3 text-sm font-semibold text-[#39296a] transition hover:bg-[#e9e2f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            {copy.create}
          </button>
          {categories.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{copy.empty}</p>
          ) : (
            <div className="grid max-w-md grid-cols-1 gap-2">
              {categories.map((category) => (
                <article key={category.id} className="relative flex min-h-[52px] items-center gap-2 rounded-xl border border-[#ded8e8] bg-white px-2.5 py-1.5 shadow-sm transition hover:border-[#c8bddb]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f1edf7] text-[#5b477b]">
                    <CategoryGlyph icon={category.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[#35313d]">{category.titles[locale]}</h3>
                  </div>
                  <button type="button" onClick={() => setOpenMenuId((current) => current === category.id ? null : category.id)} aria-label={locale === 'fa' ? 'گزینه‌های دسته‌بندی' : locale === 'ar' ? 'خيارات التصنيف' : locale === 'zh' ? '分类选项' : 'Category options'} aria-haspopup="menu" aria-expanded={openMenuId === category.id} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#f1edf7] hover:text-[#39296a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7655a6]">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
                  </button>
                  {openMenuId === category.id && (
                    <div role="menu" className="absolute end-2 top-10 z-20 min-w-28 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                      <button type="button" role="menuitem" onClick={() => startEdit(category)} className="flex w-full items-center rounded-md px-3 py-2 text-start text-xs text-slate-700 hover:bg-[#f1edf7] hover:text-[#39296a]">{copy.edit}</button>
                      <button type="button" role="menuitem" onClick={() => deleteCategory(category.id)} className="flex w-full items-center rounded-md px-3 py-2 text-start text-xs text-red-600 hover:bg-red-50">{copy.remove}</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
          </div>
          <section className="min-w-0 rounded-2xl border border-[#ded8e8] bg-white p-4 shadow-sm" aria-label={locale === 'fa' ? 'نمودار وضعیت کارها بر اساس دسته‌بندی' : locale === 'ar' ? 'مخطط حالة المهام حسب التصنيف' : locale === 'zh' ? '按分类显示任务状态的图表' : 'Task status by category chart'}>
            <h2 className="mb-4 text-center text-sm font-bold text-[#39296a]">
              {locale === 'fa' ? 'وضعیت کارها در هر دسته‌بندی' : locale === 'ar' ? 'حالة المهام في كل تصنيف' : locale === 'zh' ? '各分类的任务状态' : 'Task status by category'}
            </h2>
            <div className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#3985d6]" />{locale === 'fa' ? 'انجام‌شده' : locale === 'ar' ? 'مكتملة' : locale === 'zh' ? '已完成' : 'Completed'}</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#d94b55]" />{locale === 'fa' ? 'عقب‌افتاده' : locale === 'ar' ? 'متأخرة' : locale === 'zh' ? '已逾期' : 'Overdue'}</span>
            </div>
            <div className="overflow-x-auto">
              <div className="min-w-[340px]">
                <div className="mt-2 space-y-3">
                  {chartData.map((item) => (
                    <div key={item.id} className="grid grid-cols-[minmax(88px,1fr)_minmax(0,2fr)] items-center gap-2">
                      <span className="truncate pe-0 text-left text-xs font-medium text-slate-700" title={item.label}>{item.label}</span>
                      <div className="space-y-[0.5px] border-s-2 border-slate-500 ps-0">
                        <div className="flex h-3 items-center gap-1">
                          <span className="h-2.5 rounded-e-sm bg-[#3985d6] transition-all" style={{ width: `${(item.completed / chartMax) * 100}%`, minWidth: item.completed ? '3px' : 0 }} />
                          <span className="text-[10px] tabular-nums text-slate-500">{item.completed}</span>
                        </div>
                        <div className="flex h-3 items-center gap-1">
                          <span className="h-2.5 rounded-e-sm bg-[#d94b55] transition-all" style={{ width: `${(item.overdue / chartMax) * 100}%`, minWidth: item.overdue ? '3px' : 0 }} />
                          <span className="text-[10px] tabular-nums text-slate-500">{item.overdue}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-[minmax(88px,1fr)_minmax(0,2fr)]">
                  <span aria-hidden="true" />
                  <div className="border-t-2 border-slate-500 pt-2">
                    <div className="flex justify-between text-[10px] tabular-nums text-slate-600">
                      <span>0</span><span>{Math.ceil(chartMax / 2)}</span><span>{chartMax}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
