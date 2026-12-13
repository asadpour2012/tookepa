'use client';

<<<<<<< HEAD
import { ConstellationClient } from '@/components/three/ConstellationClient';

export default function ConstellationPage() {
  return (
    <div className="w-full h-screen">
      <ConstellationClient />
=======
// P143a-fix5: صفحه نمایش صورت‌فلکی — wrapper Client (بدون next/dynamic)
import { ConstellationClient } from '@/components/three/ConstellationClient';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

export default function ConstellationPage() {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#1A1A2E]" dir="rtl">
      <ConstellationClient />
      <StarDetailPanel />
      <div className="pointer-events-none absolute bottom-6 right-6 z-10 text-xs text-white/30">
        برای چرخش بکشید — برای انتخاب ستاره کلیک کنید
      </div>
>>>>>>> recovery-branch
    </div>
  );
}