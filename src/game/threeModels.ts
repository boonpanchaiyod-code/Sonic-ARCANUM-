import * as THREE from 'three';
import type { EnemyKind, HeroClassId, OriginVerse } from './types';
import type { ProceduralTextureSet } from './threeTextures';

export const ARENA_WIDTH_SCALE = 5.0;
export const ARENA_DEPTH_ORIGIN = 5.5;
export const ARENA_DEPTH_SCALE = 15.5;

export function arenaToWorldX(normX: number): number {
  return normX * ARENA_WIDTH_SCALE;
}

export function arenaToWorldZ(normZ: number): number {
  return ARENA_DEPTH_ORIGIN - normZ * ARENA_DEPTH_SCALE;
}

export interface ChibiHeroRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  weaponPivot: THREE.Group;
  capeMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
}

export function createChibiHeroGroup(
  heroClass: HeroClassId,
  origin: OriginVerse,
  weaponLevel: number,
  textures: ProceduralTextureSet
): ChibiHeroRig {
  const group = new THREE.Group();

  const palette =
    heroClass === 'swordsman'
      ? {
          armor: 0x1e293b,
          cloth: 0xb91c1c,
          trim: 0xf59e0b,
          hair: origin === 'male' ? 0x1e1b4b : 0xdc2626,
          eyes: origin === 'male' ? 0xf59e0b : 0xef4444,
          glow: 0x38bdf8,
        }
      : heroClass === 'archer'
        ? {
            armor: 0x064e3b,
            cloth: 0x059669,
            trim: 0xfcd34d,
            hair: origin === 'male' ? 0x92400e : 0xfbbf24,
            eyes: 0x10b981,
            glow: 0x34d399,
          }
        : {
            armor: 0x1e1b4b,
            cloth: 0x4f46e5,
            trim: 0xfde047,
            hair: origin === 'male' ? 0xe2e8f0 : 0xa855f7,
            eyes: 0xa855f7,
            glow: 0xa78bfa,
          };

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffdfc4,
    roughness: 0.62,
    metalness: 0.02,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: palette.armor,
    roughness: 0.4,
    metalness: 0.5,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: palette.cloth,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.24,
    metalness: 0.85,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: palette.hair,
    roughness: 0.52,
    metalness: 0.08,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.glow,
    emissive: palette.glow,
    emissiveIntensity: 1.45 + Math.min(weaponLevel, 10) * 0.12,
    roughness: 0.2,
    metalness: 0.3,
  });

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Subtle arcane floor ring
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.72, 32),
    new THREE.MeshBasicMaterial({
      color: palette.glow,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  group.add(auraRing);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Legs, Knee Cuffs & Gold-Trimmed Boots
  const legGeo = new THREE.CylinderGeometry(0.105, 0.09, 0.36, 12);
  const bootGeo = new THREE.BoxGeometry(0.2, 0.15, 0.29);
  const bootCuffGeo = new THREE.TorusGeometry(0.11, 0.02, 8, 14);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, armorMat);
    leg.position.set(side * 0.16, 0.3, 0);
    bodyPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, goldMat);
    boot.position.set(side * 0.16, 0.08, 0.04);
    bodyPivot.add(boot);

    const cuff = new THREE.Mesh(bootCuffGeo, armorMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.16, 0.19, 0.01);
    bodyPivot.add(cuff);
  }

  // Torso Tunic + Belt + Buckle + Chest Crystal
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.33, 0.54, 16), armorMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.335, 0.09, 16), goldMat);
  belt.position.y = 0.52;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.06), glowMat);
  buckle.position.set(0, 0.52, 0.32);
  bodyPivot.add(buckle);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), glowMat);
  chestGem.position.set(0, 0.78, 0.28);
  bodyPivot.add(chestGem);

  // Layered Pauldrons with Accent Gems
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      goldMat
    );
    pauldron.position.set(side * 0.34, 0.92, 0);
    const pCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowMat);
    pCore.position.set(side * 0.39, 0.94, 0.08);
    bodyPivot.add(pauldron, pCore);
  }

  // Flowing Cape (mounted behind shoulders with clean back-tilt so torso never clips)
  const capeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.86, 4, 4), clothMat);
  capeMesh.position.set(0, 0.56, -0.38);
  capeMesh.rotation.x = 0.14;
  bodyPivot.add(capeMesh);

  // Arms + Wrist Gauntlet Cuffs
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 0.88, 0);
  const armMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.36, 10), armorMat);
  armMeshL.position.y = -0.16;
  const wristL = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 12), goldMat);
  wristL.rotation.x = Math.PI / 2;
  wristL.position.y = -0.28;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
  handL.position.y = -0.36;
  leftArm.add(armMeshL, wristL, handL);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 0.88, 0);
  const armMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.36, 10), armorMat);
  armMeshR.position.y = -0.16;
  const wristR = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 12), goldMat);
  wristR.rotation.x = Math.PI / 2;
  wristR.position.y = -0.28;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
  handR.position.y = -0.36;
  rightArm.add(armMeshR, wristR, handR);

  // Equipped Weapon on Right Hand Pivot
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.36, 0.08);
  rightArm.add(weaponPivot);

  if (heroClass === 'swordsman') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), armorMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.085), goldMat);
    guard.position.y = 0.13;
    const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), glowMat);
    guardGem.position.set(0, 0.13, 0.045);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.032), glowMat);
    blade.position.y = 0.69;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 4), goldMat);
    tip.position.y = 1.32;
    tip.rotation.y = Math.PI / 4;
    weaponPivot.add(hilt, guard, guardGem, blade, tip);
    weaponPivot.rotation.x = Math.PI * 0.38;
  } else if (heroClass === 'archer') {
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.036, 8, 22, Math.PI * 1.15), goldMat);
    bowArc.rotation.z = -Math.PI * 0.58;
    bowArc.position.set(0, 0.05, 0.22);
    const bowGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), glowMat);
    bowGlow.position.set(0, 0.05, 0.55);
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 8), glowMat);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(0, 0.05, 0.32);
    weaponPivot.add(bowArc, bowGlow, arrowShaft);
  } else {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.25, 10), goldMat);
    rod.position.y = 0.38;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 20), goldMat);
    halo.position.y = 1.06;
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 18), glowMat);
    haloInner.position.y = 1.06;
    haloInner.rotation.y = Math.PI / 3;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), glowMat);
    orb.position.y = 1.06;
    weaponPivot.add(rod, halo, haloInner, orb);
    weaponPivot.rotation.x = Math.PI * 0.18;
  }
  bodyPivot.add(rightArm);

  // Chibi Oversized Expressive Head
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.32;
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), skinMat);
  headPivot.add(head);

  // Bright Stylized Anime Eyes with Specular Catchlights
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: palette.eyes });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), eyeWhiteMat);
    sclera.scale.set(0.88, 1.18, 0.45);
    sclera.position.set(side * 0.125, -0.02, 0.31);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), irisMat);
    iris.scale.set(0.85, 1.15, 0.45);
    iris.position.set(side * 0.125, -0.025, 0.335);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), pupilMat);
    pupil.scale.set(0.85, 1.1, 0.45);
    pupil.position.set(side * 0.125, -0.028, 0.348);
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeWhiteMat);
    catchlight.position.set(side * 0.125 - 0.016, 0.01, 0.354);
    headPivot.add(sclera, iris, pupil, catchlight);
  }

  // Hair cap + Full Back-Skull Hair + Layered Bangs & Side Locks
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.378, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.03;
  hairCap.rotation.x = -0.15;
  headPivot.add(hairCap);

  const hairBackShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.372, 14, 12, Math.PI * 0.58, Math.PI * 0.84, Math.PI * 0.12, Math.PI * 0.8),
    hairMat
  );
  hairBackShell.rotation.y = Math.PI * 0.5;
  headPivot.add(hairBackShell);

  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.25, 6), hairMat);
    spike.position.set(i * 0.1, 0.22, 0.26 - Math.abs(i) * 0.04);
    spike.rotation.x = 0.72;
    spike.rotation.z = -i * 0.2;
    headPivot.add(spike);
  }

  for (const side of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 6), hairMat);
    sideLock.position.set(side * 0.3, -0.06, 0.16);
    sideLock.rotation.z = side * 0.18;
    sideLock.rotation.x = 2.95;
    headPivot.add(sideLock);
  }

  if (origin === 'female') {
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.64, 12), hairMat);
    backHair.position.set(0, -0.22, -0.16);
    headPivot.add(backHair);
  }

  // Signature Class Headgear
  if (heroClass === 'mage') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.04, 18), armorMat);
    brim.position.y = 0.3;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.58, 16), armorMat);
    cone.position.set(0, 0.58, -0.03);
    cone.rotation.x = -0.14;
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 18), goldMat);
    hatBand.rotation.x = Math.PI / 2;
    hatBand.position.y = 0.33;
    const hatGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glowMat);
    hatGem.position.set(0, 0.42, 0.28);
    headPivot.add(brim, cone, hatBand, hatGem);
  } else if (heroClass === 'archer') {
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 20), goldMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 0.16;
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glowMat);
    crest.position.set(0, 0.2, 0.34);
    headPivot.add(circlet, crest);
  } else if (heroClass === 'swordsman') {
    const crestHornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), goldMat);
    crestHornL.position.set(-0.24, 0.26, 0.12);
    crestHornL.rotation.z = 0.45;
    const crestHornR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), goldMat);
    crestHornR.position.set(0.24, 0.26, 0.12);
    crestHornR.rotation.z = -0.45;
    headPivot.add(crestHornL, crestHornR);
  }

  return {
    group,
    bodyPivot,
    headPivot,
    rightArm,
    leftArm,
    weaponPivot,
    capeMesh,
    auraRing,
  };
}

