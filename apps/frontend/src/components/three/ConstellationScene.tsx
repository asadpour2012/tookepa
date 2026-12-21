'use client';

// P143d-fix2: ConstellationScene — GradientBackground (CanvasTexture) + TwinklingParticles + GlowStars
import { useEffect, useState } from 'react';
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
        enableRotate
        enableZoom
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.8}
        zoomSpeed={1}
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
  const [pageLoaded, setPageLoaded] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const markPageLoaded = () => setPageLoaded(true);

    if (document.readyState === 'complete') {
      markPageLoaded();
    } else {
      window.addEventListener('load', markPageLoaded, { once: true });
    }

    return () => {
      window.removeEventListener('load', markPageLoaded);
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => {
      setReducedMotion(mediaQuery.matches);
    };

    updateMotionPreference();
    mediaQuery.addEventListener('change', updateMotionPreference);

    return () => {
      mediaQuery.removeEventListener('change', updateMotionPreference);
    };
  }, []);

  const animate = pageLoaded && sceneReady && !reducedMotion;

  return (
    <Canvas
      frameloop={animate ? 'always' : 'demand'}
      onCreated={() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setSceneReady(true);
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
      className="!absolute inset-0 touch-pan-y"
    >
      <GradientBackground />
      <SceneContent />
    </Canvas>
  );
}