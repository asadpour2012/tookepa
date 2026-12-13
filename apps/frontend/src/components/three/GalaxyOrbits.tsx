'use client';

// P143i: GalaxyOrbits — ۳ حلقه مدار (شعاع 5، 12، 20)
import * as THREE from 'three';

const ORBITS = [
  { radius: 5, color: '#FFD700', opacity: 0.15 },
  { radius: 12, color: '#FFA500', opacity: 0.1 },
  { radius: 20, color: '#FF6B00', opacity: 0.08 },
];

export function GalaxyOrbits() {
  return (
    <>
      {ORBITS.map((orbit, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[orbit.radius - 0.05, orbit.radius + 0.05, 128]} />
          <meshBasicMaterial
            color={orbit.color}
            transparent
            opacity={orbit.opacity}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}