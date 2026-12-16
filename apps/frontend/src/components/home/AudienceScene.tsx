'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line } from '@react-three/drei';
import * as THREE from 'three';

type Variant = 'students' | 'business' | 'career' | 'organization';

function MotionGroup({
  children,
  reduced,
}: {
  children: React.ReactNode;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current || reduced) return;
    group.current.rotation.y += delta * 0.12;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.07;
  });

  return <group ref={group}>{children}</group>;
}

function StudentScene() {
  return (
    <>
      <Float speed={1.2} rotationIntensity={0.45} floatIntensity={0.8}>
        <mesh>
          <icosahedronGeometry args={[0.78, 1]} />
          <meshStandardMaterial color="#a78bfa" roughness={0.25} metalness={0.35} />
        </mesh>
      </Float>
      <mesh rotation={[0.8, 0.3, 0.2]}>
        <torusGeometry args={[1.18, 0.025, 12, 100]} />
        <meshStandardMaterial color="#f0abfc" emissive="#a855f7" emissiveIntensity={0.8} />
      </mesh>
      <Float speed={1.8} floatIntensity={1}>
        <mesh position={[-1.25, 0.65, 0.2]} rotation={[0.4, 0.5, 0.2]}>
          <octahedronGeometry args={[0.3]} />
          <meshStandardMaterial color="#67e8f9" metalness={0.45} roughness={0.2} />
        </mesh>
      </Float>
      <Float speed={1.4} floatIntensity={0.7}>
        <mesh position={[1.2, -0.65, 0.1]}>
          <dodecahedronGeometry args={[0.32]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.25} />
        </mesh>
      </Float>
      {[
        [-1.35, -0.65, -0.2],
        [1.35, 0.75, -0.3],
        [0.2, 1.35, -0.4],
      ].map((position, index) => (
        <mesh key={index} position={position as [number, number, number]}>
          <sphereGeometry args={[0.075, 20, 20]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </>
  );
}

function BusinessScene() {
  const bars = [0.65, 1.05, 0.82, 1.45, 1.8];
  return (
    <>
      <Float speed={0.8} floatIntensity={0.25}>
        <mesh rotation={[0.8, 0.2, 0.4]}>
          <torusGeometry args={[1.05, 0.035, 16, 100]} />
          <meshStandardMaterial color="#a78bfa" emissive="#7c3aed" emissiveIntensity={1.1} />
        </mesh>
      </Float>
      {bars.map((height, index) => (
        <mesh
          key={index}
          position={[-1.15 + index * 0.55, -0.72 + height / 2, 0.25]}
        >
          <boxGeometry args={[0.25, height, 0.22]} />
          <meshStandardMaterial
            color={index === 4 ? '#f0abfc' : '#818cf8'}
            emissive={index === 4 ? '#c026d3' : '#4f46e5'}
            emissiveIntensity={0.45}
            metalness={0.35}
            roughness={0.28}
          />
        </mesh>
      ))}
      <Float speed={1} floatIntensity={0.35}>
        <mesh position={[0, 0.35, 0.25]}>
          <icosahedronGeometry args={[0.35, 1]} />
          <meshStandardMaterial color="#e9d5ff" metalness={0.7} roughness={0.18} />
        </mesh>
      </Float>
      <mesh position={[0, -0.78, 0]}>
        <boxGeometry args={[3.1, 0.035, 0.3]} />
        <meshBasicMaterial color="#c4b5fd" />
      </mesh>
    </>
  );
}

function CareerScene() {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.6, -0.85, 0),
        new THREE.Vector3(-0.9, -0.25, 0.1),
        new THREE.Vector3(-0.2, -0.48, 0.15),
        new THREE.Vector3(0.45, 0.35, 0.2),
        new THREE.Vector3(1.35, 0.85, 0.1),
      ]),
    []
  );
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, 64, 0.035, 10, false), [curve]);
  const nodes = [
    [-1.6, -0.85, 0],
    [-0.9, -0.25, 0.1],
    [-0.2, -0.48, 0.15],
    [0.45, 0.35, 0.2],
    [1.35, 0.85, 0.1],
  ];

  return (
    <>
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#a78bfa" emissive="#7c3aed" emissiveIntensity={1.2} />
      </mesh>
      {nodes.map((position, index) => (
        <Float key={index} speed={1 + index * 0.12} floatIntensity={0.25}>
          <mesh position={position as [number, number, number]}>
            <sphereGeometry args={[index === 4 ? 0.19 : 0.12, 24, 24]} />
            <meshStandardMaterial
              color={index === 4 ? '#f0abfc' : '#67e8f9'}
              emissive={index === 4 ? '#c026d3' : '#0891b2'}
              emissiveIntensity={0.8}
            />
          </mesh>
        </Float>
      ))}
      <Float speed={0.9} floatIntensity={0.5}>
        <mesh position={[0.95, -0.65, -0.15]} rotation={[0.3, 0.4, 0.2]}>
          <octahedronGeometry args={[0.28]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.4} roughness={0.25} />
        </mesh>
      </Float>
    </>
  );
}

