'use client';

import { useConstellationStore } from '@/store/constellation-store';
import { useLocale } from '@/i18n/LocaleProvider';
import {
  getConstellationJobTitle,
  getConstellationPersonalityLabel,
  getConstellationSkillLabel,
  getConstellationUiLabels,
} from '@/lib/constellation-localization';

const DEMAND_COLORS = {
  HIGH: 'text-green-400',
  MID: 'text-yellow-400',
  LOW: 'text-red-400',
};

const IQ_COLORS = {
  HIGH: 'text-green-400',
  MID: 'text-yellow-400',
  LOW: 'text-blue-400',
};

export function StarDetailPanel() {
  const selectedStar = useConstellationStore((s) => s.selectedStar);
  const selectStar = useConstellationStore((s) => s.selectStar);
  const { locale, direction } = useLocale();
  const labels = getConstellationUiLabels(locale);

  if (!selectedStar) return null;

  const jobTitle = getConstellationJobTitle(
    selectedStar.id,
    selectedStar.label,
    locale,
  );
  const personality = getConstellationPersonalityLabel(
    selectedStar.riasecCode,
    locale,
  );

  return (
    <section
      id="star-detail-panel"
      dir={direction}
      aria-label={labels.personality}
      className="liquid-glass-strong absolute inset-x-4 bottom-4 z-10 max-h-[min(70dvh,32rem)] overflow-y-auto rounded-2xl p-5 text-white shadow-2xl sm:inset-x-auto sm:start-6 sm:top-1/2 sm:bottom-auto sm:w-80 sm:max-h-[calc(100dvh-3rem)] sm:-translate-y-1/2 sm:p-6"
    >
      <button
        type="button"
        onClick={() => selectStar(null)}
        aria-label={labels.close}
        className="absolute end-4 top-4 rounded-full p-1 text-white/55 transition-colors hover:bg-white/10 hover:text-white"
      >
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m18 6-12 12M6 6l12 12" />
        </svg>
      </button>

      <h3 className="mb-5 pe-8 text-xl font-semibold leading-relaxed">
        {jobTitle}
      </h3>

      <div className="mb-4">
        <span className="text-xs text-white/55">{labels.personality}</span>
        <p className="mt-1 text-sm leading-relaxed">{personality}</p>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-white/55">{labels.demandTitle}</span>
        <span className={`shrink-0 font-medium ${DEMAND_COLORS[selectedStar.demand]}`}>
          {labels.demand[selectedStar.demand]}
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-white/55">{labels.iqTitle}</span>
        <span className={`shrink-0 font-medium ${IQ_COLORS[selectedStar.iqLevel]}`}>
          {labels.iq[selectedStar.iqLevel]}
        </span>
      </div>

      <div className="mb-1">
        <span className="text-xs text-white/55">{labels.skills}</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {selectedStar.skills.map((skill) => (
            <span
              key={skill}
              className="max-w-full break-words rounded-full border border-white/10 bg-white/[0.08] px-3 py-1 text-xs leading-relaxed text-white/90"
            >
              {getConstellationSkillLabel(skill, locale)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}