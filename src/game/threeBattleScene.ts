import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  EnemyEntity,
  HeroClassId,
  OriginVerse,
  ProjectileEntity,
  SkillSlot,
} from './types';
import {
  arenaToWorldX,
  arenaToWorldZ,
  buildMushroomForestEnvironment,
  createChibiHeroGroup,
  createEnemy3DGroup,
  createFirstPersonHandsGroup,
  type ChibiHeroRig,
  type EnvironmentRefs,
  type FirstPersonHandsRig,
} from './threeModels';
import { createProceduralTextureSet, detectSoftwareWebGL, type ProceduralTextureSet } from './threeTextures';

export interface Weapon3DAnimState {
  swingTimer: number;
  swingDuration: number;
  activeSkillSlot: SkillSlot;
  walkDist: number;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  hurtFlash: number;
  shieldActive: boolean;
}

export interface BurstFXItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface FloatingDamageProjection {
  id: number;
  sx: number;
  sy: number;
  text: string;
  color: string;
  scale: number;
  alpha: number;
}

export class Battle3DController {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;

  private textures: ProceduralTextureSet;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private envRefs: EnvironmentRefs;
  private handsRig: FirstPersonHandsRig;
  private chibiRig: ChibiHeroRig;
  private shieldBubble: THREE.Mesh;
  private ultBurstRing: THREE.Mesh;

  private enemyMeshes = new Map<string, THREE.Group>();
  private projectileMeshes = new Map<string, THREE.Mesh>();
  private burstParticles: BurstFXItem[] = [];
  private burstGeo = new THREE.SphereGeometry(0.11, 8, 8);

  private camPos = new THREE.Vector3(0, 1.68, 3.4);
  private camLookTarget = new THREE.Vector3(0, 1.35, -6.0);
  private scratchVec = new THREE.Vector3();
  private scratchProj = new THREE.Vector3();

