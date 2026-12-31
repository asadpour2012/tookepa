'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';

type Locale = 'fa' | 'en' | 'ar' | 'zh';
type Category = 'INTEREST' | 'STRENGTH' | 'GOAL' | 'PREFERENCE' | 'LEARNING_CONTEXT' | 'GROWTH_CONTEXT';
type Status = 'CANDIDATE' | 'CONFIRMED';

interface MemoryItem {
  id: string;
  category: Category;
  content: string;
  sensitivity: 'LOW' | 'MEDIUM';
  status: Status;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  confirmedAt: string | null;
}

const COPY: Record<Locale, {
  title: string;
  subtitle: string;
  privacy: string;
  close: string;
  addTitle: string;
  category: string;
  content: string;
  placeholder: string;
  add: string;
  loading: string;
  empty: string;
  candidate: string;
  confirmed: string;
  confirm: string;
  edit: string;
  save: string;
  cancel: string;
  reject: string;
  remove: string;
  removeAll: string;
  confirmRemoveAll: string;
  error: string;
  unavailable: string;
  categoryNames: Record<Category, string>;
}> = {
  fa: {
    title: 'حافظه من',
    subtitle: 'اطلاعاتی را که می‌خواهی توکپا در گفتگوهای بعدی به خاطر داشته باشد، خودت مدیریت کن.',
    privacy: 'فقط موارد تأییدشده در مدل محلی استفاده می‌شوند؛ این اطلاعات به ارائه‌دهنده بیرونی ارسال نمی‌شوند.',
    close: 'بستن',
    addTitle: 'افزودن مورد جدید',
    category: 'دسته‌بندی',
    content: 'محتوا',
    placeholder: 'مثلاً: به نجوم و طراحی علاقه دارم.',
    add: 'ذخیره برای تأیید',
    loading: 'در حال بارگذاری...',
    empty: 'هنوز موردی در حافظه ثبت نکرده‌ای.',
    candidate: 'در انتظار تأیید',
    confirmed: 'تأییدشده',
    confirm: 'تأیید',
    edit: 'اصلاح',
    save: 'ذخیره اصلاح',
    cancel: 'انصراف',
    reject: 'رد',
    remove: 'حذف',
    removeAll: 'حذف همه موارد',
    confirmRemoveAll: 'همه موارد حافظه حذف شوند؟',
    error: 'انجام عملیات ممکن نشد. دوباره تلاش کن.',
    unavailable: 'حافظه پایدار هنوز در این محیط فعال نشده است.',
    categoryNames: {
      INTEREST: 'علاقه',
      STRENGTH: 'توانمندی',
      GOAL: 'هدف',
      PREFERENCE: 'ترجیح',
      LEARNING_CONTEXT: 'زمینه یادگیری',
      GROWTH_CONTEXT: 'زمینه رشد',
    },
  },
  en: {
    title: 'My memory',
    subtitle: 'Choose what Tookepa should remember for future conversations.',
    privacy: 'Only confirmed items may be used by the local model. Memory is never sent to external providers.',
    close: 'Close',
    addTitle: 'Add a memory item',
    category: 'Category',
    content: 'Content',
    placeholder: 'For example: I enjoy astronomy and design.',
    add: 'Save for review',
    loading: 'Loading...',
    empty: 'You have not added any memory items yet.',
    candidate: 'Needs confirmation',
    confirmed: 'Confirmed',
    confirm: 'Confirm',
    edit: 'Edit',
    save: 'Save correction',
    cancel: 'Cancel',
    reject: 'Reject',
    remove: 'Delete',
    removeAll: 'Delete all memory',
    confirmRemoveAll: 'Delete all memory items?',
    error: 'The operation failed. Please try again.',
    unavailable: 'Persistent memory is not enabled in this environment yet.',
    categoryNames: {
      INTEREST: 'Interest',
      STRENGTH: 'Strength',
      GOAL: 'Goal',
      PREFERENCE: 'Preference',
      LEARNING_CONTEXT: 'Learning context',
      GROWTH_CONTEXT: 'Growth context',
    },
  },
  ar: {
    title: 'ذاكرتي',
    subtitle: 'اختر بنفسك ما الذي ينبغي لتوكپا تذكّره في المحادثات القادمة.',
    privacy: 'تُستخدم العناصر المؤكدة فقط مع النموذج المحلي، ولا تُرسل الذاكرة إلى مزوّدي الخدمة الخارجيين.',
    close: 'إغلاق',
    addTitle: 'إضافة عنصر إلى الذاكرة',
    category: 'الفئة',
    content: 'المحتوى',
    placeholder: 'مثال: أحب علم الفلك والتصميم.',
    add: 'حفظ للمراجعة',
    loading: 'جارٍ التحميل...',
    empty: 'لم تضف أي عناصر إلى الذاكرة بعد.',
    candidate: 'بانتظار التأكيد',
    confirmed: 'مؤكد',
    confirm: 'تأكيد',
    edit: 'تعديل',
    save: 'حفظ التعديل',
    cancel: 'إلغاء',
    reject: 'رفض',
    remove: 'حذف',
    removeAll: 'حذف كل الذاكرة',
    confirmRemoveAll: 'هل تريد حذف جميع عناصر الذاكرة؟',
    error: 'تعذر تنفيذ العملية. حاول مرة أخرى.',
    unavailable: 'الذاكرة الدائمة غير مفعّلة في هذه البيئة بعد.',
    categoryNames: {
      INTEREST: 'اهتمام',
      STRENGTH: 'قدرة',
      GOAL: 'هدف',
      PREFERENCE: 'تفضيل',
      LEARNING_CONTEXT: 'سياق التعلم',
      GROWTH_CONTEXT: 'سياق التطور',
    },
  },
  zh: {
    title: '我的记忆',
    subtitle: '由你决定 Tookepa 在未来对话中可以记住哪些信息。',
    privacy: '只有经你确认的项目才会提供给本地模型；记忆不会发送给外部服务商。',
    close: '关闭',
    addTitle: '添加记忆项目',
    category: '类别',
    content: '内容',
    placeholder: '例如：我喜欢天文学和设计。',
    add: '保存并等待确认',
    loading: '正在加载...',
    empty: '你还没有添加任何记忆项目。',
    candidate: '等待确认',
    confirmed: '已确认',
    confirm: '确认',
    edit: '编辑',
    save: '保存修改',
    cancel: '取消',
    reject: '拒绝',
    remove: '删除',
    removeAll: '删除全部记忆',
    confirmRemoveAll: '确定删除全部记忆项目吗？',
    error: '操作失败，请重试。',
    unavailable: '此环境尚未启用持久记忆功能。',
    categoryNames: {
      INTEREST: '兴趣',
      STRENGTH: '优势',
      GOAL: '目标',
      PREFERENCE: '偏好',
      LEARNING_CONTEXT: '学习背景',
      GROWTH_CONTEXT: '成长背景',
    },
  },
};

