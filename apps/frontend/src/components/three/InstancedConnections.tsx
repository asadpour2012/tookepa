'use client';

// P143a: InstancedConnections — خطوط اتصال با LineSegments (یک draw call)
// طبق مستندات Three.js برای performance
import { useMemo } from 'react';
import * as THREE from 'three';
import type { StarEdge, StarNode } from '@/lib/constellation-data';
import { useConstellationStore } from '@/store/constellation-store';

interface InstancedConnectionsProps {
  edges: StarEdge[];
  nodes: StarNode[];
}

export function InstancedConnections({ edges, nodes }: InstancedConnectionsProps) {
  const selectedStar = useConstellationStore((s) => s.selectedStar);

  const geometry = useMemo(() => {
    const positions = new Float32Array(edges.length * 2 * 3);
    const colors = new Float32Array(edges.length * 2 * 3);
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    edges.forEach((edge, i) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return;
      const base = i * 6;
      // from
      positions[base] = from.position[0];
      positions[base + 1] = from.position[1];
      positions[base + 2] = from.position[2];
      // to
      positions[base + 3] = to.position[0];
      positions[base + 4] = to.position[1];
      positions[base + 5] = to.position[2];
      // colors
      const fromColor = new THREE.Color(from.color);
      const toColor = new THREE.Color(to.color);
      colors[base] = fromColor.r;
      colors[base + 1] = fromColor.g;
      colors[base + 2] = fromColor.b;
      colors[base + 3] = toColor.r;
      colors[base + 4] = toColor.g;
      colors[base + 5] = toColor.b;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [edges, nodes]);

  const opacity = selectedStar ? 0.08 : 0.25;

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </lineSegments>
  );
}