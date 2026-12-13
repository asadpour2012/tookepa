'use client';

// P143d: ذرات کهکشانی — دایره‌های کم‌نور که به‌صورت تصادفی محو و پرنور می‌شوند
// شبیه‌سازی کهکشان: هر ذره یک عمر دارد، با محو شدن حذف و با ذره جدید جایگزین می‌شود
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PARTICLE_COUNT = 800;

interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  baseSize: number;
}

export function GalaxyParticles() {
  const pointsRef = useRef<THREE.Points>(null);
  const positionsRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const sizesRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT));

  const particles = useMemo<Particle[]>(() => {
    const arr: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const r = 8 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const pos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta) * 0.3, // کهکشان مسطح
        r * Math.cos(phi),
      );
      arr.push({
        position: pos,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.002,
          (Math.random() - 0.5) * 0.001,
          (Math.random() - 0.5) * 0.002,
        ),
        life: Math.random(),
        maxLife: 0.5 + Math.random() * 1.5,
        baseSize: 0.05 + Math.random() * 0.15,
      });
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const positions = positionsRef.current;
    const sizes = sizesRef.current;
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      p.life += dt;
      // P143d: حرکت آرام
      p.position.addScaledVector(p.velocity, dt * 60);

      // P143d: اگر عمر تمام شد، ذره جدید (پرنورتر) جایگزین
      if (p.life > p.maxLife) {
        const r = 8 + Math.random() * 30;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        p.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta) * 0.3,
          r * Math.cos(phi),
        );
        p.life = 0;
        p.maxLife = 0.5 + Math.random() * 1.5;
        p.baseSize = 0.05 + Math.random() * 0.15;
      }

      // P143d: اندازه بر اساس عمر (چرخه: کوچک → بزرگ → کوچک)
      const lifeRatio = p.life / p.maxLife;
      const fade = Math.sin(lifeRatio * Math.PI); // 0→1→0
      positions[i * 3] = p.position.x;
      positions[i * 3 + 1] = p.position.y;
      positions[i * 3 + 2] = p.position.z;
      sizes[i] = p.baseSize * (0.3 + fade * 0.7);
    }

    if (pointsRef.current) {
      const geo = pointsRef.current.geometry;
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.size as THREE.BufferAttribute).needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positionsRef.current, 3]}
        />
        <bufferAttribute
          attach="attributes-size"
          args={[sizesRef.current, 1]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={1}
        color="#ffffff"
        sizeAttenuation
        transparent
        opacity={0.6}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}