export interface FirstPersonHandsRig {
  root: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  weaponGroup: THREE.Group;
  orbMesh?: THREE.Mesh;
}

export function createFirstPersonHandsGroup(
  heroClass: HeroClassId,
  origin: OriginVerse
): FirstPersonHandsRig {
  const root = new THREE.Group();

  const gauntletColor =
    heroClass === 'swordsman'
      ? 0x1e293b
      : heroClass === 'archer'
        ? 0x064e3b
        : 0x1e1b4b;
  const trimColor = origin === 'female' ? 0xfde047 : 0xf59e0b;
  const glowColor =
    heroClass === 'swordsman'
      ? 0x38bdf8
      : heroClass === 'archer'
        ? 0x34d399
        : 0xc084fc;

  const armMat = new THREE.MeshStandardMaterial({
    color: gauntletColor,
    roughness: 0.42,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.24,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });

  // Left Articulated Armored Gauntlet (forearm + gold cuff + flush palm + 4 fingers + thumb)
  const leftHand = new THREE.Group();
  leftHand.position.set(-0.4, -0.31, -0.55);
  const forearmL = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.36, 10), armMat);
  forearmL.rotation.x = Math.PI * 0.42;
  forearmL.rotation.z = -0.25;
  const cuffL = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 16), goldMat);
  cuffL.rotation.x = Math.PI / 2;
  cuffL.position.set(0, 0.13, 0);
  forearmL.add(cuffL);
  const palmL = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.056, 0.115), armMat);
  palmL.position.set(0.044, 0.048, -0.175);
  palmL.rotation.x = -0.12;
  const knuckleL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.032), goldMat);
  knuckleL.position.set(0.044, 0.068, -0.215);
  leftHand.add(forearmL, palmL, knuckleL);
  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.058), armMat);
    finger.position.set(0.012 + f * 0.021, 0.042, -0.248);
    finger.rotation.x = 0.42;
    leftHand.add(finger);
  }
  const thumbL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.055), goldMat);
  thumbL.position.set(0.098, 0.048, -0.185);
  thumbL.rotation.y = -0.45;
  leftHand.add(thumbL);

  // Right Forearm + Articulated Gauntlet + Weapon Mount
  const rightHand = new THREE.Group();
  rightHand.position.set(0.4, -0.31, -0.55);
  const forearmR = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.36, 10), armMat);
  forearmR.rotation.x = Math.PI * 0.42;
  forearmR.rotation.z = 0.22;
  const cuffR = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 16), goldMat);
  cuffR.rotation.x = Math.PI / 2;
  cuffR.position.set(0, 0.13, 0);
  forearmR.add(cuffR);
  const palmR = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.06, 0.105), goldMat);
  palmR.position.set(-0.04, 0.048, -0.175);
  rightHand.add(forearmR, palmR);
  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.05), armMat);
    finger.position.set(-0.07 + f * 0.02, 0.052, -0.225);
    finger.rotation.x = 0.85;
    rightHand.add(finger);
  }

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(-0.04, 0.068, -0.195);
  let orbMesh: THREE.Mesh | undefined;

  if (heroClass === 'swordsman') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 8), armMat);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
    pommel.position.y = -0.09;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.058), goldMat);
    guard.position.y = 0.08;
    const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), glowMat);
    guardGem.position.set(0, 0.085, 0.034);
    const bladeCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.62, 0.022),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
    );
    bladeCore.position.y = 0.42;
    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.58, 0.028), glowMat);
    bladeEdge.position.y = 0.42;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.14, 4), goldMat);
    tip.position.y = 0.80;
    tip.rotation.y = Math.PI / 4;
    weaponGroup.add(hilt, pommel, guard, guardGem, bladeCore, bladeEdge, tip);
    weaponGroup.rotation.set(-0.46, 0.24, 0.34);
  } else if (heroClass === 'archer') {
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.026, 8, 22, Math.PI * 1.15), goldMat);
    bowArc.rotation.z = -Math.PI * 0.58;
    bowArc.rotation.y = 0.35;
    bowArc.position.set(-0.36, 0.12, -0.1);
    const bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.66, 6),
      new THREE.MeshBasicMaterial({ color: 0xa7f3d0 })
    );
    bowString.position.set(-0.36, 0.12, 0.05);
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.64, 8), glowMat);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(-0.22, 0.12, -0.15);
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.1, 6), goldMat);
    arrowHead.rotation.x = -Math.PI / 2;
    arrowHead.position.set(-0.22, 0.12, -0.49);
    weaponGroup.add(bowArc, bowString, arrowShaft, arrowHead);
  } else {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.78, 10), goldMat);
    shaft.position.y = 0.22;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 20), goldMat);
    ring.position.y = 0.66;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 18), glowMat);
    ring2.position.y = 0.66;
    ring2.rotation.y = Math.PI / 3;
    orbMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 1), glowMat);
    orbMesh.position.y = 0.66;
    weaponGroup.add(shaft, ring, ring2, orbMesh);
    weaponGroup.rotation.set(-0.32, 0.12, 0.15);
  }

  rightHand.add(weaponGroup);
  root.add(leftHand, rightHand);

  return { root, leftHand, rightHand, weaponGroup, orbMesh };
}

