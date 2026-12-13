'use client';

import dynamic from 'next/dynamic';

const ConstellationScene = dynamic(
  () => import('@/components/three/ConstellationScene').then((m) => m.ConstellationScene),
  { ssr: false }
);

export function GalaxyWrapper() {
  return <ConstellationScene />;
}