function OrganizationScene() {
  const nodes: [number, number, number][] = [
    [0, 0, 0.25],
    [-1.05, 0.65, 0],
    [1.05, 0.65, 0],
    [-1.15, -0.65, 0],
    [1.15, -0.65, 0],
    [0, 1.2, -0.1],
    [0, -1.15, -0.1],
  ];
  const links = nodes.slice(1).map((point) => [nodes[0], point]);

  return (
    <>
      {links.map((points, index) => (
        <Line
          key={index}
          points={points}
          color="#a78bfa"
          lineWidth={1.5}
          transparent
          opacity={0.75}
        />
      ))}
      <Line points={[nodes[1], nodes[5], nodes[2]]} color="#67e8f9" lineWidth={1} transparent opacity={0.5} />
      <Line points={[nodes[3], nodes[6], nodes[4]]} color="#67e8f9" lineWidth={1} transparent opacity={0.5} />
      {nodes.map((position, index) => (
        <Float key={index} speed={0.8 + index * 0.1} floatIntensity={0.35}>
          <mesh position={position}>
            <icosahedronGeometry args={[index === 0 ? 0.24 : 0.14, 1]} />
            <meshStandardMaterial
              color={index === 0 ? '#f0abfc' : index % 2 ? '#818cf8' : '#67e8f9'}
              emissive={index === 0 ? '#c026d3' : '#4f46e5'}
              emissiveIntensity={0.7}
              metalness={0.45}
              roughness={0.2}
            />
          </mesh>
        </Float>
      ))}
    </>
  );
}

export default function AudienceScene({ variant }: { variant: Variant }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  const background =
    variant === 'business'
      ? 'from-slate-950 via-indigo-950 to-slate-900'
      : variant === 'students'
        ? 'from-indigo-950 via-purple-900 to-fuchsia-950'
        : variant === 'career'
          ? 'from-slate-950 via-blue-950 to-violet-950'
          : 'from-slate-950 via-indigo-950 to-cyan-950';

  return (
    <div className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${background}`}>
      <div className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(circle at 50% 45%, rgba(196,181,253,.42), transparent 58%)',
        }}
      />
      <Canvas
        camera={{ position: [0, 0, 5], fov: 42 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={1.15} />
        <pointLight position={[3, 3, 4]} intensity={35} color="#c4b5fd" />
        <pointLight position={[-3, -2, 2]} intensity={18} color="#67e8f9" />
        <MotionGroup reduced={reduced}>
          {variant === 'students' && <StudentScene />}
          {variant === 'business' && <BusinessScene />}
          {variant === 'career' && <CareerScene />}
          {variant === 'organization' && <OrganizationScene />}
        </MotionGroup>
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/25 to-transparent" />
      <div className="pointer-events-none absolute right-5 top-5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md">
        TOOKEPA · {variant === 'students' ? 'DISCOVER' : variant === 'business' ? 'INSIGHT' : variant === 'career' ? 'GROWTH' : 'CONNECT'}
      </div>
    </div>
  );
}
