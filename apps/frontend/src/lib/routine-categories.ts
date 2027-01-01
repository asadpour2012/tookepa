export type RoutineLocale = 'fa' | 'en' | 'ar' | 'zh';
export type RoutineCategoryIcon = 'book' | 'heart' | 'game' | 'graduation' | 'user' | 'family' | 'worship' | 'community' | 'folder' | 'briefcase' | 'wallet' | 'shopping' | 'home' | 'car' | 'plane' | 'food' | 'coffee' | 'moon' | 'sun' | 'target' | 'chart' | 'music' | 'camera' | 'palette' | 'code' | 'phone' | 'globe' | 'leaf' | 'pet' | 'baby' | 'calendar' | 'clock' | 'fitness' | 'bike' | 'medicine' | 'gift' | 'idea' | 'tools' | 'mail' | 'shield' | 'star' | 'map' | 'finance' | 'investment' | 'meeting' | 'writing' | 'research' | 'science' | 'math' | 'language' | 'exam' | 'library' | 'podcast' | 'video' | 'theater' | 'craft' | 'garden' | 'cleaning' | 'laundry' | 'nutrition' | 'mental' | 'meditation' | 'running' | 'swimming' | 'football' | 'basketball' | 'yoga' | 'outdoors' | 'hiking' | 'restaurant' | 'bakery' | 'friends' | 'volunteer' | 'children' | 'school' | 'university' | 'career' | 'business' | 'team' | 'customer' | 'delivery' | 'computer' | 'robot' | 'network' | 'privacy' | 'documents' | 'checklist' | 'weather' | 'animals' | 'gaming' | 'puzzle' | 'hotel' | 'train' | 'clothing' | 'beauty' | 'dentist' | 'hospital' | 'routine' | 'motivation' | 'milestone' | 'budget' | 'maintenance' | 'recycling' | 'astronomy' | 'history' | 'culture' | 'fashion' | 'architecture' | 'dance' | 'sports' | 'announcement' | 'chat' | 'email' | 'database' | 'cloud' | 'backup' | 'security' | 'first-aid' | 'medical' | 'hospital-bed' | 'blood' | 'water' | 'weight' | 'cycling' | 'scooter' | 'bus' | 'motorcycle' | 'fuel' | 'ticket' | 'beach' | 'mountain' | 'campfire' | 'fishing' | 'camera-video' | 'headphones' | 'guitar' | 'microphone' | 'brush' | 'scissors' | 'gem' | 'flower' | 'tree' | 'dog' | 'cat' | 'bird' | 'fish' | 'horse' | 'baby-carriage' | 'school-bag' | 'calculator' | 'pencil' | 'newspaper' | 'trophy' | 'medal' | 'chess' | 'dice' | 'cards' | 'gift-box' | 'cake' | 'party' | 'calendar-check' | 'alarm' | 'calculator-money' | 'receipt' | 'safe' | 'handshake' | 'presentation' | 'factory' | 'construction' | 'package' | 'megaphone' | 'chart-up' | 'server' | 'bug' | 'robot-arm' | 'key' | 'link' | 'glasses' | 'toothbrush' | 'soap' | 'sleeping' | 'brain' | 'heart-pulse' | 'thermometer' | 'stethoscope' | 'prayer-beads' | 'mosque' | 'charity' | 'earth' | 'recycle-bin' | 'rain' | 'snow' | 'sunrise' | 'sunset' | 'compass' | 'luggage' | 'passport' | 'ship' | 'subway' | 'taxi' | 'camera-roll' | 'paint-palette' | 'film' | 'podium' | 'translation' | 'certificate' | 'briefcase-medical' | 'law' | 'government' | 'community-house' | 'hand-heart' | 'calendar-heart' | 'baby-bottle' | 'stroller' | 'puzzle-piece' | 'lightning' | 'battery' | 'printer' | 'keyboard' | 'mouse' | 'wifi' | 'satellite' | 'microscope' | 'volcano' | 'atom' | 'dna' | 'calculator-science' | 'notebook' | 'bookmark' | 'folder-open' | 'lock-open' | 'bell' | 'clock-time' | 'hourglass' | 'flag' | 'check' | 'warning';
export type RoutineCategory = {
  id: number;
  titles: Record<RoutineLocale, string>;
  icon: RoutineCategoryIcon;
};

export const ROUTINE_CATEGORIES_STORAGE_KEY = 'tookepa:routine:categories:v1';

const DEFAULT_CATEGORIES: RoutineCategory[] = [
  { id: 1, icon: 'book', titles: { fa: 'آموزش', en: 'Learning', ar: 'التعلّم', zh: '学习' } },
  { id: 2, icon: 'heart', titles: { fa: 'ورزش و سلامتی', en: 'Fitness & Health', ar: 'الرياضة والصحة', zh: '运动与健康' } },
  { id: 3, icon: 'game', titles: { fa: 'تفریح و سرگرمی', en: 'Fun & Entertainment', ar: 'الترفيه والتسلية', zh: '休闲娱乐' } },
  { id: 4, icon: 'graduation', titles: { fa: 'درس و دوره', en: 'Studies & Courses', ar: 'الدراسة والدورات', zh: '学习与课程' } },
  { id: 5, icon: 'user', titles: { fa: 'امور شخصی', en: 'Personal', ar: 'الشؤون الشخصية', zh: '个人事务' } },
  { id: 6, icon: 'family', titles: { fa: 'خانواده', en: 'Family', ar: 'العائلة', zh: '家庭' } },
  { id: 7, icon: 'worship', titles: { fa: 'عبادت', en: 'Worship', ar: 'العبادة', zh: '礼拜' } },
  { id: 8, icon: 'community', titles: { fa: 'فعالیت اجتماعی', en: 'Social Activities', ar: 'الأنشطة الاجتماعية', zh: '社交活动' } },
];

