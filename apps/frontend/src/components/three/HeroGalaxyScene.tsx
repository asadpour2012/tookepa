'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CONSTELLATION_NODES,
  type StarNode,
} from '@/lib/constellation-data';
import { useConstellationStore } from '@/store/constellation-store';

function createRadialTexture(size: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create the galaxy texture.');
  }

  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );

  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.15, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.4)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,0.1)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBackgroundTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create the galaxy background.');
  }

  context.fillStyle = '#17102c';
  context.fillRect(0, 0, size, size);

  const leftGlow = context.createRadialGradient(
    size * 0.15,
    size * 0.2,
    0,
    size * 0.15,
    size * 0.2,
    size * 0.72,
  );
  leftGlow.addColorStop(0, 'rgba(124,58,237,0.32)');
  leftGlow.addColorStop(1, 'rgba(124,58,237,0)');
  context.fillStyle = leftGlow;
  context.fillRect(0, 0, size, size);

  const rightGlow = context.createRadialGradient(
    size * 0.85,
    size * 0.75,
    0,
    size * 0.85,
    size * 0.75,
    size * 0.72,
  );
  rightGlow.addColorStop(0, 'rgba(192,38,211,0.24)');
  rightGlow.addColorStop(1, 'rgba(192,38,211,0)');
  context.fillStyle = rightGlow;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function HeroGalaxyScene({
  onReady,
}: {
  onReady?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let pageLoaded = document.readyState === 'complete';
    let reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    let animationFrameId: number | null = null;
    let startTime = performance.now();

    const scene = new THREE.Scene();
    const backgroundTexture = createBackgroundTexture();
    scene.background = backgroundTexture;

    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    camera.position.set(0, 18, 40);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
    });

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    renderer.domElement.style.cursor = 'default';
    container.appendChild(renderer.domElement);

    const canvas = renderer.domElement;

    const controls = new OrbitControls(camera, canvas);
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.8;
    controls.zoomSpeed = 1;
    controls.minDistance = 18;
    controls.maxDistance = 75;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.3;
    controls.update();

    const renderOnControlChange = () => {
      if (animationFrameId === null) {
        renderer.render(scene, camera);
      }
    };

    controls.addEventListener('change', renderOnControlChange);

    const starTexture = createRadialTexture(128);
    const materials: THREE.Material[] = [];
    const geometries: THREE.BufferGeometry[] = [];

    scene.add(new THREE.AmbientLight(0xffffff, 0.2));

    const sunGlowMaterial = new THREE.SpriteMaterial({
      map: starTexture,
      color: '#FFD700',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.6,
    });
    const sunGlow = new THREE.Sprite(sunGlowMaterial);
    sunGlow.scale.setScalar(8);
    scene.add(sunGlow);
    materials.push(sunGlowMaterial);

    const sunMaterial = new THREE.SpriteMaterial({
      map: starTexture,
      color: '#FFD700',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 1,
    });
    const sun = new THREE.Sprite(sunMaterial);
    sun.scale.setScalar(3);
    scene.add(sun);
    materials.push(sunMaterial);

    scene.add(new THREE.PointLight('#FFD700', 3, 40));

    const orbitDefinitions = [
      { radius: 5, color: '#FFD700', opacity: 0.15 },
      { radius: 12, color: '#FFA500', opacity: 0.1 },
      { radius: 20, color: '#FF6B00', opacity: 0.08 },
    ];

    for (const orbit of orbitDefinitions) {
      const geometry = new THREE.RingGeometry(
        orbit.radius - 0.05,
        orbit.radius + 0.05,
        128,
      );
      const material = new THREE.MeshBasicMaterial({
        color: orbit.color,
        transparent: true,
        opacity: orbit.opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = Math.PI / 2;
      scene.add(mesh);
      geometries.push(geometry);
      materials.push(material);
    }

    const starSprites: THREE.Sprite[] = [];
    const starsById = new Map<string, THREE.Sprite>();

    for (const node of CONSTELLATION_NODES) {
      const material = new THREE.SpriteMaterial({
        map: starTexture,
        color: node.color,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });

      const sprite = new THREE.Sprite(material);
      sprite.userData.node = node;
      sprite.scale.setScalar(node.size * 3);
      sprite.position.set(
        Math.cos(node.orbitAngle) * node.orbitRadius,
        0,
        Math.sin(node.orbitAngle) * node.orbitRadius,
      );

      scene.add(sprite);
      starSprites.push(sprite);
      starsById.set(node.id, sprite);
      materials.push(material);
    }

    const particleCount = window.innerWidth < 768 ? 400 : 800;
    const particlePositions = new Float32Array(particleCount * 3);

    for (let index = 0; index < particleCount; index += 1) {
      const radius = 15 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      particlePositions[index * 3] =
        radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[index * 3 + 1] =
        radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[index * 3 + 2] =
        radius * Math.cos(phi);
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePositions, 3),
    );

    const particleMaterial = new THREE.PointsMaterial({
      map: starTexture,
      color: '#ffffff',
      size: 0.15,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(
      particleGeometry,
      particleMaterial,
    );
    scene.add(particles);
    geometries.push(particleGeometry);
    materials.push(particleMaterial);

    const connectorGeometry = new THREE.BufferGeometry();
    connectorGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(6), 3),
    );

    const connectorMaterial = new THREE.LineBasicMaterial({
      color: 0x00d9ff,
      transparent: true,
      opacity: 0.6,
    });

    const connector = new THREE.Line(
      connectorGeometry,
      connectorMaterial,
    );
    connector.visible = false;
    connector.frustumCulled = false;
    scene.add(connector);
    geometries.push(connectorGeometry);
    materials.push(connectorMaterial);

    const resize = () => {
      if (disposed) return;

      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getIntersectedStar = (
      event: PointerEvent | MouseEvent,
    ): THREE.Sprite | null => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;

      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const intersection = raycaster.intersectObjects(
        starSprites,
        false,
      )[0];

      return intersection?.object instanceof THREE.Sprite
        ? intersection.object
        : null;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const sprite = getIntersectedStar(event);
      const node = sprite?.userData.node as StarNode | undefined;
      const nextHoveredId = node?.id ?? null;
      const store = useConstellationStore.getState();

      canvas.style.cursor = node ? 'pointer' : 'default';

      if (store.hoveredStar !== nextHoveredId) {
        store.hoverStar(nextHoveredId);
      }
    };

    const handlePointerLeave = () => {
      canvas.style.cursor = 'default';
      const store = useConstellationStore.getState();

      if (store.hoveredStar !== null) {
        store.hoverStar(null);
      }
    };

    const handleClick = (event: MouseEvent) => {
      const sprite = getIntersectedStar(event);
      const node = sprite?.userData.node as StarNode | undefined;

      if (node) {
        useConstellationStore.getState().selectStar(node);
      }
    };

    const updateConnector = (selectedStar: StarNode | null) => {
      if (!selectedStar) {
        connector.visible = false;
        return;
      }

      const star = starsById.get(selectedStar.id);
      const panel = document.getElementById('star-detail-panel');

      if (!star || !panel) {
        connector.visible = false;
        return;
      }

      const panelRect = panel.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      const isMobileBottomPanel =
        panelRect.top > canvasRect.top + canvasRect.height * 0.55;
      const isRTL = document.documentElement.dir === 'rtl';

      const panelX = isMobileBottomPanel
        ? panelRect.left + panelRect.width / 2
        : isRTL
          ? panelRect.right
          : panelRect.left;

      const panelY = isMobileBottomPanel
        ? panelRect.top
        : panelRect.top + panelRect.height / 2;

      const ndcX =
        ((panelX - canvasRect.left) / canvasRect.width) * 2 - 1;
      const ndcY =
        -((panelY - canvasRect.top) / canvasRect.height) * 2 + 1;

      const target = new THREE.Vector3(
        ndcX,
        ndcY,
        0.5,
      ).unproject(camera);

      const position = connectorGeometry.getAttribute(
        'position',
      ) as THREE.BufferAttribute;

      position.setXYZ(0, star.position.x, star.position.y, star.position.z);
      position.setXYZ(1, target.x, target.y, target.z);
      position.needsUpdate = true;
      connector.visible = true;
    };

    const animate = (timestamp: number) => {
      if (disposed || !pageLoaded || reducedMotion) return;

      const elapsed = (timestamp - startTime) / 1000;
      const selectedStar = useConstellationStore.getState().selectedStar;

      sun.scale.setScalar(3 * (1 + Math.sin(elapsed * 2) * 0.05));
      sunGlow.scale.setScalar(
        8 * (1 + Math.sin(elapsed * 1.5 + 1) * 0.1),
      );

      for (let index = 0; index < starSprites.length; index += 1) {
        const sprite = starSprites[index];
        const node = sprite.userData.node as StarNode;
        const angle = node.orbitAngle + elapsed * node.orbitSpeed;
        const pulse = 1 + Math.sin(elapsed * 1.5 + index * 0.3) * 0.2;
        const isSelected = selectedStar?.id === node.id;

        sprite.position.x = Math.cos(angle) * node.orbitRadius;
        sprite.position.z = Math.sin(angle) * node.orbitRadius;
        sprite.scale.setScalar(
          node.size * 3 * pulse * (isSelected ? 2.2 : 1),
        );
      }

      particles.rotation.y = elapsed * 0.006;
      controls.update();
      updateConnector(selectedStar);
      renderer.render(scene, camera);

      animationFrameId = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (
        disposed ||
        !pageLoaded ||
        reducedMotion ||
        animationFrameId !== null
      ) {
        return;
      }

      startTime = performance.now();
      animationFrameId = window.requestAnimationFrame(animate);
    };

    const handleWindowLoad = () => {
      pageLoaded = true;
      startAnimation();
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      controls.autoRotate = !reducedMotion;

      if (reducedMotion && animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
        renderer.render(scene, camera);
      } else {
        startAnimation();
      }
    };

    resize();

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('click', handleClick);
    window.addEventListener('resize', resize, { passive: true });

    const motionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );
    motionQuery.addEventListener('change', handleMotionChange);

    if (!pageLoaded) {
      window.addEventListener('load', handleWindowLoad, { once: true });
    }

    renderer.render(scene, camera);
    onReadyRef.current?.();
    startAnimation();

    return () => {
      disposed = true;

      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }

      window.removeEventListener('load', handleWindowLoad);
      window.removeEventListener('resize', resize);
      motionQuery.removeEventListener('change', handleMotionChange);
      controls.removeEventListener('change', renderOnControlChange);
      controls.dispose();

      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('click', handleClick);

      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      starTexture.dispose();
      backgroundTexture.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={containerRef} className="absolute inset-0" />;
}