'use client';

// P143f: TwinklingParticles — چرخه رنگ (fade) + تولد مجدد
// vertexColors + attributes-color: ذره با color=0 نامرئی (حذف) و با موقعیت جدید متولد می‌شود
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createCircleTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface ParticleData {
  basePosition: THREE.Vector3;
  life: number;
  maxLife: number;
  baseBrightness: number;
}

export function TwinklingParticles({ count = 1500 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const circleTexture = useMemo(() => createCircleTexture(), []);

  const { positions, colors, data } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const d: ParticleData[] = [];
    for (let i = 0; i < count; i++) {
      const r = 15 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      // P143f: رنگ اولیه = سفید (پرنور)
      col[i * 3] = 1;
      col[i * 3 + 1] = 1;
      col[i * 3 + 2] = 1;
      d.push({
        basePosition: new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]),
        life: Math.random() * 2,
        maxLife: 1 + Math.random() * 3,
        baseBrightness: 0.4 + Math.random() * 0.6,
      });
    }
    return { positions: pos, colors: col, data: d };
  }, [count]);

  // P143f: چرخه — پرنور → کم‌نور → نامرئی (color=0) → تولد مجدد
  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const colorAttr = pointsRef.current.geometry.getAttribute('color') as THREE.BufferAttribute;
    const posAttr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    if (!colorAttr || !posAttr) return;
    const colArr = colorAttr.array as Float32Array;
    const posArr = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const p = data[i];
      p.life += dt;

      // P143f: اگر عمر تمام شد → تولد مجدد در موقعیت تصادفی
      if (p.life >= p.maxLife) {
        const r = 15 + Math.random() * 30;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        p.basePosition.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        );
        posArr[i * 3] = p.basePosition.x;
        posArr[i * 3 + 1] = p.basePosition.y;
        posArr[i * 3 + 2] = p.basePosition.z;
        p.life = 0;
        p.maxLife = 1 + Math.random() * 3;
        p.baseBrightness = 0.4 + Math.random() * 0.6;
      }

      // P143f: روشنایی = fade-in → اوج → fade-out
      const lifeRatio = p.life / p.maxLife;
      const fade = Math.sin(lifeRatio * Math.PI); // 0 → 1 → 0
      const brightness = p.baseBrightness * fade;
      colArr[i * 3] = brightness;
      colArr[i * 3 + 1] = brightness;
      colArr[i * 3 + 2] = brightness;
    }

    colorAttr.needsUpdate = true;
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={circleTexture}
        size={0.15}
        sizeAttenuation
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}