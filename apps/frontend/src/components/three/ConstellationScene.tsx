'use client';

// P143d-fix2: ConstellationScene — GradientBackground (CanvasTexture) + TwinklingParticles + GlowStars
import { useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CONSTELLATION_NODES } from '@/lib/constellation-data';
import { GlowStars } from './GlowStars';
import { TwinklingParticles } from './TwinklingParticles';
import { GradientBackground } from './GradientBackground';
import { GalaxySun } from './GalaxySun';
import { GalaxyOrbits } from './GalaxyOrbits';
import { StarConnector } from './StarConnector';
import { useConstellationStore } from '@/store/constellation-store';

function SceneContent() {
  const selectedStar = useConstellationStore((s) => s.selectedStar);
  const viewportWidth = useThree((state) => state.size.width);
  const particleCount = viewportWidth < 768 ? 400 : 800;

  return (
    <>
      <ambientLight intensity={0.2} />
      <GalaxySun />
      <GalaxyOrbits />
      <TwinklingParticles count={particleCount} />
      <GlowStars nodes={CONSTELLATION_NODES} />
      <StarConnector />
      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        minDistance={10}
        maxDistance={80}
        autoRotate={!selectedStar}
        autoRotateSpeed={0.3}
      />
      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={0.4}
          luminanceSmoothing={0.9}
          intensity={1.5}
          mipmapBlur={false}
        />
      </EffectComposer>
    </>
  );
}

export function ConstellationScene({ onReady }: { onReady?: () => void }) {
  const [animate, setAnimate] = useState(false);

  return (
    <Canvas
      frameloop={animate ? 'always' : 'demand'}
      onCreated={() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setAnimate(true);
            onReady?.();
          });
        });
      }}
      camera={{ position: [0, 18, 40], fov: 55, near: 0.1, far: 200 }}
      gl={{
        antialias: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
        outputColorSpace: THREE.SRGBColorSpace,
        powerPreference: 'high-performance',
        alpha: false,
      }}
      dpr={[1, 1.25]}
      className="!absolute inset-0"
    >
      <GradientBackground />
      <SceneContent />
    </Canvas>
  );
}