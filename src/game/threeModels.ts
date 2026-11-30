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
    roughness: 0.38,
    metalness: 0.56,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: palette.cloth,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.22,
    metalness: 0.88,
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

  // Flowing Cape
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
  leftSigilRing?: THREE.Mesh;
}

/**
 * Builds an articulated first-person gauntlet (armored bracer, gold vambrace trim,
 * glowing mana channel, contoured palm & segmented fingers) + bespoke beveled weapon.
 */
export function createFirstPersonHandsGroup(
  heroClass: HeroClassId,
  origin: OriginVerse
): FirstPersonHandsRig {
  const root = new THREE.Group();

  const gauntletColor =
    heroClass === 'swordsman'
      ? 0x1e2538
      : heroClass === 'archer'
        ? 0x0d3b2e
        : 0x1e1b4b;
  const trimColor = origin === 'female' ? 0xfde047 : 0xf59e0b;
  const glowColor =
    heroClass === 'swordsman'
      ? 0x38bdf8
      : heroClass === 'archer'
        ? 0x34d399
        : 0xc084fc;

  const darkSteelMat = new THREE.MeshPhysicalMaterial({
    color: gauntletColor,
    roughness: 0.34,
    metalness: 0.72,
    clearcoat: 0.3,
  });
  const silverSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.16,
    metalness: 0.92,
    clearcoat: 0.45,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3f2314,
    roughness: 0.82,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: trimColor,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.75,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Helper to assemble an articulated armored forearm + gauntlet
  const buildArmoredGauntlet = (isLeft: boolean, gripping: boolean): THREE.Group => {
    const handGroup = new THREE.Group();
    const s = isLeft ? 1 : -1;

    // Forearm bracer angled forward from lower corner
    const forearm = new THREE.Group();
    forearm.rotation.set(Math.PI * 0.43, isLeft ? -0.18 : 0.18, isLeft ? -0.22 : 0.22);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.074, 0.42, 12),
      darkSteelMat
    );
    const dorsalPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.28, 0.032),
      silverSteelMat
    );
    dorsalPlate.position.set(0, 0.02, -0.042);

    const manaStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.22, 0.012),
      glowMat
    );
    manaStrip.position.set(0, 0.02, -0.058);

    const wristCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.012, 8, 16),
      goldMat
    );
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.y = 0.15;

    const elbowTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.074, 0.014, 8, 16),
      goldMat
    );
    elbowTrim.rotation.x = Math.PI / 2;
    elbowTrim.position.y = -0.16;

    forearm.add(sleeve, dorsalPlate, manaStrip, wristCuff, elbowTrim);
    handGroup.add(forearm);

    // Armored Palm & Knuckle Shield
    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.048, 0.11),
      darkSteelMat
    );
    palm.position.set(s * 0.045, 0.052, -0.18);
    palm.rotation.set(-0.14, isLeft ? -0.15 : 0.15, isLeft ? 0.14 : -0.14);

    const knucklePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.094, 0.022, 0.034),
      goldMat
    );
    knucklePlate.position.set(s * 0.045, 0.074, -0.218);
    knucklePlate.rotation.copy(palm.rotation);

    const palmGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), glowMat);
    palmGem.position.set(s * 0.045, 0.082, -0.185);
    handGroup.add(palm, knucklePlate, palmGem);

    // 4 Articulated Two-Joint Fingers
    for (let f = 0; f < 4; f++) {
      const fingerPivot = new THREE.Group();
      const offsetX = isLeft ? 0.012 + f * 0.022 : -0.078 + f * 0.022;
      fingerPivot.position.set(offsetX, 0.056, -0.232);
      fingerPivot.rotation.x = gripping ? 0.88 : 0.28 + f * 0.04;
      fingerPivot.rotation.y = isLeft ? -0.08 : 0.08;

      const phalanx1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.017, 0.018, 0.042),
        silverSteelMat
      );
      phalanx1.position.z = -0.02;

      const jointTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.016, 0.012),
        goldMat
      );
      jointTrim.position.z = -0.042;

      const phalanx2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.016, 0.034),
        darkSteelMat
      );
      phalanx2.position.set(0, -0.012, -0.055);
      phalanx2.rotation.x = gripping ? 0.95 : 0.48;

      fingerPivot.add(phalanx1, jointTrim, phalanx2);
      handGroup.add(fingerPivot);
    }

    // Articulated Thumb
    const thumb = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.02, 0.062),
      silverSteelMat
    );
    thumb.position.set(s * 0.095, 0.054, -0.185);
    thumb.rotation.set(gripping ? 0.35 : 0.1, isLeft ? -0.52 : 0.52, 0);
    handGroup.add(thumb);

    return handGroup;
  };

  // Left Gauntlet (Open combat guard pose tucked cleanly in lower-left corner)
  const leftHand = buildArmoredGauntlet(true, heroClass === 'archer');
  leftHand.position.set(-0.46, -0.37, -0.5);

  // Right Gauntlet (Weapon grip tucked cleanly in lower-right corner)
  const rightHand = buildArmoredGauntlet(false, true);
  rightHand.position.set(0.54, -0.39, -0.52);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(-0.04, 0.062, -0.195);
  let orbMesh: THREE.Mesh | undefined;
  let leftSigilRing: THREE.Mesh | undefined;

  if (heroClass === 'swordsman') {
    // Tapered Double-Beveled Arcane Runic Greatsword (ExtrudeGeometry silhouette)
    const hilt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.024, 0.22, 10),
      leatherMat
    );
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), goldMat);
    pommel.position.y = -0.115;
    const pommelGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), glowMat);
    pommelGem.position.set(0, -0.115, 0.02);

    // Swept Winged Crossguard
    const guardShape = new THREE.Shape();
    guardShape.moveTo(-0.145, 0.026);
    guardShape.lineTo(-0.045, 0.032);
    guardShape.lineTo(0, 0.05);
    guardShape.lineTo(0.045, 0.032);
    guardShape.lineTo(0.145, 0.026);
    guardShape.lineTo(0.11, -0.018);
    guardShape.lineTo(0, -0.022);
    guardShape.lineTo(-0.11, -0.018);
    guardShape.closePath();

    const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    guardGeo.center();
    const guard = new THREE.Mesh(guardGeo, goldMat);
    guard.position.y = 0.11;

    const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), glowMat);
    guardGem.scale.set(0.8, 1.2, 0.7);
    guardGem.position.set(0, 0.112, 0.026);

    // Tapered Steel Blade Silhouette
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.044, 0);
    bladeShape.lineTo(-0.035, 0.50);
    bladeShape.lineTo(0, 0.69);
    bladeShape.lineTo(0.035, 0.50);
    bladeShape.lineTo(0.044, 0);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.009,
      bevelSegments: 1,
    });
    bladeGeo.translate(0, 0, -0.007);
    const blade = new THREE.Mesh(bladeGeo, silverSteelMat);
    blade.position.y = 0.125;

    // Luminous Central Fuller & Energy Edge
    const fuller = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.48, 0.032),
      glowMat
    );
    fuller.position.y = 0.39;

    const edgeGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.52, 0.028),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8 })
    );
    edgeGlow.position.set(-0.04, 0.39, 0);

    weaponGroup.add(hilt, pommel, pommelGem, guard, guardGem, blade, fuller, edgeGlow);
    // Angled diagonally forward on the lower-right so center crosshair & ruin arch stay open
    weaponGroup.rotation.set(-0.76, -0.2, 0.16);
  } else if (heroClass === 'archer') {
    // Sylvan Curved Recurve Bow + Nocked Emerald Arrow
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.46, -0.14),
      new THREE.Vector3(-0.36, 0.24, -0.24),
      new THREE.Vector3(-0.34, 0.0, -0.18),
      new THREE.Vector3(-0.36, -0.24, -0.24),
      new THREE.Vector3(-0.32, -0.44, -0.14),
    ]);
    const bowLimbs = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.022, 8, false), goldMat);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 10), leatherMat);
    grip.position.set(-0.34, 0.0, -0.18);

    const bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0035, 0.88, 6),
      new THREE.MeshBasicMaterial({ color: 0xa7f3d0 })
    );
    bowString.position.set(-0.32, 0.01, -0.12);

    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.66, 8), silverSteelMat);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(-0.22, 0.06, -0.26);

    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), glowMat);
    arrowHead.rotation.x = -Math.PI / 2;
    arrowHead.position.set(-0.22, 0.06, -0.61);

    weaponGroup.add(bowLimbs, grip, bowString, arrowShaft, arrowHead);
  } else {
    // Celestial Astrolabe Staff + Floating Left-Hand Mana Sigil
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.82, 12), darkSteelMat);
    shaft.position.y = 0.22;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.1, 12), goldMat);
    collar.position.y = 0.56;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 24), goldMat);
    ring.position.y = 0.7;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.012, 8, 20), glowMat);
    ring2.position.y = 0.7;
    ring2.rotation.y = Math.PI / 3;
    orbMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 1), glowMat);
    orbMesh.position.y = 0.7;
    weaponGroup.add(shaft, collar, ring, ring2, orbMesh);
    weaponGroup.rotation.set(-0.42, 0.22, 0.24);

    // Floating Left-Hand Arcane Cast Ring
    leftSigilRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.008, 6, 24),
      new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.85 })
    );
    leftSigilRing.rotation.x = Math.PI / 2;
    leftSigilRing.position.set(0.045, 0.13, -0.19);
    leftHand.add(leftSigilRing);
  }

  rightHand.add(weaponGroup);
  root.add(leftHand, rightHand);

  return { root, leftHand, rightHand, weaponGroup, orbMesh, leftSigilRing };
}

