'use client';

import { useState, useEffect } from 'react';
import { ConstellationScene } from '@/components/three/ConstellationScene';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

export function HeroSection() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section
      className="relative h-screen w-full overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #82215d 0%, #392969 100%)',
      }}
    >
      {mounted && (
        <div className="absolute inset-0 z-0">
          <ConstellationScene />
        </div>
      )}
      {/* لایه محو سفید در پایین کهکشان — انتقال نامحسوس به بخش بعدی */}
      <div
        className="absolute bottom-0 left-0 right-0 h-64 z-10 pointer-events-none"
        style={{
          background: 'linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.3) 40%, rgba(255,255,255,0.7) 70%, #ffffff 100%)',
        }}
      />
      <StarDetailPanel />
    </section>
  );
}