'use client';

// P143a-fix5: ConstellationClient — wrapper Client Component
// (به جای next/dynamic ssr:false که در App Router Next.js 15 مشکل دارد)
// طبق مستندات Next.js: dynamic ssr:false باید در Client Component باشد
import { ConstellationScene } from './ConstellationScene';

export function ConstellationClient() {
  return <ConstellationScene />;
}