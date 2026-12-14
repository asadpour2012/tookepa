'use client';

import dynamic from 'next/dynamic';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

const ConstellationScene = dynamic(
  () => import('@/components/three/ConstellationScene').then((m) => m.ConstellationScene),
  { ssr: false }
);

export function HeroSection() {
  return (
    <section className="relative h-screen w-full overflow-hidden">
      <div className="absolute inset-0 z-0">
        <ConstellationScene />
      </div>
      <StarDetailPanel />
    </section>
  );
}