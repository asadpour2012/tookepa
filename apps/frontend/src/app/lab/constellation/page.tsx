'use client';

import { useEffect, useState } from 'react';

import { ConstellationClient } from '@/components/three/ConstellationClient';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';
import { useLocale } from '@/i18n/LocaleProvider';

export default function ConstellationPage() {
  const { locale, direction } = useLocale();
  const [captureMode, setCaptureMode] = useState(false);

  useEffect(() => {
    setCaptureMode(
      new URLSearchParams(window.location.search).get('galaxy-capture') === '1',
    );
  }, []);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#1A1A2E]" dir={direction}>
      {captureMode && (
        <button
          type="button"
          onClick={() => {
            const canvas = document.querySelector<HTMLCanvasElement>('canvas');

            if (!canvas) {
              window.alert('Canvas کهکشان هنوز آماده نشده است.');
              return;
            }

            try {
              const link = document.createElement('a');
              link.href = canvas.toDataURL('image/png');
              link.download = `tookepa-galaxy-${window.innerWidth}x${window.innerHeight}.png`;
              document.body.appendChild(link);
              link.click();
              link.remove();
            } catch (error) {
              console.error('Galaxy capture failed:', error);
              window.alert('ثبت تصویر ناموفق بود. لطفاً دوباره تلاش کن.');
            }
          }}
          className="fixed start-4 top-4 z-[100] rounded-xl border border-white/25 bg-[#39296a]/95 px-5 py-3 text-sm font-bold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-[#83205e]"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            <span>{locale === 'fa' ? 'ذخیره تصویر کهکشان' : locale === 'ar' ? 'حفظ صورة المجرة' : locale === 'zh' ? '保存星系图像' : 'Save galaxy image'}</span>
          </span>
        </button>
      )}

      <ConstellationClient />
      <StarDetailPanel />
    </div>
  );
}