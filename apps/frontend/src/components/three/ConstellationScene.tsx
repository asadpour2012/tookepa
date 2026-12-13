'use client';

// P143d-fix2: ConstellationScene — GradientBackground (CanvasTexture) + TwinklingParticles + GlowStars
import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CONSTELLATION_NODES, CONSTELLATION_EDGES } from '@/lib/constellation-data';
import { layoutByGalaxy } from '@/lib/galaxy-layout';
import { GlowStars } from './GlowStars';
import { InstancedConnections } from './InstancedConnections';
import { TwinklingParticles } from './TwinklingParticles';
import { GradientBackground } from './GradientBackground';
import { GalaxySun } from './GalaxySun';
import { GalaxyOrbits } from './GalaxyOrbits';
import { StarConnector } from './StarConnector';
import { useConstellationStore } from '@/store/constellation-store';

function SceneContent() {
  const selectedStar = useConstellationStore((s) => s.selectedStar);

  // P181-fix: محاسبه position از orbitRadius و orbitAngle برای هر ستاره
  const nodesWithPosition = useMemo(() => {
    return CONSTELLATION_NODES.map((node, index) => {
      const orbit = layoutByGalaxy(
        node.match,
        node.id,
        node.riasecCode,
        index,
        CONSTELLATION_NODES.length
      );
      const x = Math.cos(orbit.orbitAngle) * orbit.orbitRadius;
      const z = Math.sin(orbit.orbitAngle) * orbit.orbitRadius;
      const y = (node.match - 50) / 50 * 2; // ارتفاع بر اساس match
      return {
        ...node,
        position: [x, y, z] as [number, number, number],
        orbitRadius: orbit.orbitRadius,
        orbitAngle: orbit.orbitAngle,
        orbitSpeed: orbit.orbitSpeed,
      };
    });
  }, []);

  return (
    <>
      <ambientLight intensity={0.2} />
      <GalaxySun />
      <GalaxyOrbits />
      <TwinklingParticles count={1500} />
      <GlowStars nodes={nodesWithPosition} />
      <StarConnector />
      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        minDistance={10}
        maxDistance={80}
        autoRotate={!selectedStar}
        autoRotateSpeed={0.3}
      />
      <EffectComposer>
        <Bloom luminanceThreshold={0.4} luminanceSmoothing={0.9} intensity={1.8} mipmapBlur />
      </EffectComposer>
    </>
  );
}

// P143d: پس‌زمینه گرادیان #82215d → #392969 (ShaderMaterial)
function GalaxyGradientBackground() {
  const uniforms = useMemo(
    () => ({
      colorBottom: { value: new THREE.Color('#82215d') },
      colorTop: { value: new THREE.Color('#392969') },
    }),
    [],
  );
  return (
    <mesh scale={[200, 200, 1]} position={[0, 0, -80]}>
      <planeGeometry />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 colorBottom;
          uniform vec3 colorTop;
          varying vec2 vUv;
          void main() {
            vec3 color = mix(colorBottom, colorTop, vUv.y);
            gl_FragColor = vec4(color, 1.0);
          }
        `}
        depthWrite={false}
      />
    </mesh>
  );
}

export function ConstellationScene() {
  return (
    <Canvas
      camera={{ position: [0, 18, 40], fov: 55, near: 0.1, far: 200 }}
      gl={{
        antialias: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
        outputColorSpace: THREE.SRGBColorSpace,
        powerPreference: 'high-performance',
        alpha: false,
      }}
      dpr={[1, 1.5]}
      className="!absolute inset-0"
    >
      <GradientBackground />
      <SceneContent />
    </Canvas>
  );
}