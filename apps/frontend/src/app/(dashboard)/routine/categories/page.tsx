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

const ICON_OPTIONS: Array<{ id: RoutineCategoryIcon; glyph: string; labels: Record<RoutineLocale, string> }> = [
  { id: 'book', glyph: '📚', labels: { fa: 'آموزش', en: 'Learning', ar: 'التعلّم', zh: '学习' } },
  { id: 'heart', glyph: '❤️', labels: { fa: 'سلامتی', en: 'Health', ar: 'الصحة', zh: '健康' } },
  { id: 'game', glyph: '🎮', labels: { fa: 'سرگرمی', en: 'Entertainment', ar: 'الترفيه', zh: '娱乐' } },
  { id: 'graduation', glyph: '🎓', labels: { fa: 'درس و دوره', en: 'Studies', ar: 'الدراسة', zh: '课程' } },
  { id: 'user', glyph: '👤', labels: { fa: 'شخصی', en: 'Personal', ar: 'شخصي', zh: '个人' } },
  { id: 'family', glyph: '👨‍👩‍👧', labels: { fa: 'خانواده', en: 'Family', ar: 'العائلة', zh: '家庭' } },
  { id: 'worship', glyph: '🕌', labels: { fa: 'عبادت', en: 'Worship', ar: 'العبادة', zh: '礼拜' } },
  { id: 'community', glyph: '🤝', labels: { fa: 'اجتماعی', en: 'Social', ar: 'اجتماعي', zh: '社交' } },
  { id: 'folder', glyph: '📁', labels: { fa: 'عمومی', en: 'General', ar: 'عام', zh: '通用' } },
  { id: 'briefcase', glyph: '💼', labels: { fa: 'کار و شغل', en: 'Work', ar: 'العمل', zh: '工作' } },
  { id: 'wallet', glyph: '👛', labels: { fa: 'مالی', en: 'Finance', ar: 'المال', zh: '财务' } },
  { id: 'shopping', glyph: '🛍️', labels: { fa: 'خرید', en: 'Shopping', ar: 'التسوق', zh: '购物' } },
  { id: 'home', glyph: '🏠', labels: { fa: 'خانه', en: 'Home', ar: 'المنزل', zh: '家庭生活' } },
  { id: 'car', glyph: '🚗', labels: { fa: 'خودرو و رفت‌وآمد', en: 'Transport', ar: 'النقل', zh: '交通' } },
  { id: 'plane', glyph: '✈️', labels: { fa: 'سفر', en: 'Travel', ar: 'السفر', zh: '旅行' } },
  { id: 'food', glyph: '🍽️', labels: { fa: 'غذا و آشپزی', en: 'Food', ar: 'الطعام', zh: '饮食' } },
  { id: 'coffee', glyph: '☕', labels: { fa: 'کافه و استراحت', en: 'Breaks', ar: 'استراحة', zh: '休息' } },
  { id: 'moon', glyph: '🌙', labels: { fa: 'خواب و استراحت', en: 'Sleep', ar: 'النوم', zh: '睡眠' } },
  { id: 'sun', glyph: '☀️', labels: { fa: 'روزمره', en: 'Daily', ar: 'يومي', zh: '日常' } },
  { id: 'target', glyph: '🎯', labels: { fa: 'هدف‌ها', en: 'Goals', ar: 'الأهداف', zh: '目标' } },
  { id: 'chart', glyph: '📊', labels: { fa: 'پیشرفت', en: 'Progress', ar: 'التقدم', zh: '进度' } },
  { id: 'music', glyph: '🎵', labels: { fa: 'موسیقی', en: 'Music', ar: 'الموسيقى', zh: '音乐' } },
  { id: 'camera', glyph: '📷', labels: { fa: 'عکاسی', en: 'Photography', ar: 'التصوير', zh: '摄影' } },
  { id: 'palette', glyph: '🎨', labels: { fa: 'هنر و طراحی', en: 'Art & Design', ar: 'الفن والتصميم', zh: '艺术设计' } },
  { id: 'code', glyph: '💻', labels: { fa: 'برنامه‌نویسی', en: 'Coding', ar: 'البرمجة', zh: '编程' } },
  { id: 'phone', glyph: '📱', labels: { fa: 'ارتباطات', en: 'Communication', ar: 'التواصل', zh: '沟通' } },
  { id: 'globe', glyph: '🌐', labels: { fa: 'زبان و فرهنگ', en: 'Languages', ar: 'اللغات', zh: '语言' } },
  { id: 'leaf', glyph: '🌱', labels: { fa: 'طبیعت', en: 'Nature', ar: 'الطبيعة', zh: '自然' } },
  { id: 'pet', glyph: '🐾', labels: { fa: 'حیوانات خانگی', en: 'Pets', ar: 'الحيوانات', zh: '宠物' } },
  { id: 'baby', glyph: '🍼', labels: { fa: 'مراقبت', en: 'Care', ar: 'الرعاية', zh: '照护' } },
  { id: 'calendar', glyph: '🗓️', labels: { fa: 'برنامه‌ریزی', en: 'Planning', ar: 'التخطيط', zh: '规划' } },
  { id: 'clock', glyph: '⏰', labels: { fa: 'مدیریت زمان', en: 'Time', ar: 'الوقت', zh: '时间' } },
  { id: 'fitness', glyph: '🏋️', labels: { fa: 'تناسب اندام', en: 'Fitness', ar: 'اللياقة', zh: '健身' } },
  { id: 'bike', glyph: '🚴', labels: { fa: 'دوچرخه‌سواری', en: 'Cycling', ar: 'ركوب الدراجات', zh: '骑行' } },
  { id: 'medicine', glyph: '🩺', labels: { fa: 'درمان و پزشکی', en: 'Medical', ar: 'الطب', zh: '医疗' } },
  { id: 'gift', glyph: '🎁', labels: { fa: 'هدیه و مناسبت', en: 'Gifts', ar: 'الهدايا', zh: '礼物' } },
  { id: 'idea', glyph: '💡', labels: { fa: 'ایده‌ها', en: 'Ideas', ar: 'الأفكار', zh: '创意' } },
  { id: 'tools', glyph: '🛠️', labels: { fa: 'ابزار و تعمیر', en: 'Tools', ar: 'الأدوات', zh: '工具' } },
  { id: 'mail', glyph: '✉️', labels: { fa: 'نامه و پیام', en: 'Messages', ar: 'الرسائل', zh: '消息' } },
  { id: 'shield', glyph: '🛡️', labels: { fa: 'امنیت', en: 'Security', ar: 'الأمان', zh: '安全' } },
  { id: 'star', glyph: '⭐', labels: { fa: 'علاقه‌مندی‌ها', en: 'Favorites', ar: 'المفضلة', zh: '收藏' } },
  { id: 'map', glyph: '🗺️', labels: { fa: 'مکان‌ها', en: 'Places', ar: 'الأماكن', zh: '地点' } },
  { id: 'finance', glyph: '💳', labels: { fa: 'بانک و پرداخت', en: 'Banking', ar: 'البنوك', zh: '银行' } },
  { id: 'investment', glyph: '📈', labels: { fa: 'سرمایه‌گذاری', en: 'Investing', ar: 'الاستثمار', zh: '投资' } },
  { id: 'meeting', glyph: '👥', labels: { fa: 'جلسه و قرار', en: 'Meetings', ar: 'الاجتماعات', zh: '会议' } },
  { id: 'writing', glyph: '✍️', labels: { fa: 'نوشتن و تولید محتوا', en: 'Writing', ar: 'الكتابة', zh: '写作' } },
  { id: 'research', glyph: '🔬', labels: { fa: 'پژوهش و تحقیق', en: 'Research', ar: 'البحث', zh: '研究' } },
  { id: 'science', glyph: '🧪', labels: { fa: 'علوم و آزمایش', en: 'Science', ar: 'العلوم', zh: '科学' } },
  { id: 'math', glyph: '📐', labels: { fa: 'ریاضی', en: 'Mathematics', ar: 'الرياضيات', zh: '数学' } },
  { id: 'language', glyph: '🗣️', labels: { fa: 'یادگیری زبان', en: 'Language Learning', ar: 'تعلّم اللغات', zh: '语言学习' } },
  { id: 'exam', glyph: '📝', labels: { fa: 'آزمون و مطالعه', en: 'Exams & Study', ar: 'الاختبارات', zh: '考试学习' } },
  { id: 'library', glyph: '📖', labels: { fa: 'کتاب‌خوانی', en: 'Reading', ar: 'القراءة', zh: '阅读' } },
  { id: 'podcast', glyph: '🎙️', labels: { fa: 'پادکست', en: 'Podcasts', ar: 'البودكاست', zh: '播客' } },
  { id: 'video', glyph: '🎬', labels: { fa: 'فیلم و ویدئو', en: 'Movies & Video', ar: 'الأفلام والفيديو', zh: '影视' } },
  { id: 'theater', glyph: '🎭', labels: { fa: 'هنرهای نمایشی', en: 'Performing Arts', ar: 'الفنون المسرحية', zh: '表演艺术' } },
  { id: 'craft', glyph: '🧶', labels: { fa: 'صنایع دستی', en: 'Crafts', ar: 'الأشغال اليدوية', zh: '手工' } },
  { id: 'garden', glyph: '🪴', labels: { fa: 'باغبانی', en: 'Gardening', ar: 'البستنة', zh: '园艺' } },
  { id: 'cleaning', glyph: '🧹', labels: { fa: 'نظافت و خانه‌داری', en: 'Cleaning', ar: 'التنظيف', zh: '清洁' } },
  { id: 'laundry', glyph: '🧺', labels: { fa: 'لباس و شست‌وشو', en: 'Laundry', ar: 'الغسيل', zh: '洗衣' } },
  { id: 'nutrition', glyph: '🥗', labels: { fa: 'تغذیه', en: 'Nutrition', ar: 'التغذية', zh: '营养' } },
  { id: 'mental', glyph: '🧠', labels: { fa: 'سلامت روان و آرامش', en: 'Mental Wellness', ar: 'الصحة النفسية', zh: '心理健康' } },
  { id: 'meditation', glyph: '🧘', labels: { fa: 'مدیتیشن و ذهن‌آگاهی', en: 'Meditation', ar: 'التأمل', zh: '冥想' } },
  { id: 'running', glyph: '🏃', labels: { fa: 'دویدن و پیاده‌روی', en: 'Running & Walking', ar: 'الجري والمشي', zh: '跑步与步行' } },
  { id: 'swimming', glyph: '🏊', labels: { fa: 'شنا', en: 'Swimming', ar: 'السباحة', zh: '游泳' } },
  { id: 'football', glyph: '⚽', labels: { fa: 'فوتبال', en: 'Football', ar: 'كرة القدم', zh: '足球' } },
  { id: 'basketball', glyph: '🏀', labels: { fa: 'بسکتبال', en: 'Basketball', ar: 'كرة السلة', zh: '篮球' } },
  { id: 'yoga', glyph: '🤸', labels: { fa: 'یوگا', en: 'Yoga', ar: 'اليوغا', zh: '瑜伽' } },
  { id: 'outdoors', glyph: '🏕️', labels: { fa: 'طبیعت‌گردی و کمپ', en: 'Outdoor & Camping', ar: 'التخييم والرحلات', zh: '户外露营' } },
  { id: 'hiking', glyph: '🥾', labels: { fa: 'کوهنوردی', en: 'Hiking', ar: 'المشي الجبلي', zh: '徒步' } },
  { id: 'restaurant', glyph: '🍜', labels: { fa: 'رستوران و غذاخوری', en: 'Dining Out', ar: 'المطاعم', zh: '餐饮' } },
  { id: 'bakery', glyph: '🥐', labels: { fa: 'نان و شیرینی', en: 'Baking', ar: 'الخبز والحلويات', zh: '烘焙' } },
  { id: 'friends', glyph: '🫂', labels: { fa: 'دوستان و روابط', en: 'Friends & Relationships', ar: 'الأصدقاء والعلاقات', zh: '朋友与关系' } },
  { id: 'volunteer', glyph: '🫶', labels: { fa: 'داوطلبی و کمک', en: 'Volunteering', ar: 'التطوع', zh: '志愿服务' } },
  { id: 'children', glyph: '🧸', labels: { fa: 'فرزندان و تربیت', en: 'Parenting', ar: 'التربية', zh: '育儿' } },
  { id: 'school', glyph: '🏫', labels: { fa: 'مدرسه', en: 'School', ar: 'المدرسة', zh: '学校' } },
  { id: 'university', glyph: '🏛️', labels: { fa: 'دانشگاه', en: 'University', ar: 'الجامعة', zh: '大学' } },
  { id: 'career', glyph: '🧑‍💼', labels: { fa: 'مسیر شغلی', en: 'Career', ar: 'المسار المهني', zh: '职业发展' } },
  { id: 'business', glyph: '🏢', labels: { fa: 'کسب‌وکار', en: 'Business', ar: 'الأعمال', zh: '商务' } },
  { id: 'team', glyph: '🧑‍🤝‍🧑', labels: { fa: 'مدیریت تیم', en: 'Teamwork', ar: 'العمل الجماعي', zh: '团队协作' } },
  { id: 'customer', glyph: '🛎️', labels: { fa: 'مشتری و پشتیبانی', en: 'Customers & Support', ar: 'العملاء والدعم', zh: '客户与支持' } },
  { id: 'delivery', glyph: '📦', labels: { fa: 'ارسال و تحویل', en: 'Delivery', ar: 'التوصيل', zh: '配送' } },
  { id: 'computer', glyph: '🖥️', labels: { fa: 'کامپیوتر و فناوری', en: 'Computing', ar: 'الحوسبة', zh: '计算机' } },
  { id: 'robot', glyph: '🤖', labels: { fa: 'هوش مصنوعی و رباتیک', en: 'AI & Robotics', ar: 'الذكاء الاصطناعي', zh: '人工智能与机器人' } },
  { id: 'network', glyph: '🛜', labels: { fa: 'شبکه و اینترنت', en: 'Networking', ar: 'الشبكات', zh: '网络' } },
  { id: 'privacy', glyph: '🔐', labels: { fa: 'حریم خصوصی', en: 'Privacy', ar: 'الخصوصية', zh: '隐私' } },
  { id: 'documents', glyph: '🗂️', labels: { fa: 'اسناد و مدارک', en: 'Documents', ar: 'المستندات', zh: '文件' } },
  { id: 'checklist', glyph: '☑️', labels: { fa: 'چک‌لیست و پیگیری', en: 'Checklist', ar: 'قائمة التحقق', zh: '清单' } },
  { id: 'weather', glyph: '🌦️', labels: { fa: 'آب‌وهوا', en: 'Weather', ar: 'الطقس', zh: '天气' } },
  { id: 'animals', glyph: '🐕', labels: { fa: 'حیوانات', en: 'Animals', ar: 'الحيوانات', zh: '动物' } },
  { id: 'gaming', glyph: '🕹️', labels: { fa: 'بازی‌های ویدئویی', en: 'Video Games', ar: 'ألعاب الفيديو', zh: '电子游戏' } },
  { id: 'puzzle', glyph: '🧩', labels: { fa: 'معما و بازی فکری', en: 'Puzzles', ar: 'الألغاز', zh: '益智游戏' } },
  { id: 'hotel', glyph: '🏨', labels: { fa: 'اقامت و هتل', en: 'Accommodation', ar: 'الإقامة والفنادق', zh: '住宿酒店' } },
  { id: 'train', glyph: '🚆', labels: { fa: 'قطار و حمل‌ونقل', en: 'Rail & Transit', ar: 'القطارات والنقل', zh: '铁路交通' } },
  { id: 'clothing', glyph: '👕', labels: { fa: 'پوشاک', en: 'Clothing', ar: 'الملابس', zh: '服装' } },
  { id: 'beauty', glyph: '💅', labels: { fa: 'زیبایی و مراقبت فردی', en: 'Beauty & Self-care', ar: 'الجمال والعناية', zh: '美容与护理' } },
  { id: 'dentist', glyph: '🦷', labels: { fa: 'دندان‌پزشکی', en: 'Dental Care', ar: 'العناية بالأسنان', zh: '牙科护理' } },
  { id: 'hospital', glyph: '🏥', labels: { fa: 'مراجعه درمانی', en: 'Healthcare', ar: 'الرعاية الصحية', zh: '医疗保健' } },
  { id: 'routine', glyph: '🔁', labels: { fa: 'عادت‌سازی', en: 'Habits', ar: 'بناء العادات', zh: '习惯养成' } },
  { id: 'motivation', glyph: '🚀', labels: { fa: 'انگیزه و موفقیت', en: 'Motivation', ar: 'التحفيز', zh: '动力' } },
  { id: 'milestone', glyph: '🏆', labels: { fa: 'دستاوردها', en: 'Achievements', ar: 'الإنجازات', zh: '成就' } },
  { id: 'budget', glyph: '🪙', labels: { fa: 'بودجه‌بندی', en: 'Budgeting', ar: 'إعداد الميزانية', zh: '预算管理' } },
  { id: 'maintenance', glyph: '🔧', labels: { fa: 'نگهداری و سرویس', en: 'Maintenance', ar: 'الصيانة', zh: '维护' } },
  { id: 'recycling', glyph: '♻️', labels: { fa: 'بازیافت', en: 'Recycling', ar: 'إعادة التدوير', zh: '回收' } },
  { id: 'astronomy', glyph: '🔭', labels: { fa: 'نجوم و فضا', en: 'Astronomy', ar: 'الفلك والفضاء', zh: '天文与太空' } },
  { id: 'history', glyph: '🏺', labels: { fa: 'تاریخ', en: 'History', ar: 'التاريخ', zh: '历史' } },
  { id: 'culture', glyph: '🏮', labels: { fa: 'فرهنگ', en: 'Culture', ar: 'الثقافة', zh: '文化' } },
  { id: 'fashion', glyph: '🧵', labels: { fa: 'مد و استایل', en: 'Fashion', ar: 'الموضة', zh: '时尚' } },
  { id: 'architecture', glyph: '🏗️', labels: { fa: 'معماری', en: 'Architecture', ar: 'العمارة', zh: '建筑' } },
  { id: 'dance', glyph: '💃', labels: { fa: 'رقص', en: 'Dance', ar: 'الرقص', zh: '舞蹈' } },
  { id: 'sports', glyph: '🏅', labels: { fa: 'ورزش', en: 'Sports', ar: 'الرياضة', zh: '体育' } },
  { id: 'announcement', glyph: '📣', labels: { fa: 'اطلاع‌رسانی', en: 'Announcements', ar: 'الإعلانات', zh: '公告' } },
  { id: 'chat', glyph: '💬', labels: { fa: 'گفت‌وگو', en: 'Conversations', ar: 'المحادثات', zh: '对话' } },
  { id: 'email', glyph: '📧', labels: { fa: 'ایمیل', en: 'Email', ar: 'البريد الإلكتروني', zh: '电子邮件' } },
  { id: 'database', glyph: '🗄️', labels: { fa: 'داده و پایگاه داده', en: 'Data & Databases', ar: 'البيانات وقواعدها', zh: '数据与数据库' } },
  { id: 'cloud', glyph: '☁️', labels: { fa: 'فضای ابری', en: 'Cloud', ar: 'السحابة', zh: '云服务' } },
  { id: 'backup', glyph: '💾', labels: { fa: 'پشتیبان‌گیری', en: 'Backups', ar: 'النسخ الاحتياطي', zh: '备份' } },
  { id: 'security', glyph: '🔒', labels: { fa: 'امنیت دیجیتال', en: 'Digital Security', ar: 'الأمن الرقمي', zh: '数字安全' } },
  { id: 'first-aid', glyph: '🩹', labels: { fa: 'کمک‌های اولیه', en: 'First Aid', ar: 'الإسعافات الأولية', zh: '急救' } },
];