const VALID_ICONS: RoutineCategoryIcon[] = ['book', 'heart', 'game', 'graduation', 'user', 'family', 'worship', 'community', 'folder', 'briefcase', 'wallet', 'shopping', 'home', 'car', 'plane', 'food', 'coffee', 'moon', 'sun', 'target', 'chart', 'music', 'camera', 'palette', 'code', 'phone', 'globe', 'leaf', 'pet', 'baby', 'calendar', 'clock', 'fitness', 'bike', 'medicine', 'gift', 'idea', 'tools', 'mail', 'shield', 'star', 'map', 'finance', 'investment', 'meeting', 'writing', 'research', 'science', 'math', 'language', 'exam', 'library', 'podcast', 'video', 'theater', 'craft', 'garden', 'cleaning', 'laundry', 'nutrition', 'mental', 'meditation', 'running', 'swimming', 'football', 'basketball', 'yoga', 'outdoors', 'hiking', 'restaurant', 'bakery', 'friends', 'volunteer', 'children', 'school', 'university', 'career', 'business', 'team', 'customer', 'delivery', 'computer', 'robot', 'network', 'privacy', 'documents', 'checklist', 'weather', 'animals', 'gaming', 'puzzle', 'hotel', 'train', 'clothing', 'beauty', 'dentist', 'hospital', 'routine', 'motivation', 'milestone', 'budget', 'maintenance', 'recycling', 'astronomy', 'history', 'culture', 'fashion', 'architecture', 'dance', 'sports', 'announcement', 'chat', 'email', 'database', 'cloud', 'backup', 'security', 'first-aid', 'medical', 'hospital-bed', 'blood', 'water', 'weight', 'cycling', 'scooter', 'bus', 'motorcycle', 'fuel', 'ticket', 'beach', 'mountain', 'campfire', 'fishing', 'camera-video', 'headphones', 'guitar', 'microphone', 'brush', 'scissors', 'gem', 'flower', 'tree', 'dog', 'cat', 'bird', 'fish', 'horse', 'baby-carriage', 'school-bag', 'calculator', 'pencil', 'newspaper', 'trophy', 'medal', 'chess', 'dice', 'cards', 'gift-box', 'cake', 'party', 'calendar-check', 'alarm', 'calculator-money', 'receipt', 'safe', 'handshake', 'presentation', 'factory', 'construction', 'package', 'megaphone', 'chart-up', 'server', 'bug', 'robot-arm', 'key', 'link', 'glasses', 'toothbrush', 'soap', 'sleeping', 'brain', 'heart-pulse', 'thermometer', 'stethoscope', 'prayer-beads', 'mosque', 'charity', 'earth', 'recycle-bin', 'rain', 'snow', 'sunrise', 'sunset', 'compass', 'luggage', 'passport', 'ship', 'subway', 'taxi', 'camera-roll', 'paint-palette', 'film', 'podium', 'translation', 'certificate', 'briefcase-medical', 'law', 'government', 'community-house', 'hand-heart', 'calendar-heart', 'baby-bottle', 'stroller', 'puzzle-piece', 'lightning', 'battery', 'printer', 'keyboard', 'mouse', 'wifi', 'satellite', 'microscope', 'volcano', 'atom', 'dna', 'calculator-science', 'notebook', 'bookmark', 'folder-open', 'lock-open', 'bell', 'clock-time', 'hourglass', 'flag', 'check', 'warning'];

export function getDefaultRoutineCategories(locale: RoutineLocale): RoutineCategory[] {
  return DEFAULT_CATEGORIES.map((category) => ({ ...category, titles: { ...category.titles } }));
}

export function readRoutineCategories(locale: RoutineLocale): RoutineCategory[] {
  if (typeof window === 'undefined') return getDefaultRoutineCategories(locale);
  try {
    const raw = window.localStorage.getItem(ROUTINE_CATEGORIES_STORAGE_KEY);
    if (!raw) return getDefaultRoutineCategories(locale);
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getDefaultRoutineCategories(locale);
    const categories = parsed.filter((item): item is RoutineCategory =>
      Boolean(item) && typeof item === 'object' && Number.isSafeInteger((item as RoutineCategory).id) &&
      typeof (item as RoutineCategory).titles === 'object' && typeof (item as RoutineCategory).titles?.fa === 'string' &&
      typeof (item as RoutineCategory).titles?.en === 'string' && typeof (item as RoutineCategory).titles?.ar === 'string' &&
      typeof (item as RoutineCategory).titles?.zh === 'string' && VALID_ICONS.includes((item as RoutineCategory).icon),
    );
    return categories.length ? categories : getDefaultRoutineCategories(locale);
  } catch {
    return getDefaultRoutineCategories(locale);
  }
}

export function writeRoutineCategories(categories: RoutineCategory[]): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ROUTINE_CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  }
}
