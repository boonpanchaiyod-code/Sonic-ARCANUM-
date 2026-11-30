import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { HeroClassId, OriginVerse } from '../game/types';
import { createChibiHeroGroup, type ChibiHeroRig } from '../game/threeModels';
import { createProceduralTextureSet, detectSoftwareWebGL, scheduleAfterDraw } from '../game/threeTextures';

interface Hero3DPreviewProps {
  heroClass: HeroClassId;
  origin: OriginVerse;
  weaponLevel: number;
  className?: string;
  autoRotate?: boolean;
}

export function Hero3DPreview({
  heroClass,
  origin,
  weaponLevel,
  className = 'w-full h-64',
  autoRotate = true,
}: Hero3DPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<ChibiHeroRig | null>(null);
  const yawRef = useRef<number>(0.28);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const renderTriggerRef = useRef<() => void>(() => {});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(200, container.clientWidth || 280);
    const height = Math.max(200, container.clientHeight || 280);

    const isHeadlessOrSw =
      (typeof navigator !== 'undefined' && navigator.webdriver === true) ||
      new URLSearchParams(window.location.search).get('software') === '1';

    const renderer = new THREE.WebGLRenderer({
      antialias: !isHeadlessOrSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = isHeadlessOrSw || detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 1.35, 3.8);
    camera.lookAt(0, 0.92, 0);

    // Three-point fantasy lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.75);
    keyLight.position.set(2.5, 4.2, 3.5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rimLight.position.set(-3, 2.2, -3);
    scene.add(hemi, keyLight, rimLight);

    const textures = createProceduralTextureSet();

    // Arcane Pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.12, 0.14, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0f2557,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    pedestal.position.y = -0.07;
    const pedTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.035, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 })
    );
    pedTrim.rotation.x = Math.PI / 2;
    pedTrim.position.y = 0.0;
    scene.add(pedestal, pedTrim);

    const rig = createChibiHeroGroup(heroClass, origin, weaponLevel, textures);
    rig.group.rotation.y = yawRef.current;
    scene.add(rig.group);
    rigRef.current = rig;

    let disposed = false;
    let timerId = 0;
    let rafId = 0;
    let t = 0;

    const renderNow = () => {
      if (disposed || document.hidden) return;
      renderer.render(scene, camera);
    };
    renderTriggerRef.current = renderNow;

    const resize = () => {
      if (disposed || !container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderNow();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const stepLoop = () => {
      if (disposed) return;
      if (!document.hidden) {
        t += isSoftwareGl ? 0.16 : 0.016;
        if (rigRef.current) {
          if (autoRotate && !dragRef.current.active) {
            yawRef.current += isSoftwareGl ? 0.05 : 0.008;
          }
          rigRef.current.group.rotation.y = yawRef.current;
          rigRef.current.bodyPivot.position.y = Math.sin(t * 2.2) * 0.03;
          rigRef.current.auraRing.rotation.z = t * 0.6;
        }
        renderNow();
      }
      if (isSoftwareGl) {
        timerId = scheduleAfterDraw(renderer.getContext(), 220, stepLoop);
      } else {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    renderNow();
    if (autoRotate) {
      if (isSoftwareGl) {
        timerId = scheduleAfterDraw(renderer.getContext(), 220, stepLoop);
      } else {
        rafId = requestAnimationFrame(stepLoop);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      ro.disconnect();
      textures.dispose();
      envTarget?.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [autoRotate, heroClass, origin, weaponLevel]);

  return (
    <div
      ref={containerRef}
      data-testid="hero-3d-preview"
      aria-label="Interactive 3D Chibi Hero Preview (drag to rotate)"
      onPointerDown={(e) => {
        dragRef.current = { active: true, lastX: e.clientX };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        yawRef.current += dx * 0.015;
        if (rigRef.current) {
          rigRef.current.group.rotation.y = yawRef.current;
          renderTriggerRef.current();
        }
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
    />
  );
}
