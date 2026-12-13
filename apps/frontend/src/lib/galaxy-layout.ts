// P143j: layoutByGalaxy — مدار بر اساس ارتباط با AI (نه match)
// خورشید در مرکز (AI)، شغل‌های مرتبط‌تر نزدیک‌تر
// computeAiRelevance: ۰-۱۰۰ (۱۰۰ = کاملاً مرتبط با AI/نرم‌افزار)

const ORBIT_RADII = [6, 14, 24];

function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

// P143j: محاسبه ارتباط با AI از روی riasecCode و id
// IRC/IRE → 90-100 (فناوری/داده/AI)
// AIR/IRA → 60-80 (طراحی فنی/تحلیل)
// ECS/ESC → 40-60 (مدیریت/کارآفرینی)
// RCE/RCI → 20-40 (فنی/صنعت)
// SAE/ESA → 10-30 (خدمات/اجتماعی)
// AES/RAE → 5-20 (هنر/صنعت دستی)
export function computeAiRelevance(riasecCode: string, id: string): number {
  const primary = riasecCode[0] ?? 'R';
  const secondary = riasecCode[1] ?? 'I';
  const tertiary = riasecCode[2] ?? 'C';

  // P143j: وزن‌های هر بُعد RIASEC برای AI
  const aiWeights: Record<string, number> = {
    I: 35, // Investigative — تحلیل، داده، AI
    R: 20, // Realistic — فنی، مهندسی
    A: 15, // Artistic — خلاقیت، طراحی
    E: 15, // Enterprising — کارآفرینی، مدیریت
    S: 10, // Social — خدمات، آموزش
    C: 5,  // Conventional — سازماندهی
  };

  // P143j: محاسبه پایه از ۳ حرف
  let score = aiWeights[primary] ?? 10;
  score += (aiWeights[secondary] ?? 5) * 0.5;
  score += (aiWeights[tertiary] ?? 3) * 0.25;

  // P143j: شناسایی کلمات کلیدی AI در id
  const aiKeywords = [
    'software', 'developer', 'data', 'ai', 'ml', 'cloud', 'devops',
    'security', 'blockchain', 'fintech', 'robotics', 'embedded',
    'cyber', 'intelligence', 'analyst', 'engineer', 'architect',
    'scientist', 'programmer', 'tech', 'digital', 'automation',
  ];
  const idLower = id.toLowerCase();
  for (const kw of aiKeywords) {
    if (idLower.includes(kw)) {
      score += 10;
    }
  }

  // P143j: نرمال‌سازی به ۰-۱۰۰
  return Math.min(100, Math.max(0, Math.round(score * 1.2)));
}

// P143o: layoutByGalaxy — orbitRadius تصادفی بین دو مدار (نه ثابت)
export interface OrbitData {
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
}

// P181: Spiral arms — ۳ بازو با ۱۲۰° اختلاف
const SPIRAL_ARMS = 3;
const SPIRAL_TIGHTNESS = 0.8; // هرچه بیشتر، مارپیچ تنگ‌تر

function getSpiralArmOffset(index: number, total: number): number {
  const armIndex = index % SPIRAL_ARMS;
  return (armIndex * 2 * Math.PI) / SPIRAL_ARMS;
}

function getSpiralAngle(radius: number, baseAngle: number): number {
  // مارپیچ لگاریتمی: angle = baseAngle + tightness * ln(radius)
  return baseAngle + SPIRAL_TIGHTNESS * Math.log(radius + 1);
}

const GOLDEN_ANGLE = 137.5 * (Math.PI / 180); // ۲.۳۹۹ rad

// P143o: محدوده شعاع هر دسته (min, max)
const ORBIT_RANGES: Array<[number, number]> = [
  [4, 9],    // AI > 70 (نزدیک خورشید)
  [9, 17],   // 40 < AI ≤ 70
  [17, 28],  // AI ≤ 40 (دور)
];

export function layoutByGalaxy(
  match: number,
  id: string,
  riasecCode: string,
  index: number,
  _total: number,
): OrbitData {
  const seed = hashString(id);
  const aiRelevance = computeAiRelevance(riasecCode, id);

  // P143o: انتخاب دسته بر اساس AI relevance
  let orbitIndex: number;
  if (aiRelevance > 70) orbitIndex = 0;
  else if (aiRelevance > 40) orbitIndex = 1;
  else orbitIndex = 2;

  // P143o: شعاع تصادفی پایدار بین min و max (نه ثابت)
  const [minR, maxR] = ORBIT_RANGES[orbitIndex];
  const radiusJitter = (seed % 10000) / 10000; // 0-1
  const orbitRadius = minR + radiusJitter * (maxR - minR);

  // P181-fix3: توزیع یکنواخت در هر مدار — بر اساس شماره ستاره در همان مدار
  // ابتدا مدار را تعیین می‌کنیم، سپس زاویه را بر اساس موقعیت در آن مدار محاسبه می‌کنیم
  const orbitCounts = [0, 0, 0]; // تعداد ستاره‌ها در هر مدار
  // این آرایه باید از خارج پر شود — اما چون layoutByGalaxy مستقل است،
  // از یک روش ساده استفاده می‌کنیم: زاویه = (index % 70) / 70 * 2π
  // این تضمین می‌کند که در هر ۷۰ ستاره، زاویه یکنواخت پخش شود
  const angleInOrbit = (index % 70) / 70;
  const baseAngle = angleInOrbit * Math.PI * 2;
  const angleJitter = ((seed % 1000) / 1000 - 0.5) * 0.1; // ±0.05 rad
  const orbitAngle = baseAngle + angleJitter;

  // P143o: سرعت بر اساس شعاع (نزدیک‌تر سریع‌تر) + jitter
  const baseSpeed = 1.2 / (orbitRadius + 1);
  const speedJitter = 0.7 + ((seed % 60) / 100); // 0.7-1.3
  const orbitSpeed = baseSpeed * speedJitter;

  return {
    orbitRadius,
    orbitAngle,
    orbitSpeed,
  };
}