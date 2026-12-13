// P143h: layoutByRiasec — موقعیت سه‌بعدی از ۶ بُعد RIASEC + hash(id) برای جلوگیری از هم‌پوشانی
// طبق مدل hexagonal RIASEC (Holland) — شغل‌های مشابه نزدیک، متفاوت دور
// R=0°, I=60°, A=120°, S=180°, E=240°, C=300° (شش‌ضلعی)

const RIASEC_ANGLES: Record<string, number> = {
  R: 0,
  I: 60,
  A: 120,
  S: 180,
  E: 240,
  C: 300,
};

// P143h: hash پایدار از id (djb2 ساده) — برای پراکندگی تصادفی
function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

// P143h: شبه‌تصادفی پایدار از seed (0-1)
function seededRandom(seed: number, offset: number): number {
  const x = Math.sin(seed * 12.9898 + offset * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// P143h: امضا تغییر کرد — (riasecCode, id) به جای (riasecCode, index, total)
export function layoutByRiasec(
  riasecCode: string,
  id: string,
): [number, number, number] {
  const primary = riasecCode[0] ?? 'R';
  const secondary = riasecCode[1] ?? 'I';
  const tertiary = riasecCode[2] ?? 'C';

  const primaryAngle = (RIASEC_ANGLES[primary] ?? 0) * (Math.PI / 180);
  const secondaryAngle = (RIASEC_ANGLES[secondary] ?? 60) * (Math.PI / 180);
  const tertiaryAngle = (RIASEC_ANGLES[tertiary] ?? 0) * (Math.PI / 180);

  // P143h: seed از id — هر شغل موقعیت منحصربه‌فرد
  const seed = hashString(id);
  const r1 = seededRandom(seed, 1); // 0-1
  const r2 = seededRandom(seed, 2);
  const r3 = seededRandom(seed, 3);

  // P143h: شعاع اصلی 8-14 (پراکندگی تصادفی، نه index)
  const primaryRadius = 8 + r1 * 6;
  // P143h: شعاع فرعی 2-5 (پراکندگی تصادفی)
  const secondaryRadius = 2 + r2 * 3;

  const x =
    Math.cos(primaryAngle) * primaryRadius +
    Math.cos(secondaryAngle) * secondaryRadius;
  const z =
    Math.sin(primaryAngle) * primaryRadius +
    Math.sin(secondaryAngle) * secondaryRadius;

  // P143h: ارتفاع 2-6 (پراکندگی تصادفی)
  const y = Math.sin(tertiaryAngle) * 1.5 + (r3 - 0.5) * 6;

  // P143h: jitter کوچک برای جلوگیری از هم‌پوشانی دقیق
  const jitterX = (seededRandom(seed, 4) - 0.5) * 1.5;
  const jitterZ = (seededRandom(seed, 5) - 0.5) * 1.5;

  return [x + jitterX, y, z + jitterZ];
}

// P143b: محاسبه شباهت دو شغل (برای اتصال خودکار)
export function riasecSimilarity(codeA: string, codeB: string): number {
  if (codeA === codeB) return 1;
  const setA = new Set(codeA.split(''));
  const setB = new Set(codeB.split(''));
  let common = 0;
  setA.forEach((c) => { if (setB.has(c)) common++; });
  return common / Math.max(setA.size, setB.size);
}