const CATEGORIES: Category[] = [
  'INTEREST',
  'STRENGTH',
  'GOAL',
  'PREFERENCE',
  'LEARNING_CONTEXT',
  'GROWTH_CONTEXT',
];

export function memoryButtonLabel(locale: string): string {
  const labels: Record<Locale, string> = {
    fa: 'حافظه من',
    en: 'My memory',
    ar: 'ذاكرتي',
    zh: '我的记忆',
  };
  return labels[(locale as Locale) in labels ? locale as Locale : 'fa'];
}

export function UserMemoryPanel({
  locale,
  direction,
  onClose,
}: {
  locale: string;
  direction: 'ltr' | 'rtl';
  onClose: () => void;
}) {
  const lang = (locale as Locale) in COPY ? locale as Locale : 'fa';
  const copy = COPY[lang];
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [category, setCategory] = useState<Category>('INTEREST');
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const closePanel = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(onClose, 480);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch<{ items: MemoryItem[] }>('/assistant/memory');
      setItems(Array.isArray(response.items) ? response.items : []);
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 503 ? copy.unavailable : copy.error);
    } finally {
      setLoading(false);
    }
  }, [copy.error, copy.unavailable]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createCandidate() {
    if (!draft.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch<MemoryItem>('/assistant/memory', {
        method: 'POST',
        body: JSON.stringify({ category, content: draft.trim(), locale: lang }),
      });
      setDraft('');
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 503 ? copy.unavailable : copy.error);
    } finally {
      setSaving(false);
    }
  }

  async function mutateItem(id: string, method: 'POST' | 'DELETE', suffix: string) {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/assistant/memory/' + id + suffix, { method });
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 503 ? copy.unavailable : copy.error);
    } finally {
      setSaving(false);
    }
  }

  async function saveCorrection(id: string) {
    if (!editingContent.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/assistant/memory/' + id, {
        method: 'PATCH',
        body: JSON.stringify({ content: editingContent.trim(), locale: lang }),
      });
      setEditingId(null);
      setEditingContent('');
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 503 ? copy.unavailable : copy.error);
    } finally {
      setSaving(false);
    }
  }

  async function deleteAll() {
    if (saving || items.length === 0 || !window.confirm(copy.confirmRemoveAll)) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/assistant/memory', { method: 'DELETE' });
      setEditingId(null);
      setItems([]);
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 503 ? copy.unavailable : copy.error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={"tk-memory-overlay " + (isClosing ? "tk-modal-is-closing" : "tk-modal-is-opening")} role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closePanel();
    }}>
      <section
        className="tk-memory-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tk-memory-title"
        dir={direction}
        lang={lang}
      >
        <header className="tk-memory-panel__head">
          <div>
            <h2 id="tk-memory-title">{copy.title}</h2>
            <p>{copy.subtitle}</p>
          </div>
          <button type="button" onClick={closePanel} aria-label={copy.close}>×</button>
        </header>

        <p className="tk-memory-panel__privacy">{copy.privacy}</p>

        <form className="tk-memory-panel__form" onSubmit={(event) => {
          event.preventDefault();
          void createCandidate();
        }}>
          <h3>{copy.addTitle}</h3>
          <label>
            <span>{copy.category}</span>
            <select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>{copy.categoryNames[item]}</option>
              ))}
            </select>
          </label>
          <label>
            <span>{copy.content}</span>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={3} placeholder={copy.placeholder} />
          </label>
          <button type="submit" disabled={saving || !draft.trim()}>{copy.add}</button>
        </form>

        <div className="tk-memory-panel__list-head">
          <h3>{copy.title}</h3>
          <button type="button" onClick={() => void deleteAll()} disabled={saving || items.length === 0}>{copy.removeAll}</button>
        </div>

        {loading ? <p className="tk-memory-panel__empty">{copy.loading}</p> : items.length === 0 ? (
          <p className="tk-memory-panel__empty">{copy.empty}</p>
        ) : (
          <div className="tk-memory-panel__items">
            {items.map((item) => (
              <article className="tk-memory-item" key={item.id}>
                <div className="tk-memory-item__meta">
                  <strong>{copy.categoryNames[item.category]}</strong>
                  <span>{item.status === 'CONFIRMED' ? copy.confirmed : copy.candidate}</span>
                </div>
                {editingId === item.id ? (
                  <>
                    <textarea value={editingContent} onChange={(event) => setEditingContent(event.target.value)} maxLength={2000} rows={3} />
                    <div className="tk-memory-item__actions">
                      <button type="button" onClick={() => void saveCorrection(item.id)} disabled={saving || !editingContent.trim()}>{copy.save}</button>
                      <button type="button" onClick={() => { setEditingId(null); setEditingContent(''); }}>{copy.cancel}</button>
                    </div>
                  </>
                ) : (
                  <p>{item.content}</p>
                )}
                <div className="tk-memory-item__actions">
                  {item.status === 'CANDIDATE' && (
                    <>
                      <button type="button" onClick={() => void mutateItem(item.id, 'POST', '/confirm')} disabled={saving}>{copy.confirm}</button>
                      <button type="button" onClick={() => void mutateItem(item.id, 'POST', '/reject')} disabled={saving}>{copy.reject}</button>
                    </>
                  )}
                  <button type="button" onClick={() => { setEditingId(item.id); setEditingContent(item.content); }} disabled={saving}>{copy.edit}</button>
                  <button type="button" onClick={() => void mutateItem(item.id, 'DELETE', '')} disabled={saving}>{copy.remove}</button>
                </div>
              </article>
            ))}
          </div>
        )}
        {error && <p className="tk-memory-panel__error" role="alert">{error}</p>}
      </section>
    </div>
  );
}
