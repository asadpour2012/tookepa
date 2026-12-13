'use client';

// P143f: گرادیان رادیال — #82215d (پایین-راست) → #392969 (بالا-چپ)
import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export function GradientBackground() {
  const { scene } = useThree();

  useMemo(() => {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // P143f: رادیال از پایین-راست (size, size) به بالا-چپ (0, 0)
    // مرکز گرادیان در پایین-راست، شعاع تا بالا-چپ
    const gradient = ctx.createRadialGradient(
      size, size, 0,          // مرکز: پایین-راست
      size, size, size * 1.4, // شعاع تا بالا-چپ
    );
    gradient.addColorStop(0, '#82215d');   // پایین-راست (نزدیک مرکز)
    gradient.addColorStop(0.6, '#5c2460'); // میانه
    gradient.addColorStop(1, '#392969');   // بالا-چپ (دور از مرکز)

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    scene.background = tex;
  }, [scene]);

  return null;
}