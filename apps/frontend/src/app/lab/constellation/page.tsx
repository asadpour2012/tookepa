'use client';

import { useEffect, useState } from 'react';

import { ConstellationClient } from '@/components/three/ConstellationClient';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

export default function ConstellationPage() {
  const [captureMode, setCaptureMode] = useState(false);

  useEffect(() => {
    setCaptureMode(
      new URLSearchParams(window.location.search).get('galaxy-capture') === '1',
    );
  }, []);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#1A1A2E]" dir="rtl">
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
          className="fixed left-4 top-4 z-[100] rounded-xl border border-white/25 bg-[#39296a]/95 px-5 py-3 text-sm font-bold text-white shadow-lg backdrop-blur-md hover:bg-[#83205e]"
        >
          ذخیره تصویر کهکشان
        </button>
      )}

      <ConstellationClient />
      <StarDetailPanel />
    </div>
  );
}