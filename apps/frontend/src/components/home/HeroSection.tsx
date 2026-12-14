'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

const ConstellationScene = dynamic(
  () => import('@/components/three/ConstellationScene').then((m) => m.ConstellationScene),
  { ssr: false }
);

export function HeroSection() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="relative h-screen w-full overflow-hidden">
      {mounted && (
        <div className="absolute inset-0 z-0">
          <ConstellationScene />
        </div>
      )}
      <StarDetailPanel />
    </section>
  );
}