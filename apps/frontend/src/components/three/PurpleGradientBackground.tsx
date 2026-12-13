'use client';

// P143d: گرادیان پس‌زمینه #82215d → #392969 (بنفش-سرخ به بنفش-آبی)
import { useMemo } from 'react';
import * as THREE from 'three';

export function PurpleGradientBackground() {
  const uniforms = useMemo(
    () => ({
      colorTop: { value: new THREE.Color('#82215d') },
      colorBottom: { value: new THREE.Color('#392969') },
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
          uniform vec3 colorTop;
          uniform vec3 colorBottom;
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