export function createEnemy3DGroup(
  kind: EnemyKind,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  const flashables: THREE.MeshStandardMaterial[] = [];

  const shadowRadius = kind.includes('boss') ? 2.15 : 0.78;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowRadius * 2, shadowRadius * 2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Telegraph Danger Ring on ground
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(shadowRadius * 0.75, shadowRadius * 0.98, 32),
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

  let leftArmPivot: THREE.Group | undefined;
  let rightArmPivot: THREE.Group | undefined;

  if (kind === 'slime') {
    // Cute Glossy Forest Slime matching reference (emerald/aqua gel + core + expressive anime eyes)
    const gelMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.88,
    });
    flashables.push(gelMat);

    // Sculpted teardrop dome via LatheGeometry
    const slimePoints = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(0.62, 0.02),
      new THREE.Vector2(0.66, 0.18),
      new THREE.Vector2(0.58, 0.44),
      new THREE.Vector2(0.42, 0.68),
      new THREE.Vector2(0.18, 0.84),
      new THREE.Vector2(0.0, 0.88),
    ];
    const dome = new THREE.Mesh(new THREE.LatheGeometry(slimePoints, 20), gelMat);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 1),
      makeMat({ color: 0xa7f3d0, emissive: 0x34d399, emissiveIntensity: 1.25, roughness: 0.2 })
    );
    core.position.y = 0.36;

    const topSprout = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      gelMat
    );
    topSprout.scale.set(0.9, 1.35, 0.9);
    topSprout.position.set(0.04, 0.88, -0.02);

    const specular = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    specular.scale.set(1.2, 0.7, 0.6);
    specular.position.set(-0.24, 0.62, 0.32);

    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeDark = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const sx of [-0.19, 0.19]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeDark);
      eye.scale.set(0.95, 1.25, 0.55);
      eye.position.set(sx, 0.4, 0.54);
      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeWhite);
      catchlight.position.set(sx - 0.022, 0.43, 0.578);
      body.add(eye, catchlight);
    }
    body.add(dome, core, topSprout, specular);
  } else if (kind === 'mushroom') {
    // Organic LatheGeometry Spore Mushroom Creature
    const stemMat = makeMat({ color: 0xfef3c7, roughness: 0.72 });
    const gillMat = makeMat({ color: 0xfde68a, roughness: 0.85 });
    const capMat = makeMat({ map: textures.mushroomRedCap, roughness: 0.38 });

    const stemProfile = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(0.38, 0.1),
      new THREE.Vector2(0.36, 0.34),
      new THREE.Vector2(0.28, 0.62),
      new THREE.Vector2(0.22, 0.74),
    ];
    const stem = new THREE.Mesh(new THREE.LatheGeometry(stemProfile, 16), stemMat);
    const gills = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.27, 0.14, 16), gillMat);
    gills.position.y = 0.68;

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat
    );
    cap.scale.set(1.06, 0.85, 1.06);
    cap.position.y = 0.7;

    const footMat = makeMat({ color: 0x78350f, roughness: 0.75 });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), footMat);
      foot.scale.set(1.0, 0.65, 1.35);
      foot.position.set(side * 0.2, 0.07, 0.08);
      body.add(foot);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.064, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      eye.position.set(side * 0.13, 0.46, 0.33);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.04), browMat);
      brow.position.set(side * 0.13, 0.54, 0.34);
      brow.rotation.z = -side * 0.32;
      body.add(eye, brow);
    }
    body.add(stem, gills, cap);
  } else if (kind === 'wisp') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 1),
      makeMat({ color: 0xc084fc, emissive: 0x7c3aed, emissiveIntensity: 1.4, roughness: 0.2 })
    );
    core.position.y = 0.98;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.04, 8, 24),
      makeMat({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.15 })
    );
    ring.position.y = 0.98;
    ring.rotation.x = Math.PI / 3;
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.03, 6, 20),
      makeMat({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.95 })
    );
    ring2.position.y = 0.98;
    ring2.rotation.y = Math.PI / 2.5;
    body.add(core, ring, ring2);
  } else if (kind === 'goblin') {
    const skinMat = makeMat({ color: 0x4ade80, roughness: 0.62 });
    const armorMat = makeMat({ map: textures.bark, color: 0x78350f, roughness: 0.72 });
    const steelMat = makeMat({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.8 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.68, 12), armorMat);
    torso.position.y = 0.56;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), skinMat);
    head.position.y = 1.08;

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), skinMat);
      ear.position.set(side * 0.3, 1.12, 0);
      ear.rotation.z = -side * 1.15;
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      eye.position.set(side * 0.1, 1.1, 0.23);
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), armorMat);
      pauldron.position.set(side * 0.34, 0.82, 0);
      body.add(ear, eye, pauldron);
    }

    rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.38, 0.78, 0.1);
    const club = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.16), steelMat);
    club.position.set(0.05, 0.2, 0.2);
    club.rotation.x = 0.75;
    rightArmPivot.add(club);
    body.add(torso, head, rightArmPivot);
  } else if (kind === 'golem') {
    const stoneMat = makeMat({ map: textures.ruinStone, roughness: 0.84, metalness: 0.14 });
    const runeMat = makeMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.55 });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), stoneMat);
    torso.position.y = 1.06;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), runeMat);
    core.position.set(0, 1.06, 0.56);
    leftArmPivot = new THREE.Group();
    rightArmPivot = new THREE.Group();
    for (const side of [-1, 1]) {
      const armP = side < 0 ? leftArmPivot : rightArmPivot;
      armP.position.set(side * 0.84, 1.24, 0.08);
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), runeMat);
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.34), stoneMat);
      forearm.position.y = -0.46;
      armP.add(pauldron, forearm);
      body.add(armP);
    }
    body.add(torso, core);
  } else if (kind === 'treant_boss') {
    // MF_BOSS_001: Colossal Ancient Treant Boss matching Reference Image 1 (Panel 7) & Reference 2!
    const barkMat = makeMat({
      map: textures.bark,
      bumpMap: textures.barkBump,
      bumpScale: 0.12,
      roughness: 0.88,
    });
    const canopyMat = makeMat({
      map: textures.canopy,
      color: 0x22c55e,
      roughness: 0.76,
    });
    const heartCoreMat = makeMat({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const eyeMat = makeMat({
      color: 0xf59e0b,
      emissive: 0xea580c,
      emissiveIntensity: 1.15,
    });
    const shroomCrownMat = makeMat({
      map: textures.mushroomCyanCap,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
    });

    // Wide Gnarled Root Legs planted on floor
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2 + 0.25;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 7), barkMat);
      root.position.set(Math.cos(ang) * 1.15, 0.35, Math.sin(ang) * 1.05);
      root.rotation.z = -Math.cos(ang) * 0.88;
      root.rotation.x = Math.sin(ang) * 0.88;
      root.castShadow = true;
      body.add(root);
    }

    // Hollowed Ancient Bark Torso with Ribbed Roots
    const lowerTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.18, 1.4, 12), barkMat);
    lowerTrunk.position.y = 0.75;
    lowerTrunk.castShadow = true;
    body.add(lowerTrunk);

    // Ribcage bark pillars enclosing glowing emerald Heartwood Core
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.45, 8), barkMat);
      rib.position.set(side * 0.56, 1.55, 0.15);
      rib.rotation.z = side * -0.18;
      body.add(rib);
    }
    const backSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.72, 1.45, 10), barkMat);
    backSpine.position.set(0, 1.55, -0.35);
    body.add(backSpine);

    const heartCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), heartCoreMat);
    heartCore.position.set(0, 1.48, 0.28);
    body.add(heartCore);

    // Fierce Horned Wooden Head, Jagged Jaw & Blazing Amber Eyes
    const headBlock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), barkMat);
    headBlock.scale.set(1.08, 1.12, 0.95);
    headBlock.position.set(0, 2.38, 0.18);
    body.add(headBlock);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeMat);
      eye.scale.set(1.25, 0.75, 0.7);
      eye.position.set(side * 0.28, 2.42, 0.74);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.18), barkMat);
      brow.position.set(side * 0.3, 2.58, 0.76);
      brow.rotation.z = -side * 0.32;

      // Towering Stag-Root Antler Horns
      const antler = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.25, 6), barkMat);
      antler.position.set(side * 0.62, 3.15, 0.08);
      antler.rotation.z = -side * 0.42;
      antler.rotation.x = -0.15;

      const foliageCluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), canopyMat);
      foliageCluster.position.set(side * 0.85, 3.18, -0.05);

      body.add(eye, brow, antler, foliageCluster);
    }

    // Colossal Articulated Branch Arms & Heavy Boulder-Bark Fists
    leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-1.12, 2.1, 0.12);
    rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(1.12, 2.1, 0.12);

    for (const side of [-1, 1]) {
      const armPivot = side < 0 ? leftArmPivot : rightArmPivot;
      const shoulderBough = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), barkMat);
      const shoulderShroom = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        shroomCrownMat
      );
      shoulderShroom.position.set(side * 0.1, 0.44, -0.05);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.05, 8), barkMat);
      upperArm.position.set(side * 0.28, -0.45, 0.12);
      upperArm.rotation.z = side * 0.35;

      const giantFist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), barkMat);
      giantFist.position.set(side * 0.46, -1.08, 0.36);

      const fistCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), heartCoreMat);
      fistCore.position.set(side * 0.46, -1.08, 0.65);

      const armMoss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), canopyMat);
      armMoss.position.set(side * 0.34, -0.25, 0.14);

      armPivot.add(shoulderBough, shoulderShroom, upperArm, giantFist, fistCore, armMoss);
      body.add(armPivot);
    }

    // Lush Canopy Crown & Glowing Central Mushroom Crest
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), canopyMat);
    crown.scale.set(1.35, 0.72, 1.05);
    crown.position.set(0, 3.35, -0.15);
    const crownShroom = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeMat({ map: textures.mushroomRedCap, roughness: 0.48 })
    );
    crownShroom.position.set(0, 3.82, -0.12);
    body.add(crown, crownShroom);
  } else {
    // sentinel_boss / dragon_boss
    const metalMat = makeMat({
      color: kind === 'dragon_boss' ? 0x991b1b : 0x312e81,
      roughness: 0.32,
      metalness: 0.72,
    });
    const energyMat = makeMat({
      color: kind === 'dragon_boss' ? 0xf59e0b : 0x38bdf8,
      emissive: kind === 'dragon_boss' ? 0xdc2626 : 0x0ea5e9,
      emissiveIntensity: 1.6,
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
    leftArmPivot,
    rightArmPivot,
  };

  return group;
}

export function createStagePortalGroup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.ruinStone,
    roughness: 0.78,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.35,
  });
  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  // Base carved circular dais
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.65, 0.32, 18), stoneMat);
  base.position.y = 0.16;
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.08, 8, 32), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.32;
  group.add(base, trimRing);

  // Twin Rune Pillars
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 3.3, 0.52), stoneMat);
    pillar.position.set(side * 1.65, 1.75, 0);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    cap.position.set(side * 1.65, 3.65, 0);
    group.add(pillar, cap);
  }

  // Portal Ring & Vortex Disc
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.12, 12, 32), goldMat);
  ring.position.y = 1.98;
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.26, 28), vortexMat);
  vortex.position.y = 1.98;
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.055, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  innerRing.position.y = 1.98;
  group.add(ring, vortex, innerRing);

  group.userData = { ring, vortex, innerRing };
  return group;
}

