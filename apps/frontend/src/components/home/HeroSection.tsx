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