'use client';

// P143i: GalaxySun — خورشید مرکزی (نماد AI) با glow
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createSunGlowTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 215, 0, 1)');
  gradient.addColorStop(0.15, 'rgba(255, 215, 0, 0.9)');
  gradient.addColorStop(0.4, 'rgba(255, 165, 0, 0.5)');
  gradient.addColorStop(0.7, 'rgba(255, 100, 0, 0.15)');
  gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function GalaxySun() {
  const sunRef = useRef<THREE.Sprite>(null);
  const glowRef = useRef<THREE.Sprite>(null);
  const sunTexture = useMemo(() => createSunGlowTexture(), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (sunRef.current) {
      const pulse = 1 + Math.sin(t * 2) * 0.05;
      sunRef.current.scale.setScalar(3 * pulse);
    }
    if (glowRef.current) {
      const pulse2 = 1 + Math.sin(t * 1.5 + 1) * 0.1;
      glowRef.current.scale.setScalar(8 * pulse2);
    }
  });

  return (
    <group>
      {/* P143i: هاله بیرونی (بزرگ، کم‌رنگ) */}
      <sprite ref={glowRef} position={[0, 0, 0]}>
        <spriteMaterial
          map={sunTexture}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.6}
        />
      </sprite>
      {/* P143i: خورشید (کوچک‌تر، پرنور) */}
      <sprite ref={sunRef} position={[0, 0, 0]}>
        <spriteMaterial
          map={sunTexture}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={1}
        />
      </sprite>
      {/* P143i: نقطه نور مرکزی */}
      <pointLight position={[0, 0, 0]} intensity={3} color="#FFD700" distance={40} />
    </group>
  );
}