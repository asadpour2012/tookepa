'use client';

// P143a-rollback: InstancedStars — دایره (sphereGeometry) — حالت کارکرد قبلی
import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StarNode } from '@/lib/constellation-data';
import { useConstellationStore } from '@/store/constellation-store';

interface InstancedStarsProps {
  nodes: StarNode[];
}

export function InstancedStars({ nodes }: InstancedStarsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const selectStar = useConstellationStore((s) => s.selectStar);
  const hoverStar = useConstellationStore((s) => s.hoverStar);
  const selectedStar = useConstellationStore((s) => s.selectedStar);
  const { camera, raycaster, pointer } = useThree();

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    nodes.forEach((node, i) => {
      dummy.position.set(...node.position);
      dummy.scale.setScalar(node.size);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
      meshRef.current!.setColorAt(i, new THREE.Color(node.color));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [nodes, dummy]);

  const baseScale = useMemo(() => nodes.map((n) => n.size), [nodes]);
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    nodes.forEach((node, i) => {
      const pulse = 1 + Math.sin(t * 1.5 + i * 0.3) * 0.15;
      const isSelected = selectedStar?.id === node.id;
      const scale = baseScale[i] * pulse * (isSelected ? 1.6 : 1);
      dummy.position.set(...node.position);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  useFrame(() => {
    if (!meshRef.current) return;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(meshRef.current);
    if (hits.length > 0 && hits[0].instanceId !== undefined) {
      hoverStar(nodes[hits[0].instanceId].id);
    } else {
      hoverStar(null);
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, nodes.length]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.instanceId !== undefined) {
          selectStar(nodes[e.instanceId]);
        }
      }}
    >
      <sphereGeometry args={[1, 12, 12]} />
      <meshStandardMaterial
        vertexColors
        emissive="#ffffff"
        emissiveIntensity={0.8}
        toneMapped={false}
        transparent
        opacity={0.95}
      />
    </instancedMesh>
  );
}