function CategoryGlyph({ icon, className = 'h-6 w-6' }: { icon: RoutineCategoryIcon; className?: string }) {
  const glyph = ICON_OPTIONS.find((option) => option.id === icon)?.glyph ?? '📁';
  return <span className={className} role="img" aria-hidden="true">{glyph}</span>;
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
  // Derive chart values only from saved routine tasks; never generate sample/random values.
  const chartData = categories.map((category) => {
    const categoryTasks = taskSnapshot.filter((task) => task.groupId === category.id);
    return {
      id: category.id,
      label: category.titles[locale],
      completed: categoryTasks.filter((task) => task.completed).length,
      overdue: categoryTasks.filter((task) => !task.completed && task.due !== '' && task.due < todayKey).length,
    };
  });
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
            <form onSubmit={saveCategory} role="dialog" aria-modal="true" aria-labelledby="routine-category-dialog-title" className="flex h-[min(90dvh,760px)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#dcd5e8] bg-white p-5 shadow-2xl sm:p-6">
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
              <div className="mt-5 flex min-h-0 flex-1 flex-col">
                <p className="mb-3 block shrink-0 text-xs font-semibold text-slate-700">{copy.icon}</p>
                <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 p-2 overscroll-contain [scrollbar-gutter:stable]">
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {ICON_OPTIONS.map((option) => (
                      <button key={option.id} type="button" onClick={() => setIcon(option.id)} aria-label={option.labels[locale]} title={option.labels[locale]} aria-pressed={icon === option.id} disabled={isModalClosing}
                        className={`flex min-h-[68px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border p-2 transition ${icon === option.id ? 'border-[#7655a6] bg-[#f1edf7] text-[#39296a] ring-2 ring-[#7655a6]/15' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}>
                        <CategoryGlyph icon={option.id} className="text-2xl leading-none" />
                        <span className="w-full truncate text-[10px]">{option.labels[locale]}</span>
                      </button>
                    ))}
                  </div>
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