export interface EnvironmentRefs {
  group: THREE.Group;
  spores: THREE.Points;
  portalGroup: THREE.Group;
  sunBeams: THREE.Mesh[];
}

export function buildMushroomForestEnvironment(
  environment: 'forest' | 'ruins' | 'citadel',
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): EnvironmentRefs {
  const group = new THREE.Group();

  // 1. Panoramic Anime Sky Vista & Floating Sky Citadel Dome (oriented straight ahead at -Z!)
  const skyTint =
    environment === 'forest' ? 0xffffff : environment === 'ruins' ? 0xcfe8ff : 0xc4b5fd;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    new THREE.MeshBasicMaterial({
      map: textures.skyDome,
      color: skyTint,
      side: THREE.BackSide,
      fog: false,
    })
  );
  skyDome.rotation.y = Math.PI * 0.5;
  group.add(skyDome);

  // Soft warm atmospheric sun glow (subtle golden haze behind upper canopy)
  const sunGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      map: textures.particleGlow,
      color: environment === 'citadel' ? 0xc7d2fe : 0xfef3c7,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunGlow.position.set(-14, 21, -38);
  sunGlow.lookAt(0, 2, 0);
  group.add(sunGlow);

  // 2. Lush Sunlit Emerald Meadow Ground
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.forestGround,
    bumpMap: textures.forestBump,
    bumpScale: 0.08,
    color: environment === 'forest' ? 0xffffff : environment === 'ruins' ? 0xdbeafe : 0xd8b4fe,
    roughness: 0.9,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = !isSoftwareGl;
  group.add(ground);

  // Rolling Grassy Forest Side Berms so clearing edges feel naturally terraced
  const bermMat = new THREE.MeshStandardMaterial({
    map: textures.forestGround,
    color: 0xd9f99d,
    roughness: 0.92,
  });
  for (const side of [-1, 1]) {
    const berm = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, 1.35, 16), bermMat);
    berm.scale.set(1.2, 1.0, 5.2);
    berm.position.set(side * 12.2, 0.3, -5);
    group.add(berm);
  }

  // 3. Sunlit Mossy Earth & Weathered Stone Forest Trail
  const trailMat = new THREE.MeshStandardMaterial({
    map: textures.cobblePath,
    roughness: 0.84,
    metalness: 0.04,
  });
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 32), trailMat);
  trail.rotation.x = -Math.PI / 2;
  trail.position.set(0, 0.018, -5.0);
  trail.receiveShadow = !isSoftwareGl;
  group.add(trail);

  // 4. Weathered Mossy Border Stones & Trail Lantern Posts flanking the path
  const borderRockCount = isSoftwareGl ? 22 : 38;
  const ruinStoneMat = new THREE.MeshStandardMaterial({
    map: textures.ruinStone,
    roughness: 0.85,
    metalness: 0.06,
  });
  const borderRocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.42, 0),
    ruinStoneMat,
    borderRockCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < borderRockCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const t = Math.floor(i / 2);
    const rx = side * (3.1 + (t % 3) * 0.45);
    const rz = 4.6 - t * 1.15;
    dummy.position.set(rx, 0.18, rz);
    dummy.scale.set(1.0 + (t % 3) * 0.25, 0.58 + (t % 2) * 0.18, 0.95);
    dummy.rotation.set(0.15 * t, 0.65 * i, 0.1 * side);
    dummy.updateMatrix();
    borderRocks.setMatrixAt(i, dummy.matrix);
  }
  borderRocks.instanceMatrix.needsUpdate = true;
  borderRocks.computeBoundingSphere();
  group.add(borderRocks);

  // 5. Instanced Lush Grass & Fern Tufts along the forest trail & tree bases
  const grassCount = isSoftwareGl ? 90 : 180;
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grassTuft,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const grassGeo = new THREE.PlaneGeometry(0.95, 0.78);
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount * 2);
  const tintColor = new THREE.Color();
  let gIdx = 0;
  for (let i = 0; i < grassCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const gx = side * (2.65 + ((i * 7) % 11) * 0.65);
    const gz = 4.8 - ((i * 13) % 24);
    const s = 0.75 + (i % 4) * 0.18;
    const yaw = (i * 0.9) % Math.PI;
    tintColor.setHSL(0.32 + (i % 4) * 0.02, 0.65, 0.75 + (i % 3) * 0.08);

    // Crossed two-plane tuft for full 3D silhouette from all angles
    for (let p = 0; p < 2; p++) {
      dummy.position.set(gx, 0.35 * s, gz);
      dummy.rotation.set(0, yaw + p * (Math.PI / 2), 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(gIdx, dummy.matrix);
      grassMesh.setColorAt(gIdx, tintColor);
      gIdx++;
    }
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  group.add(grassMesh);

  // 6. Weathered Mossy Stone Temple Ruin Archway & Broken Columns (reference match!)
  const mossMat = new THREE.MeshStandardMaterial({
    map: textures.canopy,
    color: 0x65a30d,
    roughness: 0.88,
  });
  const runeGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -11.5);
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.95), ruinStoneMat);
    col.position.set(side * 3.35, 2.2, 0);
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 1.3), ruinStoneMat);
    colBase.position.set(side * 3.35, 0.3, 0);
    const colCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.38, 1.22), ruinStoneMat);
    colCap.position.set(side * 3.35, 4.45, 0);
    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.98), runeGlowMat);
    runeStrip.position.set(side * 3.35, 2.2, 0);
    const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), mossMat);
    mossCap.scale.set(1.25, 0.48, 1.15);
    mossCap.position.set(side * 3.2, 4.68, 0.08);
    archGroup.add(col, colBase, colCap, runeStrip, mossCap);
  }
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.42, 8, 22, Math.PI), ruinStoneMat);
  archRing.position.set(0, 4.35, 0);
  const archMoss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), mossMat);
  archMoss.scale.set(1.8, 0.42, 0.8);
  archMoss.position.set(-0.6, 7.65, 0.15);
  archGroup.add(archRing, archMoss);
  group.add(archGroup);

  // Additional ruined side pillars in mid-ground
  for (const [px, pz, h] of [
    [-5.4, -7.2, 2.8],
    [5.8, -8.4, 3.2],
  ]) {
    const ruinCol = new THREE.Mesh(new THREE.BoxGeometry(0.75, h, 0.75), ruinStoneMat);
    ruinCol.position.set(px, h / 2, pz);
    const ruinBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.45, 1.05), ruinStoneMat);
    ruinBase.position.set(px, 0.22, pz);
    const ruinMoss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), mossMat);
    ruinMoss.scale.set(1.1, 0.45, 1.1);
    ruinMoss.position.set(px, h + 0.08, pz);
    group.add(ruinCol, ruinBase, ruinMoss);
  }

  // 7. Hero Giant & Bioluminescent Mushrooms with Textured Organic Stems
  const stemMat = new THREE.MeshStandardMaterial({
    bumpMap: textures.barkBump,
    bumpScale: 0.04,
    color: 0xf6ebd2,
    roughness: 0.82,
  });
  const gillMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.86 });
  const redCapMat = new THREE.MeshStandardMaterial({ map: textures.mushroomRedCap, roughness: 0.4 });
  const cyanCapMat = new THREE.MeshStandardMaterial({
    map: textures.mushroomCyanCap,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.32,
  });

  const stemProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.46, 0.45),
    new THREE.Vector2(0.35, 1.25),
    new THREE.Vector2(0.42, 2.02),
  ];
  const giantStemGeo = new THREE.LatheGeometry(stemProfile, 14);

  const giantMushroomSpots: Array<[number, number, number, boolean]> = [
    [-6.6, -4.4, 1.02, false],
    [6.8, -5.6, 1.15, true],
    [-8.4, -10.5, 1.32, true],
    [8.0, -11.4, 1.12, false],
    [-5.8, 0.6, 0.78, true],
    [6.1, -0.4, 0.84, false],
  ];

  for (const [mx, mz, scale, glowing] of giantMushroomSpots) {
    const shroom = new THREE.Group();
    const stem = new THREE.Mesh(giantStemGeo, stemMat);
    const gills = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 0.42, 0.24, 16), gillMat);
    gills.position.y = 1.96;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      glowing ? cyanCapMat : redCapMat
    );
    cap.position.y = 2.0;
    shroom.add(stem, gills, cap);
    shroom.position.set(mx, 0, mz);
    shroom.scale.setScalar(scale);
    group.add(shroom);
  }

  // 8. Faceted Glowing Blue Arcane Crystal Clusters (placed outside enemy lane!)
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.25,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 1.0,
  });
  for (const [cx, cz, s] of [
    [-4.9, 1.4, 0.82],
    [4.8, 0.2, 0.92],
    [-4.6, -6.2, 1.05],
    [4.5, -7.8, 0.92],
  ]) {
    const cluster = new THREE.Group();
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), ruinStoneMat);
    baseRock.scale.set(1.2, 0.55, 1.2);
    baseRock.position.y = 0.12;
    cluster.add(baseRock);
    for (let k = 0; k < 3; k++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95 + k * 0.24, 6), crystalMat);
      shard.position.set((k - 1) * 0.18, 0.48, (k % 2) * 0.12);
      shard.rotation.z = (k - 1) * 0.28;
      cluster.add(shard);
    }
    cluster.position.set(cx, 0, cz);
    cluster.scale.setScalar(s);
    group.add(cluster);
  }

  // 9. Gnarled Branching Ancient Forest Trees (Organic Oak Canopy instead of flat pine cones!)
  const treeCount = isSoftwareGl ? 20 : 34;
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.bark,
    bumpMap: textures.barkBump,
    bumpScale: 0.08,
    roughness: 0.9,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    map: textures.canopy,
    color: environment === 'citadel' ? 0x6366f1 : 0xffffff,
    roughness: 0.8,
  });

  const trunkGeo = new THREE.CylinderGeometry(0.36, 0.72, 4.8, 10);
  const canopyGeo = new THREE.IcosahedronGeometry(2.1, 2);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopyMain = new THREE.InstancedMesh(canopyGeo, foliageMat, treeCount * 3);

  let cIdx = 0;
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = 12.6 + (i % 4) * 3.1;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius - 4.0;
    const s = 0.9 + (i % 3) * 0.24;

    dummy.position.set(tx, 2.35 * s, tz);
    dummy.scale.set(s, s * 1.15, s);
    dummy.rotation.set((i % 2 === 0 ? 1 : -1) * 0.04, i * 0.9, (i % 3 - 1) * 0.05);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    // 3 overlapping organic leafy canopy domes per ancient tree
    const canopyOffsets: Array<[number, number, number, number]> = [
      [0, 5.2 * s, 0, 1.15 * s],
      [-1.35 * s, 4.45 * s, 0.7 * s, 0.88 * s],
      [1.35 * s, 4.55 * s, -0.6 * s, 0.92 * s],
    ];
    for (let c = 0; c < 3; c++) {
      const [ox, oy, oz, cs] = canopyOffsets[c];
      dummy.position.set(tx + ox, oy, tz + oz);
      dummy.scale.set(cs * 1.18, cs * 0.82, cs * 1.08);
      dummy.rotation.set(0, i * 1.1 + c * 1.7, 0);
      dummy.updateMatrix();
      canopyMain.setMatrixAt(cIdx, dummy.matrix);

      tintColor.setHSL(
        0.33 + ((i + c) % 4) * 0.018,
        0.58,
        0.78 + ((i + c) % 3) * 0.08
      );
      if (environment === 'citadel') tintColor.setHex(0x818cf8);
      canopyMain.setColorAt(cIdx, tintColor);
      cIdx++;
    }
  }
  trunks.instanceMatrix.needsUpdate = true;
  canopyMain.instanceMatrix.needsUpdate = true;
  if (canopyMain.instanceColor) canopyMain.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopyMain.computeBoundingSphere();
  group.add(trunks, canopyMain);

  // Foreground-Framing Gnarled Hero Oak Trees on left & right vista edges
  for (const [hx, hz, hs] of [
    [-7.8, -1.6, 1.32],
    [8.1, -2.2, 1.28],
  ]) {
    const hTrunk = new THREE.Mesh(trunkGeo, trunkMat);
    hTrunk.position.set(hx, 2.4 * hs, hz);
    hTrunk.scale.set(hs * 1.1, hs * 1.2, hs * 1.1);
    group.add(hTrunk);
    for (const [cx, cy, cz, cs] of [
      [0, 5.4, 0, 1.35],
      [hx < 0 ? 1.8 : -1.8, 5.1, 0.4, 1.15],
    ]) {
      const bough = new THREE.Mesh(canopyGeo, foliageMat);
      bough.position.set(hx + cx * hs, cy * hs, hz + cz * hs);
      bough.scale.set(cs * hs * 1.22, cs * hs * 0.85, cs * hs * 1.1);
      group.add(bough);
    }
  }

  // 10. Volumetric Sunbeams / God Rays slanting through the forest canopy!
  const sunBeams: THREE.Mesh[] = [];
  const beamConfigs: Array<[number, number, number, number, number]> = [
    [-3.8, 5.4, -3.5, 3.4, 13.5],
    [2.4, 5.8, -6.2, 3.8, 14.0],
    [-1.2, 6.1, -9.8, 4.2, 14.5],
    [4.6, 5.5, -12.4, 3.5, 13.5],
    [-4.8, 5.6, -14.2, 3.6, 13.5],
  ];
  for (const [bx, by, bz, bw, bh] of beamConfigs) {
    const beamMat = new THREE.MeshBasicMaterial({
      map: textures.sunBeam,
      color: environment === 'citadel' ? 0xc7d2fe : 0xfef08a,
      transparent: true,
      opacity: environment === 'citadel' ? 0.2 : 0.32,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), beamMat);
    beam.position.set(bx, by, bz);
    beam.rotation.set(0.18, 0.28, -0.32);
    group.add(beam);
    sunBeams.push(beam);
  }

  // 11. Distant Multi-Tiered Pearl-White & Royal-Azure Sky Citadel (z = -28)
  const citadelWallMat = new THREE.MeshStandardMaterial({
    map: textures.ruinStone,
    color: environment === 'citadel' ? 0xc7d2fe : 0xe2e8f0,
    roughness: 0.62,
  });
  const citadelRoofMat = new THREE.MeshPhysicalMaterial({
    color: environment === 'citadel' ? 0x6366f1 : 0x2563eb,
    roughness: 0.32,
    metalness: 0.35,
    clearcoat: 0.3,
  });
  const citadelGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.85,
  });
  for (const [sx, sy, sz, h, r] of [
    [-10.5, 4.2, -26.5, 9.2, 1.2],
    [-4.8, 4.9, -28.0, 10.5, 1.15],
    [0, 6.2, -29.5, 13.5, 1.55],
    [5.2, 4.7, -28.0, 10.0, 1.15],
    [10.8, 4.3, -25.8, 8.8, 1.2],
  ]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r, h, 10), citadelWallMat);
    tower.position.set(sx, sy, sz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, h * 0.28, 10), citadelRoofMat);
    roof.position.set(sx, sy + h / 2 + (h * 0.28) / 2, sz);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), citadelGoldMat);
    finial.position.set(sx, sy + h / 2 + h * 0.28 + 0.22, sz);
    group.add(tower, roof, finial);
  }

  // 12. Stage Portal at far end of path
  const portalGroup = createStagePortalGroup(textures);
  portalGroup.position.set(0, 0, -16.5);
  group.add(portalGroup);

  // 13. Floating Golden Sunlit Forest Spores
  const sporeCount = isSoftwareGl ? 65 : 150;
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
      size: 0.25,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(spores);

  return { group, spores, portalGroup, sunBeams };
}
