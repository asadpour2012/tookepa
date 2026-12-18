'use client';

// P143r-fix2: StarConnector — unproject موقعیت پنل از DOM به فضای سه‌بعدی
import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useConstellationStore } from '@/store/constellation-store';

export function StarConnector() {
  const selectedStar = useConstellationStore((s) => s.selectedStar);
  const { camera, size } = useThree();

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    return geo;
  }, []);

  const material = useMemo(
    () => new THREE.LineBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.6 }),
    [],
  );

  const line = useMemo(() => new THREE.Line(geometry, material), [geometry, material]);

  useFrame((state) => {
    if (!selectedStar) return;
    const t = state.clock.getElapsedTime();

    // P143r-fix2: موقعیت فعلی ستاره
    const angle = selectedStar.orbitAngle + t * selectedStar.orbitSpeed;
    const starX = Math.cos(angle) * selectedStar.orbitRadius;
    const starZ = Math.sin(angle) * selectedStar.orbitRadius;

    // P143r-fix2: موقعیت پنل از DOM (مرکز لبه راست پنل)
    const panelEl = document.getElementById('star-detail-panel');
    let targetX = 0, targetY = 0, targetZ = 0;
    if (panelEl) {
      const rect = panelEl.getBoundingClientRect();
      // Mobile panel is anchored at the bottom; desktop panel uses the
      // logical start edge, which changes with the active text direction.
      const isMobileBottomPanel = rect.top > size.height * 0.55;
      const isRTL = document.documentElement.dir === 'rtl';
      const panelX = isMobileBottomPanel
        ? rect.left + rect.width / 2
        : isRTL ? rect.left : rect.right;
      const panelY = isMobileBottomPanel
        ? rect.top
        : rect.top + rect.height / 2;
      // P143r-fix2: تبدیل به NDC (0-1 → -1..1)
      const ndcX = (panelX / size.width) * 2 - 1;
      const ndcY = -(panelY / size.height) * 2 + 1;
      // P143r-fix2: unproject به فضای سه‌بعدی
      const v = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
      targetX = v.x;
      targetY = v.y;
      targetZ = v.z;
    }

    const pos = geometry.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, starX, 0, starZ);
    pos.setXYZ(1, targetX, targetY, targetZ);
    pos.needsUpdate = true;
  });

  if (!selectedStar) return null;

  return <primitive object={line} />;
}