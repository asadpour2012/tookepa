'use client';

import { ConstellationClient } from '@/components/three/ConstellationClient';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

export default function ConstellationPage() {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#1A1A2E]" dir="rtl">
      <ConstellationClient />
      <StarDetailPanel />
    </div>
  );
}