export function createEnemy3DGroup(
  kind: EnemyKind,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  const flashables: THREE.MeshStandardMaterial[] = [];

  const shadowRadius = kind.includes('boss') ? 1.85 : 0.75;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowRadius * 2, shadowRadius * 2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Telegraph Danger Ring on ground (hidden until enemy telegraphs)
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(shadowRadius * 0.75, shadowRadius * 0.96, 28),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.04;
  group.add(telegraphRing);

  const body = new THREE.Group();
  group.add(body);

  const makeMat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(params);
    flashables.push(m);
    return m;
  };

  if (kind === 'slime') {
    const domeMat = makeMat({
      color: 0x0ea5e9,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
      domeMat
    );
    dome.scale.set(1.16, 0.96, 1.06);
    dome.position.y = 0.15;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      makeMat({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.85 })
    );
    core.position.y = 0.35;
    const specular = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    specular.position.set(-0.24, 0.56, 0.28);
    body.add(dome, core, specular);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const sx of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), eyeMat);
      eye.position.set(sx, 0.38, 0.49);
      body.add(eye);
    }
  } else if (kind === 'mushroom') {
    const stemMat = makeMat({ color: 0xfef3c7, roughness: 0.72 });
    const gillMat = makeMat({ color: 0xfde68a, roughness: 0.85 });
    const capMat = makeMat({ map: textures.mushroomRedCap, roughness: 0.45 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.62, 14), stemMat);
    stem.position.y = 0.36;
    const gills = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.29, 0.12, 14), gillMat);
    gills.position.y = 0.63;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.64, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      capMat
    );
    cap.position.y = 0.65;
    const footMat = makeMat({ color: 0x92400e, roughness: 0.7 });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 8, 8), footMat);
      foot.position.set(side * 0.18, 0.1, 0.08);
      body.add(foot);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      eye.position.set(side * 0.125, 0.46, 0.31);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), browMat);
      brow.position.set(side * 0.125, 0.53, 0.32);
      brow.rotation.z = -side * 0.32;
      body.add(eye, brow);
    }
    body.add(stem, gills, cap);
  } else if (kind === 'wisp') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 1),
      makeMat({ color: 0xc084fc, emissive: 0x7c3aed, emissiveIntensity: 1.25, roughness: 0.22 })
    );
    core.position.y = 0.95;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.04, 8, 24),
      makeMat({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.1 })
    );
    ring.position.y = 0.95;
    ring.rotation.x = Math.PI / 3;
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.028, 6, 20),
      makeMat({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    ring2.position.y = 0.95;
    ring2.rotation.y = Math.PI / 2.5;
    body.add(core, ring, ring2);
  } else if (kind === 'goblin') {
    const skinMat = makeMat({ color: 0x22c55e, roughness: 0.65 });
    const armorMat = makeMat({ color: 0x78350f, roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.68, 12), armorMat);
    torso.position.y = 0.56;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), skinMat);
    head.position.y = 1.06;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), skinMat);
      ear.position.set(side * 0.28, 1.1, 0);
      ear.rotation.z = -side * 1.1;
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      eye.position.set(side * 0.1, 1.08, 0.23);
      body.add(ear, eye);
    }
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.72, 8), armorMat);
    club.position.set(0.42, 0.75, 0.2);
    club.rotation.x = 0.7;
    body.add(torso, head, club);
  } else if (kind === 'golem') {
    const stoneMat = makeMat({ color: 0x475569, roughness: 0.85, metalness: 0.18 });
    const runeMat = makeMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.35 });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), stoneMat);
    torso.position.y = 1.0;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), runeMat);
    core.position.set(0, 1.0, 0.54);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.32), stoneMat);
      arm.position.set(side * 0.82, 0.85, 0.1);
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), runeMat);
      pauldron.position.set(side * 0.82, 1.32, 0.08);
      body.add(arm, pauldron);
    }
    body.add(torso, core);
  } else if (kind === 'treant_boss') {
    // MF_BOSS_001: Mushroom Forest Guardian (Giant Ancient Tree Boss)
    const barkMat = makeMat({
      map: textures.bark,
      bumpMap: textures.barkBump,
      bumpScale: 0.08,
      roughness: 0.88,
    });
    const canopyMat = makeMat({ color: 0x15803d, roughness: 0.72 });
    const eyeMat = makeMat({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.85 });
    const shroomCrownMat = makeMat({
      map: textures.mushroomCyanCap,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
    });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.08, 2.55, 12), barkMat);
    trunk.position.y = 1.28;
    trunk.castShadow = true;
    body.add(trunk);

    // Gnarled root tendrils around base
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.15, 7), barkMat);
      root.position.set(Math.cos(ang) * 0.98, 0.28, Math.sin(ang) * 0.98);
      root.rotation.z = -Math.cos(ang) * 0.95;
      root.rotation.x = Math.sin(ang) * 0.95;
      body.add(root);
    }

    // Glowing amber eyes + furrowed brow ridges
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeMat);
      eye.position.set(side * 0.28, 1.65, 0.7);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.14), barkMat);
      brow.position.set(side * 0.28, 1.82, 0.72);
      brow.rotation.z = -side * 0.28;
      body.add(eye, brow);
    }

    // Massive branch arms + mushroom shoulder caps
    for (const side of [-1, 1]) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.55, 8), barkMat);
      branch.position.set(side * 1.12, 1.45, 0.25);
      branch.rotation.z = side * 0.75;
      branch.rotation.x = 0.35;
      body.add(branch);

      const shoulderShroom = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        shroomCrownMat
      );
      shoulderShroom.position.set(side * 0.94, 2.08, 0.05);
      body.add(shoulderShroom);
    }

    // Crown foliage & glowing central mushroom cap
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), canopyMat);
    crown.scale.set(1.22, 0.8, 1.02);
    crown.position.y = 2.68;
    const crownShroom = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeMat({ map: textures.mushroomRedCap, roughness: 0.5 })
    );
    crownShroom.position.y = 3.24;
    body.add(crown, crownShroom);
  } else {
    // sentinel_boss / dragon_boss
    const metalMat = makeMat({
      color: kind === 'dragon_boss' ? 0x991b1b : 0x312e81,
      roughness: 0.35,
      metalness: 0.65,
    });
    const energyMat = makeMat({
      color: kind === 'dragon_boss' ? 0xf59e0b : 0x38bdf8,
      emissive: kind === 'dragon_boss' ? 0xdc2626 : 0x0ea5e9,
      emissiveIntensity: 1.5,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.45, 1.6, 8), metalMat);
    torso.position.y = 1.25;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), energyMat);
    core.position.set(0, 1.35, 0.52);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), metalMat);
    head.position.y = 2.25;
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.12), energyMat);
      wing.position.set(side * 1.05, 1.65, -0.2);
      wing.rotation.z = side * 0.35;
      body.add(wing);
    }
    body.add(torso, core, head);
  }

  group.userData = {
    body,
    telegraphRing,
    flashables,
  };

  return group;
}

