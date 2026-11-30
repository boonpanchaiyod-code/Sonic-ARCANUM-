import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Volume2, VolumeX, Settings, BookOpen, RotateCcw, Play, Wand2 } from 'lucide-react';
import { SonicArcanumLogo } from './HeroArt';
import { buildMushroomForestEnvironment } from '../game/threeModels';
import { createProceduralTextureSet, detectSoftwareWebGL, scheduleAfterDraw } from '../game/threeTextures';
import type { SaveData } from '../game/types';

interface TitleScreenProps {
  save: SaveData;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenFactory: () => void;
  onUpdateSettings: (patch: Partial<SaveData['settings']>) => void;
  onResetSave: () => void;
}

export function TitleScreen({
  save,
  onStartNew,
  onContinue,
  onOpenFactory,
  onUpdateSettings,
  onResetSave,
}: TitleScreenProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const [modal, setModal] = useState<'settings' | 'credits' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const container = backdropRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);

    const isHeadlessOrSw =
      (typeof navigator !== 'undefined' && navigator.webdriver === true) ||
      new URLSearchParams(window.location.search).get('software') === '1';

    const renderer = new THREE.WebGLRenderer({
      antialias: !isHeadlessOrSw,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = isHeadlessOrSw || detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(isSoftwareGl ? 0.62 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.dataset.testid = 'title-canvas';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa5d8ff);
    scene.fog = new THREE.FogExp2(0xa5d8ff, 0.0145);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 90);
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x166534, 1.15);
    const sun = new THREE.DirectionalLight(0xfff4d6, 1.95);
    sun.position.set(-8, 16, 10);
    scene.add(hemi, sun);

    const textures = createProceduralTextureSet(renderer.capabilities.getMaxAnisotropy());
    const env = buildMushroomForestEnvironment('forest', textures, isSoftwareGl);
    scene.add(env.group);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let t = 0;

    const renderFrame = () => {
      if (disposed) return;
      if (!document.hidden) {
        t += isSoftwareGl ? 0.14 : 0.016;
        camera.position.set(Math.sin(t * 0.25) * 1.4, 2.2 + Math.sin(t * 0.4) * 0.14, 5.2);
        camera.lookAt(0, 1.65, -10.5);
        env.spores.rotation.y = t * 0.05;
        for (let i = 0; i < env.sunBeams.length; i++) {
          (env.sunBeams[i].material as THREE.MeshBasicMaterial).opacity =
            0.16 + Math.sin(t * 0.9 + i * 1.1) * 0.05;
        }
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        timerId = scheduleAfterDraw(renderer.getContext(), 420, renderFrame);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onResize = () => {
      if (disposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    renderFrame();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      textures.dispose();
      envTarget.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modal) {
        if (e.key === 'Escape') {
          setModal(null);
          setConfirmReset(false);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (save.hasStarted) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, save.hasStarted, onContinue, onStartNew]);

  return (
    <main className="relative w-full h-full overflow-hidden flex flex-col items-center justify-between py-6 px-4">
      <div
        ref={backdropRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Balanced Atmospheric Vignette keeping Sunlit Forest & Sky Citadel vivid */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#081942]/45 via-transparent to-[#06112B]/80 pointer-events-none" />

      {/* Upper Crest Region */}
      <div className="relative z-10 mt-2 sm:mt-4 animate-float-slow">
        <SonicArcanumLogo size="lg" subtitle="MUSHROOM FOREST EDITION" />
      </div>

      {/* Primary Action Cluster */}
      <div className="relative z-10 arcanum-panel rounded-2xl p-4 sm:p-5 flex flex-col items-center gap-3 w-full max-w-xs mb-2">
        {save.hasStarted ? (
          <>
            <button
              type="button"
              data-start="true"
              onClick={onContinue}
              className="arcanum-btn-gold w-full py-3.5 px-6 rounded-lg font-display font-bold text-base sm:text-lg tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              Continue Adventure
            </button>
            <button
              type="button"
              onClick={onStartNew}
              className="arcanum-btn-blue w-full py-2.5 px-5 rounded-lg font-display font-semibold text-sm tracking-wider uppercase whitespace-nowrap cursor-pointer"
            >
              Select Hero / New Journey
            </button>
          </>
        ) : (
          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className="arcanum-btn-gold w-full py-3.5 px-6 rounded-lg font-display font-bold text-lg tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            Start Game
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5 w-full">
          <button
            type="button"
            onClick={() => setModal('settings')}
            className="arcanum-btn-blue py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            Settings
          </button>
          <button
            type="button"
            onClick={() => setModal('credits')}
            className="arcanum-btn-blue py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Lore & Controls
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenFactory}
          className="arcanum-btn-blue w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold border-amber-400/55 text-amber-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Wand2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
          AI Character Factory
        </button>
      </div>

      {/* Bottom Control Hint Line */}
      <footer className="relative z-10 px-3 py-1 rounded-lg bg-[#060D21]/75 text-center text-xs text-sky-100/90 tracking-wide">
        WASD Move · Space Attack · Q / E / F / R Skills · Shift 4-Way Dash · Esc Pause
      </footer>

      {/* Settings / Credits Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={modal === 'settings' ? 'Game Settings' : 'Lore and Controls'}
        >
          <div className="arcanum-panel w-full max-w-md rounded-xl p-6 text-slate-100">
            <h2 className="font-display text-xl font-bold text-amber-300 tracking-wide mb-4">
              {modal === 'settings' ? 'Settings' : 'Sonic Arcanum — Chronicles'}
            </h2>

            {modal === 'settings' ? (
              <div className="space-y-4">
                <label className="flex items-center justify-between gap-4 py-2 border-b border-blue-800/60 cursor-pointer">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {save.settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    )}
                    Sound Effects
                  </span>
                  <input
                    type="checkbox"
                    checked={save.settings.soundEnabled}
                    onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 py-2 border-b border-blue-800/60 cursor-pointer">
                  <span className="text-sm font-medium">Impact Screen Shake</span>
                  <input
                    type="checkbox"
                    checked={save.settings.screenShake}
                    onChange={(e) => onUpdateSettings({ screenShake: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 py-2 border-b border-blue-800/60 cursor-pointer">
                  <span className="text-sm font-medium">Reduced Visual Particles</span>
                  <input
                    type="checkbox"
                    checked={save.settings.reducedEffects}
                    onChange={(e) => onUpdateSettings({ reducedEffects: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <div className="pt-2">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="text-xs text-rose-300 hover:text-rose-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset Saved Adventure Progress
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-3 bg-rose-950/60 border border-rose-500/50 rounded-lg p-3">
                      <span className="text-xs text-rose-200">Erase all progress?</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResetSave();
                            setConfirmReset(false);
                            setModal(null);
                          }}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-500 rounded text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-sky-100/90 leading-relaxed">
                <p>
                  Enter the enchanted Mushroom Forest beneath the floating Sky Citadel. Choose your
                  origin and master Blade, Bow, or Arcane Staff in real-time 3D First-Person weapon
                  combat, with full Chibi 3D Ultimate Cinematics!
                </p>
                <div className="border-t border-blue-800/60 pt-3 space-y-1.5 text-xs text-sky-200">
                  <p>Move: W A S D or Arrow Keys (Touch Joystick on mobile)</p>
                  <p>4-Way Dash/Dodge: Hold direction + Shift (or Dash button)</p>
                  <p>Basic Attack: Spacebar or Click · Skills: Q / E / F · Ultimate: R</p>
                  <p>Pause: Escape or P</p>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setModal(null);
                  setConfirmReset(false);
                }}
                className="arcanum-btn-gold px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
