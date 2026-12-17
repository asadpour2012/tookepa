'use client';

// P143s: StarDetailPanel — تیپ شخصیتی، تقاضا، مهارت‌ها، IQ (بدون حقوق)
import { useConstellationStore } from '@/store/constellation-store';

const DEMAND_LABELS = { HIGH: 'تقاضای بالا', MID: 'تقاضای متوسط', LOW: 'تقاضای کم' };
const DEMAND_COLORS = { HIGH: 'text-green-400', MID: 'text-yellow-400', LOW: 'text-red-400' };

const IQ_LABELS = { HIGH: 'بالا', MID: 'متوسط', LOW: 'ضعیف' };
const IQ_COLORS = { HIGH: 'text-green-400', MID: 'text-yellow-400', LOW: 'text-blue-400' };

const RIASEC_FA: Record<string, string> = {
  R: 'واقع‌گرا', I: 'جستجوگر', A: 'هنری', S: 'اجتماعی', E: 'متهور', C: 'منظم',
};

export function StarDetailPanel() {
  const selectedStar = useConstellationStore((s) => s.selectedStar);
  const selectStar = useConstellationStore((s) => s.selectStar);

  if (!selectedStar) return null;

  const personality = selectedStar.riasecCode
    .split('')
    .map((c) => RIASEC_FA[c] ?? c)
    .join(' - ');

  return (
    <div
      id="star-detail-panel"
      className="liquid-glass-strong absolute left-6 top-1/2 z-10 w-80 -translate-y-1/2 rounded-2xl p-6 text-white"
    >
      <button
        onClick={() => selectStar(null)}
        className="absolute left-4 top-4 text-white/40 hover:text-white"
      >
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m18 6-12 12M6 6l12 12" />
        </svg>
      </button>
      <h3 className="mb-2 text-xl font-light">{selectedStar.label}</h3>

      {/* P143s: تیپ شخصیتی */}
      <div className="mb-4">
        <span className="text-xs text-white/40">تیپ شخصیتی:</span>
        <p className="mt-1 text-sm">{personality}</p>
      </div>

      {/* P143t: شرایط بازار */}
      <div className="mb-4 flex justify-between text-sm">
        <span className="text-white/40">شرایط بازار:</span>
        <span className={DEMAND_COLORS[selectedStar.demand]}>
          {DEMAND_LABELS[selectedStar.demand]}
        </span>
      </div>

      {/* P143s: IQ مورد نیاز */}
      <div className="mb-4 flex justify-between text-sm">
        <span className="text-white/40">IQ مورد نیاز:</span>
        <span className={IQ_COLORS[selectedStar.iqLevel]}>
          {IQ_LABELS[selectedStar.iqLevel]}
        </span>
      </div>

      {/* P143s: مهارت‌های لازم */}
      <div className="mb-4">
        <span className="text-xs text-white/40">مهارت‌های لازم:</span>
        <div className="mt-1 flex flex-wrap gap-1">
          {selectedStar.skills.map((s) => (
            <span key={s} className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{s}</span>
          ))}
        </div>
      </div>

    </div>
  );
}