export function createStagePortalGroup(): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.72,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  // Base platform
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.28, 16), stoneMat);
  base.position.y = 0.14;
  group.add(base);

  // Twin Rune Pillars
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.2, 0.46), stoneMat);
    pillar.position.set(side * 1.6, 1.7, 0);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    cap.position.set(side * 1.6, 3.55, 0);
    group.add(pillar, cap);
  }

  // Portal Ring & Vortex Disc
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.12, 12, 32), goldMat);
  ring.position.y = 1.95;
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), vortexMat);
  vortex.position.y = 1.95;
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  innerRing.position.y = 1.95;
  group.add(ring, vortex, innerRing);

  group.userData = { ring, vortex, innerRing };
  return group;
}

export interface EnvironmentRefs {
  group: THREE.Group;
  spores: THREE.Points;
  portalGroup: THREE.Group;
}

export function buildMushroomForestEnvironment(
  environment: 'forest' | 'ruins' | 'citadel',
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): EnvironmentRefs {
  const group = new THREE.Group();

  // 1. Sunlit Cerulean Sky Dome + Sun Halo
  const skyTint =
    environment === 'forest' ? 0xffffff : environment === 'ruins' ? 0xbfdbfe : 0xc4b5fd;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(46, 24, 14),
    new THREE.MeshBasicMaterial({
      map: textures.skyDome,
      color: skyTint,
      side: THREE.BackSide,
      fog: false,
    })
  );
  group.add(skyDome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 24),
    new THREE.MeshBasicMaterial({
      color: environment === 'citadel' ? 0xe0e7ff : 0xfffbeb,
      fog: false,
    })
  );
  sunDisc.position.set(14, 21, -34);
  sunDisc.lookAt(0, 2, 0);
  group.add(sunDisc);

  // 2. Main Sunlit Emerald Meadow Ground
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.forestGround,
    bumpMap: textures.forestBump,
    bumpScale: 0.06,
    color: environment === 'forest' ? 0xffffff : environment === 'ruins' ? 0xdbeafe : 0xd8b4fe,
    roughness: 0.88,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = !isSoftwareGl;
  group.add(ground);

  // 3. Warm Sunlit Cobblestone Forest Trail leading toward the portal
  const trailMat = new THREE.MeshStandardMaterial({
    map: textures.cobblePath,
    roughness: 0.82,
    metalness: 0.05,
  });
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 30), trailMat);
  trail.rotation.x = -Math.PI / 2;
  trail.position.set(0, 0.015, -4.5);
  trail.receiveShadow = !isSoftwareGl;
  group.add(trail);

  // 4. Rustic Wooden Fences flanking both sides of the trail (reference match!)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a25, roughness: 0.86 });
  const postSpotsZ = [3.2, 0.8, -1.6, -4.0, -6.4, -8.8, -13.8];
  const postCount = postSpotsZ.length * 2;
  const railSpansPerSide = postSpotsZ.length - 2; // stop before archway gap (-8.8 to -13.8)
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 8), woodMat, postCount);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.1, 2.45), woodMat, railSpansPerSide * 4);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  let rIdx = 0;

  for (const side of [-1, 1]) {
    const fx = side * 2.75;
    for (let i = 0; i < postSpotsZ.length; i++) {
      dummy.position.set(fx, 0.46, postSpotsZ[i]);
      dummy.rotation.set(0, 0, side * 0.03);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      posts.setMatrixAt(pIdx++, dummy.matrix);

      if (i < railSpansPerSide) {
        const midZ = (postSpotsZ[i] + postSpotsZ[i + 1]) * 0.5;
        for (const railY of [0.34, 0.68]) {
          dummy.position.set(fx, railY, midZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          rails.setMatrixAt(rIdx++, dummy.matrix);
        }
      }
    }
  }
  posts.instanceMatrix.needsUpdate = true;
  rails.instanceMatrix.needsUpdate = true;
  group.add(posts, rails);

  // 5. Weathered Mossy Stone Ruin Archway spanning the trail at z = -11.5
  const ruinStoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.84 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
  const runeGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -11.5);
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.2, 0.85), ruinStoneMat);
    col.position.set(side * 3.1, 2.1, 0);
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), ruinStoneMat);
    colBase.position.set(side * 3.1, 0.27, 0);
    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.88), runeGlowMat);
    runeStrip.position.set(side * 3.1, 2.1, 0);
    const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mossMat);
    mossCap.scale.set(1.2, 0.45, 1.1);
    mossCap.position.set(side * 3.0, 4.2, 0);
    archGroup.add(col, colBase, runeStrip, mossCap);
  }
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.38, 8, 20, Math.PI), ruinStoneMat);
  archRing.position.set(0, 4.0, 0);
  archGroup.add(archRing);
  group.add(archGroup);

  // 6. Hero Giant & Glowing Mushrooms flanking the clearing (with underside gills!)
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const gillMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.86 });
  const redCapMat = new THREE.MeshStandardMaterial({ map: textures.mushroomRedCap, roughness: 0.45 });
  const cyanCapMat = new THREE.MeshStandardMaterial({
    map: textures.mushroomCyanCap,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  const giantMushroomSpots: Array<[number, number, number, boolean]> = [
    [-7.4, -3.5, 1.45, false],
    [7.6, -5.0, 1.65, true],
    [-8.6, -10.2, 1.9, true],
    [8.2, -11.2, 1.5, false],
    [-6.0, 2.2, 1.15, true],
    [6.4, 1.5, 1.25, false],
  ];

  for (const [mx, mz, scale, glowing] of giantMushroomSpots) {
    const shroom = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.56, 2.1, 12), stemMat);
    stem.position.y = 1.05;
    const gills = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.42, 0.25, 14), gillMat);
    gills.position.y = 1.98;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1.38, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      glowing ? cyanCapMat : redCapMat
    );
    cap.position.y = 2.02;
    shroom.add(stem, gills, cap);
    shroom.position.set(mx, 0, mz);
    shroom.scale.setScalar(scale);
    group.add(shroom);
  }

  // 7. Glowing Blue Arcane Crystal Clusters along path borders
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.2,
  });
  for (const [cx, cz, s] of [
    [-3.7, 2.4, 0.9],
    [3.8, 0.4, 1.05],
    [-4.1, -6.2, 1.1],
    [4.0, -7.8, 0.95],
  ]) {
    const cluster = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9 + k * 0.22, 5), crystalMat);
      shard.position.set((k - 1) * 0.18, 0.45, (k % 2) * 0.12);
      shard.rotation.z = (k - 1) * 0.28;
      cluster.add(shard);
    }
    cluster.position.set(cx, 0, cz);
    cluster.scale.setScalar(s);
    group.add(cluster);
  }

  // 8. Layered Perimeter Trees & Mossy Boulders (InstancedMesh)
  const treeCount = isSoftwareGl ? 18 : 34;
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.bark,
    roughness: 0.9,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: environment === 'citadel' ? 0x4338ca : 0x22c55e,
    roughness: 0.78,
  });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.52, 4.2, 8), trunkMat, treeCount);
  const crownsLower = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 3.8, 8), foliageMat, treeCount);
  const crownsUpper = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, 3.2, 8), foliageMat, treeCount);
  const tintColor = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = 12.8 + (i % 4) * 3.2;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius - 3.5;
    const s = 0.85 + (i % 3) * 0.25;

    dummy.position.set(tx, 2.1 * s, tz);
    dummy.scale.setScalar(s);
    dummy.rotation.set(0, i * 0.8, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.3 * s, tz);
    dummy.updateMatrix();
    crownsLower.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 6.2 * s, tz);
    dummy.updateMatrix();
    crownsUpper.setMatrixAt(i, dummy.matrix);

    tintColor.setHSL(0.35 + ((i % 5) - 2) * 0.015, 0.58, 0.36 + (i % 3) * 0.06);
    if (environment === 'citadel') tintColor.setHex(0x6366f1);
    crownsLower.setColorAt(i, tintColor);
    crownsUpper.setColorAt(i, tintColor.clone().offsetHSL(0, 0, 0.06));
  }
  trunks.instanceMatrix.needsUpdate = true;
  crownsLower.instanceMatrix.needsUpdate = true;
  crownsUpper.instanceMatrix.needsUpdate = true;
  if (crownsLower.instanceColor) crownsLower.instanceColor.needsUpdate = true;
  if (crownsUpper.instanceColor) crownsUpper.instanceColor.needsUpdate = true;
  group.add(trunks, crownsLower, crownsUpper);

  // Instanced Rocks along path edges
  const rockCount = isSoftwareGl ? 14 : 24;
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.52, 0),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 }),
    rockCount
  );
  for (let i = 0; i < rockCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rx = side * (4.3 + (i % 5) * 1.1);
    const rz = 4.2 - i * 0.85;
    dummy.position.set(rx, 0.24, rz);
    dummy.scale.set(1 + (i % 3) * 0.3, 0.65, 1);
    dummy.rotation.set(0.2 * i, 0.5 * i, 0);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  group.add(rocks);

  // 9. Distant Pearl-White & Royal-Azure Sky Citadel Spires on Horizon (reference signature!)
  const citadelWallMat = new THREE.MeshStandardMaterial({
    color: environment === 'citadel' ? 0xc7d2fe : 0xf1f5f9,
    roughness: 0.55,
  });
  const citadelRoofMat = new THREE.MeshStandardMaterial({
    color: environment === 'citadel' ? 0x6366f1 : 0x2563eb,
    roughness: 0.38,
    metalness: 0.25,
  });
  for (const [sx, sy, sz, h] of [
    [-10, 4.2, -26, 9],
    [0, 5.8, -28, 12.5],
    [10.5, 4.4, -25, 8.8],
  ]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, h, 8), citadelWallMat);
    tower.position.set(sx, sy, sz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 3.1, 8), citadelRoofMat);
    roof.position.set(sx, sy + h / 2 + 1.55, sz);
    group.add(tower, roof);
  }

  // 10. Stage Portal at far end of path
  const portalGroup = createStagePortalGroup();
  portalGroup.position.set(0, 0, -16.5);
  group.add(portalGroup);

  // 11. Floating Sunlit Forest Spores
  const sporeCount = isSoftwareGl ? 60 : 140;
  const sporePos = new Float32Array(sporeCount * 3);
  for (let i = 0; i < sporeCount; i++) {
    sporePos[i * 3] = ((i * 37) % 24) - 12;
    sporePos[i * 3 + 1] = 0.4 + ((i * 19) % 45) * 0.12;
    sporePos[i * 3 + 2] = 6 - ((i * 23) % 22);
  }
  const sporeGeo = new THREE.BufferGeometry();
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const spores = new THREE.Points(
    sporeGeo,
    new THREE.PointsMaterial({
      map: textures.particleGlow,
      color: 0xfde047,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(spores);

  return { group, spores, portalGroup };
}
