'use client';

// P143d-fix: GlowStars — Sprite (همیشه رو به دوربین) به جای plane
// Sprite هرگز به خط تبدیل نمی‌شود
import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { StarNode } from '@/lib/constellation-data';
import { useConstellationStore } from '@/store/constellation-store';

interface GlowStarsProps {
  nodes: StarNode[];
}

// P143d-fix: بافت شعاعی
function createGlowTexture(): THREE.Texture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.15, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.4)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,0.1)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function GlowStars({ nodes }: GlowStarsProps) {
  const spriteRefs = useRef<THREE.Sprite[]>([]);
  const selectStar = useConstellationStore((s) => s.selectStar);
  const hoverStar = useConstellationStore((s) => s.hoverStar);
  const selectedStar = useConstellationStore((s) => s.selectedStar);
  const hoveredStarRef = useRef<string | null>(null);

  const updateHoveredStar = (id: string | null) => {
    if (hoveredStarRef.current === id) return;
    hoveredStarRef.current = id;
    hoverStar(id);
  };

  const glowTexture = useMemo(() => createGlowTexture(), []);

  // P143k: تنظیم مقیاس و رنگ (موقعیت در useFrame)
  useEffect(() => {
    nodes.forEach((node, i) => {
      const sprite = spriteRefs.current[i];
      if (!sprite) return;
      sprite.scale.setScalar(node.size * 3);
      sprite.material.color = new THREE.Color(node.color);
      // P181-fix: تنظیم موقعیت اولیه روی مدار (قبل از اولین useFrame)
      sprite.position.x = Math.cos(node.orbitAngle) * node.orbitRadius;
      sprite.position.z = Math.sin(node.orbitAngle) * node.orbitRadius;
    });
  }, [nodes]);

  // P143k: چرخش حول خورشید + pulse
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    nodes.forEach((node, i) => {
      const sprite = spriteRefs.current[i];
      if (!sprite) return;
      // P143k: زاویه = اولیه + سرعت * زمان
      const angle = node.orbitAngle + t * node.orbitSpeed;
      sprite.position.x = Math.cos(angle) * node.orbitRadius;
      sprite.position.z = Math.sin(angle) * node.orbitRadius;
      // P143k: pulse
      const pulse = 1 + Math.sin(t * 1.5 + i * 0.3) * 0.2;
      const isSelected = selectedStar?.id === node.id;
      sprite.scale.setScalar(node.size * 3 * pulse * (isSelected ? 2.2 : 1));
    });
  });


  return (
    <>
      {nodes.map((node, i) => (
        <sprite
          key={node.id}
          ref={(el) => { if (el) spriteRefs.current[i] = el; }}
          userData={{ nodeId: node.id }}
          onPointerOver={(e) => {
            e.stopPropagation();
            updateHoveredStar(node.id);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            if (hoveredStarRef.current === node.id) {
              updateHoveredStar(null);
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            selectStar(node);
          }}
        >
          <spriteMaterial
            map={glowTexture}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      ))}
    </>
  );
}