  private trauma = 0;
  private contextLost = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    heroClass: HeroClassId,
    origin: OriginVerse,
    weaponLevel: number,
    environment: 'forest' | 'ruins' | 'citadel'
  ) {
    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);

    const isHeadlessOrSw =
      (typeof navigator !== 'undefined' && navigator.webdriver === true) ||
      new URLSearchParams(window.location.search).get('software') === '1';

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isHeadlessOrSw,
      powerPreference: 'high-performance',
    });
    this.isSoftwareGl = isHeadlessOrSw || detectSoftwareWebGL(this.renderer.getContext());
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 0.68 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.dataset.testid = 'battle-canvas';

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
    });

    this.scene = new THREE.Scene();
    const skyColor =
      environment === 'forest' ? 0x7dd3fc : environment === 'ruins' ? 0x60a5fa : 0x6366f1;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.021);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 80);
    this.camera.position.copy(this.camPos);
    this.scene.add(this.camera);

    // Sunlit fantasy lighting: warm golden sun + bright cerulean sky hemisphere + portal fill
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x166534, 1.05);
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.75);
    dirLight.position.set(8, 14, 10);
    if (!this.isSoftwareGl) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 1;
      dirLight.shadow.camera.far = 35;
      dirLight.shadow.camera.left = -12;
      dirLight.shadow.camera.right = 12;
      dirLight.shadow.camera.top = 12;
      dirLight.shadow.camera.bottom = -12;
      dirLight.shadow.bias = -0.0005;
    }
    const portalLight = new THREE.PointLight(0x38bdf8, 2.2, 16, 1.6);
    portalLight.position.set(0, 2.2, -10.0);
    this.scene.add(hemi, dirLight, portalLight);

    this.textures = createProceduralTextureSet();
    this.envRefs = buildMushroomForestEnvironment(environment, this.textures, this.isSoftwareGl);
    this.scene.add(this.envRefs.group);

    // First-person hands attached directly to camera
    this.handsRig = createFirstPersonHandsGroup(heroClass, origin);
    this.camera.add(this.handsRig.root);

    // Magic Shield dome attached to camera
    this.shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        wireframe: true,
      })
    );
    this.shieldBubble.visible = false;
    this.camera.add(this.shieldBubble);

    // Full-body Chibi Hero for Ultimate Cinematic
    this.chibiRig = createChibiHeroGroup(heroClass, origin, weaponLevel, this.textures);
    this.chibiRig.group.visible = false;
    this.scene.add(this.chibiRig.group);

    // Ultimate Shockwave Ring
    this.ultBurstRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    this.ultBurstRing.rotation.x = -Math.PI / 2;
    this.ultBurstRing.visible = false;
    this.scene.add(this.ultBurstRing);

    // Pre-warm shaders for Ultimate Chibi & ring on GPU devices
    if (!this.isSoftwareGl) {
      this.chibiRig.group.visible = true;
      this.ultBurstRing.visible = true;
      this.renderer.compile(this.scene, this.camera);
      this.chibiRig.group.visible = false;
      this.ultBurstRing.visible = false;
    }
  }

  public addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  public resize(width: number, height: number): void {
    if (this.disposed) return;
    const w = Math.max(240, width);
    const h = Math.max(200, height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public spawnWorldBurst(
    normX: number,
    normZ: number,
    colorHex: string,
    count: number,
    speed = 3.8
  ): void {
    if (this.disposed) return;
    const wx = arenaToWorldX(normX);
    const wz = arenaToWorldZ(normZ);
    const cappedCount = this.isSoftwareGl ? Math.min(count, 6) : count;
    for (let i = 0; i < cappedCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(this.burstGeo, mat);
      mesh.position.set(wx, 1.0 + (Math.random() - 0.5) * 0.6, wz);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.75) * speed;
      this.burstParticles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.random() * 2.5,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
      });
    }
  }

  public projectWorldToScreen(
    normX: number,
    normZ: number,
    worldY: number,
    viewportW: number,
    viewportH: number
  ): { sx: number; sy: number } {
    this.scratchProj.set(arenaToWorldX(normX), worldY, arenaToWorldZ(normZ));
    this.scratchProj.project(this.camera);
    return {
      sx: ((this.scratchProj.x + 1) * 0.5) * viewportW,
      sy: ((-this.scratchProj.y + 1) * 0.5) * viewportH,
    };
  }

  public updateAndRender(params: {
    dt: number;
    elapsedSec: number;
    playerX: number;
    playerZ: number;
    enemies: EnemyEntity[];
    projectiles: ProjectileEntity[];
    anim: Weapon3DAnimState;
    heroClass: HeroClassId;
    portalActive: boolean;
    inCutscene: boolean;
    cutsceneProgress: number; // 0 -> 1 over ultimate duration
    screenShakeEnabled: boolean;
  }): void {
    if (this.disposed || this.contextLost) return;

    const {
      dt,
      elapsedSec,
      playerX,
      playerZ,
      enemies,
      projectiles,
      anim,
      heroClass,
      portalActive,
      inCutscene,
      cutsceneProgress,
      screenShakeEnabled,
    } = params;

    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    // 1. Animate Environment Spores & Glowing Stage Portal
    this.envRefs.spores.rotation.y = elapsedSec * 0.04;
    const pData = this.envRefs.portalGroup.userData as {
      ring: THREE.Mesh;
      vortex: THREE.Mesh;
      innerRing: THREE.Mesh;
    };
    pData.ring.rotation.z = elapsedSec * (portalActive ? 1.8 : 0.4);
    pData.innerRing.rotation.z = -elapsedSec * (portalActive ? 2.6 : 0.7);
    const vortexMat = pData.vortex.material as THREE.MeshBasicMaterial;
    vortexMat.opacity = portalActive ? 0.85 + Math.sin(elapsedSec * 6) * 0.14 : 0.28;
    vortexMat.color.setHex(portalActive ? 0xfde047 : 0x38bdf8);

    // 2. Sync Enemy 3D Groups
    const activeIds = new Set<string>();
    for (const enemy of enemies) {
      activeIds.add(enemy.uid);
      let group = this.enemyMeshes.get(enemy.uid);
      if (!group) {
        group = createEnemy3DGroup(enemy.kind, this.textures);
        this.scene.add(group);
        this.enemyMeshes.set(enemy.uid, group);
      }

      const wx = arenaToWorldX(enemy.x);
      const wz = arenaToWorldZ(enemy.z);
      const bob =
        enemy.aiState === 'ko'
          ? 0
          : Math.abs(Math.sin(elapsedSec * (enemy.archetype === 'boss' ? 3.2 : 5.5) + wx)) * 0.12;
      const lunge = enemy.aiState === 'attack' ? 0.55 : 0;

      group.position.set(wx, bob, wz + lunge);
      const baseScale = enemy.scale * 1.05;
      if (enemy.aiState === 'ko') {
        const koShrink = Math.max(0.05, 1 - enemy.koTimer * 2.4);
        group.scale.set(baseScale * koShrink, baseScale * koShrink, baseScale * koShrink);
      } else {
        group.scale.setScalar(baseScale);
      }

      // Face player slightly
      const pwx = arenaToWorldX(playerX);
      const pwz = arenaToWorldZ(playerZ);
      group.rotation.y = Math.atan2(pwx - wx, pwz - wz);

      // Update telegraph danger ring + hit flash / boss enrage glow
      const { telegraphRing, flashables } = group.userData as {
        telegraphRing: THREE.Mesh;
        flashables: THREE.MeshStandardMaterial[];
      };
      const tMat = telegraphRing.material as THREE.MeshBasicMaterial;
      if (enemy.aiState === 'telegraph') {
        tMat.opacity = 0.45 + Math.sin(elapsedSec * 22) * 0.35;
        telegraphRing.scale.setScalar(1 + Math.sin(elapsedSec * 14) * 0.12);
      } else {
        tMat.opacity = 0;
      }

      const isEnragedBoss = enemy.bossPhase === 'enrage';
      for (const mat of flashables) {
        if (enemy.hitFlashTimer > 0) {
          mat.emissive.setHex(0xffffff);
          mat.emissiveIntensity = 1.1;
        } else if (isEnragedBoss) {
          mat.emissive.setHex(0xdc2626);
          mat.emissiveIntensity = 0.55 + Math.sin(elapsedSec * 10) * 0.25;
        } else {
          mat.emissiveIntensity = mat.color.getHex() === 0xfacc15 ? 1.8 : 0.15;
        }
      }
    }

    // Remove departed enemies
    for (const [uid, group] of this.enemyMeshes.entries()) {
      if (!activeIds.has(uid)) {
        this.scene.remove(group);
        this.enemyMeshes.delete(uid);
      }
    }

    // 3. Sync Projectiles
    const activeProjIds = new Set<string>();
    for (const p of projectiles) {
      activeProjIds.add(p.uid);
      let mesh = this.projectileMeshes.get(p.uid);
      if (!mesh) {
        const geo = p.fromPlayer
          ? new THREE.ConeGeometry(0.14, 0.55, 8)
          : new THREE.SphereGeometry(0.2, 10, 10);
        if (p.fromPlayer) geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ color: p.color });
        mesh = new THREE.Mesh(geo, mat);
        this.scene.add(mesh);
        this.projectileMeshes.set(p.uid, mesh);
      }
      mesh.position.set(arenaToWorldX(p.x), 1.15, arenaToWorldZ(p.z));
      mesh.rotation.z += dt * 8;
    }

    for (const [uid, mesh] of this.projectileMeshes.entries()) {
      if (!activeProjIds.has(uid)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        this.projectileMeshes.delete(uid);
      }
    }

    // 4. Step Burst Particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const b = this.burstParticles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.burstParticles.splice(i, 1);
      } else {
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.vy -= 5.2 * dt;
        const alpha = 1 - b.life / b.maxLife;
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
        b.mesh.scale.setScalar(1 - (b.life / b.maxLife) * 0.5);
      }
    }

    // 5. Camera & Hero Mode (First-Person vs 3D Chibi Ultimate Cinematic)
    const targetWorldX = arenaToWorldX(playerX);
    const targetWorldZ = arenaToWorldZ(playerZ);

    if (inCutscene) {
      // Switch to 3D Chibi Hero performing class Ultimate in the clearing!
      this.handsRig.root.visible = false;
      this.shieldBubble.visible = false;
      this.chibiRig.group.visible = true;
      this.ultBurstRing.visible = true;

      const heroWorldZ = targetWorldZ - 2.2;
      this.chibiRig.group.position.set(targetWorldX, 0, heroWorldZ);
      // Face +Z toward the cutscene camera with a dynamic heroic 3/4 turn
      this.chibiRig.group.rotation.y = 0.22 - cutsceneProgress * 0.45;

      // Class-specific Chibi Ultimate animation
      if (heroClass === 'swordsman') {
        const leapY = Math.sin(cutsceneProgress * Math.PI) * 0.85;
        this.chibiRig.bodyPivot.position.y = leapY;
        this.chibiRig.rightArm.rotation.x = -2.2 + cutsceneProgress * 3.1;
        this.chibiRig.weaponPivot.rotation.x = Math.PI * 0.45;
      } else if (heroClass === 'archer') {
        const leapY = Math.sin(cutsceneProgress * Math.PI) * 1.1;
        this.chibiRig.bodyPivot.position.y = leapY;
        this.chibiRig.rightArm.rotation.x = -1.2;
        this.chibiRig.leftArm.rotation.x = -1.1;
      } else {
        // Mage floats and raises celestial star staff high
        this.chibiRig.bodyPivot.position.y = 0.35 + Math.sin(cutsceneProgress * Math.PI * 3) * 0.12;
        this.chibiRig.rightArm.rotation.x = -2.5;
        this.chibiRig.leftArm.rotation.x = -2.1;
      }

      // Expanding Ultimate Shockwave Ring beneath Chibi hero
      this.ultBurstRing.position.set(targetWorldX, 0.08, heroWorldZ);
      const ringScale = 0.6 + cutsceneProgress * 5.2;
      this.ultBurstRing.scale.setScalar(ringScale);
      (this.ultBurstRing.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0,
        1 - cutsceneProgress
      );

      // Dramatic orbiting hero camera looking at the Chibi hero's front 3/4 pose
      const orbitAngle = -0.35 + cutsceneProgress * 0.75;
      this.scratchVec.set(
        targetWorldX + Math.sin(orbitAngle) * 3.25,
        1.42 + cutsceneProgress * 0.32,
        heroWorldZ + Math.cos(orbitAngle) * 3.25
      );
      this.camPos.lerp(this.scratchVec, 1 - Math.exp(-10 * dt));
      this.camera.position.copy(this.camPos);
      this.camLookTarget.set(targetWorldX, 1.02, heroWorldZ);
      this.camera.lookAt(this.camLookTarget);
    } else {
      // Standard First-Person Weapon Combat Camera
      this.chibiRig.group.visible = false;
      this.ultBurstRing.visible = false;
      this.handsRig.root.visible = true;
      this.shieldBubble.visible = anim.shieldActive;
      if (anim.shieldActive) {
        this.shieldBubble.rotation.y += dt * 1.4;
      }

      const bobY = Math.sin(anim.walkDist * 9) * 0.045;
      const dashTilt = anim.dashTimer > 0 ? anim.dashDirX * -0.05 : 0;
      this.scratchVec.set(targetWorldX, 1.68 + bobY, targetWorldZ);
      this.camPos.lerp(this.scratchVec, 1 - Math.exp(-16 * dt));
      this.camera.position.copy(this.camPos);

      if (screenShakeEnabled && this.trauma > 0.02) {
        const shake = this.trauma * this.trauma * 0.18;
        this.camera.position.x += (Math.random() - 0.5) * shake;
        this.camera.position.y += (Math.random() - 0.5) * shake;
      }

      this.camLookTarget.set(targetWorldX * 0.65, 1.32, targetWorldZ - 9.0);
      this.camera.lookAt(this.camLookTarget);
      this.camera.rotation.z += dashTilt;

      // Animate First-Person Hands & Weapon
      const swingNorm =
        anim.swingTimer > 0 && anim.swingDuration > 0
          ? 1 - anim.swingTimer / anim.swingDuration
          : 0;
      const swingImpulse = Math.sin(swingNorm * Math.PI);
      const idleBob = Math.sin(elapsedSec * 2.8) * 0.015;

      this.handsRig.leftHand.position.set(
        -0.4 - swingImpulse * 0.05,
        -0.31 + idleBob,
        -0.55 - swingImpulse * 0.08
      );
      this.handsRig.rightHand.position.set(
        0.4 - (heroClass === 'swordsman' ? swingImpulse * 0.24 : 0),
        -0.31 + idleBob + (heroClass === 'mage' ? swingImpulse * 0.08 : 0),
        -0.55 - swingImpulse * 0.16
      );

      if (heroClass === 'swordsman') {
        const isWhirl = anim.activeSkillSlot === 'skill3';
        this.handsRig.weaponGroup.rotation.set(
          -0.46 - swingImpulse * 1.15,
          0.24 + (isWhirl ? swingNorm * Math.PI * 2 : swingImpulse * 0.55),
          0.34 + swingImpulse * 0.85
        );
      } else if (heroClass === 'archer') {
        this.handsRig.weaponGroup.rotation.set(0, 0, swingImpulse * 0.12);
        this.handsRig.weaponGroup.position.z = -0.2 + swingImpulse * 0.08;
      } else {
        this.handsRig.weaponGroup.rotation.set(-0.32 - swingImpulse * 0.45, 0.12, 0.15);
        if (this.handsRig.orbMesh) {
          this.handsRig.orbMesh.rotation.y += dt * (2.5 + swingImpulse * 10);
          this.handsRig.orbMesh.scale.setScalar(1 + swingImpulse * 0.35);
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.textures.dispose();
    this.envTarget?.dispose();
    this.burstGeo.dispose();
    for (const b of this.burstParticles) {
      (b.mesh.material as THREE.Material).dispose();
    }
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
