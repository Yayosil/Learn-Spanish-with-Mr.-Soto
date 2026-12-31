import * as THREE from 'three';
import type { CozyMaterialPalette } from './materials';

function makeMat(
  hex: number,
  roughness = 0.72,
  metalness = 0.06,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function configureShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export interface PlayfulToyHandle {
  group: THREE.Group;
  hop: () => void;
  celebrateSpin: () => void;
  confusedWobble: () => void;
  update: (dt: number, elapsed: number) => void;
}

function wrapToyWithComedy(
  root: THREE.Group,
  animPivot: THREE.Group,
  extraUpdate?: (dt: number, elapsed: number) => void,
  phaseOffset = Math.random() * Math.PI * 2
): PlayfulToyHandle {
  let spinProgress = 1;
  let hopProgress = 1;
  let wobbleProgress = 1;

  // Floating low-poly yellow '?' indicator for confused wobble
  const qGroup = new THREE.Group();
  const qMat = makeMat(0xffcc33, 0.45, 0.1, 0xffaa00, 0.25);
  const qArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.02, 6, 12, Math.PI * 1.45),
    qMat
  );
  qArc.position.y = 0.08;
  qArc.rotation.z = -0.35;
  qGroup.add(qArc);
  const qStem = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.06, 0.032), qMat);
  qStem.position.y = 0.02;
  qGroup.add(qStem);
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), qMat);
  qDot.position.y = -0.04;
  qGroup.add(qDot);
  qGroup.position.set(0, 0.92, 0.06);
  qGroup.visible = false;
  root.add(qGroup);

  return {
    group: root,
    hop() {
      hopProgress = 0;
    },
    celebrateSpin() {
      spinProgress = 0;
    },
    confusedWobble() {
      wobbleProgress = 0;
    },
    update(dt: number, elapsed: number) {
      const idleHopCycle = (elapsed + phaseOffset) % 6.2;
      const curiousHop =
        idleHopCycle < 0.36 ? Math.sin((idleHopCycle / 0.36) * Math.PI) * 0.055 : 0;

      let yOffset = Math.max(0, Math.sin(elapsed * 2.4 + phaseOffset) * 0.015) + curiousHop;
      let rotY = Math.sin(elapsed * 1.2 + phaseOffset) * 0.14;
      let rotZ = Math.sin(elapsed * 1.7 + phaseOffset) * 0.04;

      if (hopProgress < 1) {
        hopProgress = Math.min(1, hopProgress + dt * 2.6);
        yOffset += Math.sin(hopProgress * Math.PI) * 0.18;
      }

      if (spinProgress < 1) {
        spinProgress = Math.min(1, spinProgress + dt * 1.65);
        yOffset += Math.sin(spinProgress * Math.PI) * 0.28;
        rotY = spinProgress * Math.PI * 2;
        rotZ = Math.sin(spinProgress * Math.PI * 4) * 0.14;
      }

      if (wobbleProgress < 1) {
        wobbleProgress = Math.min(1, wobbleProgress + dt * 1.0);
        const decay = 1 - wobbleProgress;
        rotZ = Math.sin(wobbleProgress * Math.PI * 5) * 0.26 * decay;
        qGroup.visible = true;
        qGroup.position.y = 0.88 + Math.sin(wobbleProgress * Math.PI) * 0.14;
        qGroup.rotation.y = elapsed * 3.5;
      } else {
        qGroup.visible = false;
      }

      animPivot.position.y = yOffset;
      animPivot.rotation.y = rotY;
      animPivot.rotation.z = rotZ;
      extraUpdate?.(dt, elapsed);
    },
  };
}

/**
 * 1. Cute Low-Poly Green Alien with bobbing spring antennae!
 */
export function createAlienFigure(palette: CozyMaterialPalette): PlayfulToyHandle {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const greenSkin = makeMat(0x5ec962, 0.62);
  const darkGreen = makeMat(0x3a8f45, 0.7);
  const suitMat = makeMat(0x4b5fa8, 0.65);
  const beltMat = makeMat(0xf0b949, 0.45, 0.3);
  const eyeMat = makeMat(0x16191e, 0.15);
  const whiteMat = makeMat(0xffffff, 0.3);

  // Little boots + body
  for (const sx of [-0.065, 0.065]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.15, 8), suitMat);
    leg.position.set(sx, 0.08, 0);
    pivot.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 12), suitMat);
  torso.position.y = 0.25;
  pivot.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.045, 12), beltMat);
  belt.position.y = 0.2;
  pivot.add(belt);

  // Arms waving slightly
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.12, 5, 8), greenSkin);
    arm.position.set(sx * 0.15, 0.27, 0.02);
    arm.rotation.z = sx * -0.45;
    pivot.add(arm);
  }

  // Big oval alien head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), greenSkin);
  head.scale.set(1.12, 0.94, 0.92);
  head.position.y = 0.51;
  pivot.add(head);

  // 3 cute big alien eyes (two large + tiny friendly third eye!)
  for (const sx of [-0.068, 0.068]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), eyeMat);
    eye.scale.set(0.9, 1.15, 0.55);
    eye.position.set(sx, 0.52, 0.145);
    pivot.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), whiteMat);
    glint.position.set(sx + 0.012, 0.535, 0.168);
    pivot.add(glint);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.009, 6, 12, Math.PI),
    darkGreen
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.445, 0.155);
  pivot.add(smile);

  // Bobbing antennae
  const antennaGroup = new THREE.Group();
  antennaGroup.position.set(0, 0.65, 0);
  pivot.add(antennaGroup);
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.16, 6), darkGreen);
    stalk.position.set(sx * 0.08, 0.07, 0);
    stalk.rotation.z = sx * -0.28;
    antennaGroup.add(stalk);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      makeMat(0xa4f45b, 0.4, 0.05, 0x62d930, 0.35)
    );
    tip.position.set(sx * 0.11, 0.15, 0);
    antennaGroup.add(tip);
  }

  // Tiny wooden pedestal base so it feels like a collectible cozy figurine
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.035, 14), palette.woodOak);
  ped.position.y = 0.018;
  root.add(ped);

  configureShadows(root);
  return wrapToyWithComedy(root, pivot, (_dt, elapsed) => {
    antennaGroup.rotation.z = Math.sin(elapsed * 6.5) * 0.16;
    antennaGroup.rotation.x = Math.cos(elapsed * 5.1) * 0.12;
  });
}

/**
 * 2. Friendly Mini Low-Poly T-Rex Dinosaur with tiny arms & wagging tail!
 */
export function createMiniTRexFigure(palette: CozyMaterialPalette): PlayfulToyHandle {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const dinoGreen = makeMat(0x5da858, 0.72);
  const bellyCream = makeMat(0xeae2b4, 0.8);
  const spineOrange = makeMat(0xd9803c, 0.7);
  const eyeMat = makeMat(0x1f1916, 0.2);
  const whiteMat = makeMat(0xffffff, 0.35);

  // Sturdy legs
  for (const sx of [-0.075, 0.075]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.1), dinoGreen);
    leg.position.set(sx, 0.09, 0.01);
    pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.14), dinoGreen);
    foot.position.set(sx, 0.03, 0.04);
    pivot.add(foot);
  }

  // Chubby upright body + cream belly
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.24), dinoGreen);
  body.position.set(0, 0.27, 0);
  body.rotation.x = 0.12;
  pivot.add(body);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.21, 0.05), bellyCream);
  belly.position.set(0, 0.25, 0.11);
  pivot.add(belly);

  // Comically tiny T-Rex arms
  for (const sx of [-1, 1]) {
    const tinyArm = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.042, 0.1), dinoGreen);
    tinyArm.position.set(sx * 0.12, 0.3, 0.12);
    tinyArm.rotation.x = 0.3;
    pivot.add(tinyArm);
  }

  // Big cheerful square-ish dino head
  const head = new THREE.Group();
  head.position.set(0, 0.48, 0.07);
  pivot.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.29), dinoGreen);
  snout.position.set(0, 0.02, 0.05);
  head.add(snout);

  // Cute white teeth peeking out
  for (const tx of [-0.06, 0, 0.06]) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.036, 4), whiteMat);
    tooth.rotation.x = Math.PI;
    tooth.position.set(tx, -0.075, 0.16);
    head.add(tooth);
  }

  // Big friendly eyes
  for (const sx of [-0.085, 0.085]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), whiteMat);
    sclera.position.set(sx, 0.06, 0.14);
    head.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    pupil.position.set(sx, 0.06, 0.164);
    head.add(pupil);
  }

  // Cute dorsal orange spikes
  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 4), spineOrange);
    spike.position.set(0, 0.56 - i * 0.1, -0.05 - i * 0.045);
    spike.rotation.x = -0.6;
    pivot.add(spike);
  }

  // Wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.2, -0.11);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 6), dinoGreen);
  tail.rotation.x = -Math.PI / 2 - 0.2;
  tail.position.set(0, -0.02, -0.15);
  tailPivot.add(tail);
  pivot.add(tailPivot);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 14), palette.woodOak);
  ped.position.y = 0.015;
  root.add(ped);

  configureShadows(root);
  return wrapToyWithComedy(root, pivot, (_dt, elapsed) => {
    tailPivot.rotation.y = Math.sin(elapsed * 5.2) * 0.32;
    head.rotation.x = Math.sin(elapsed * 2.5) * 0.06;
  });
}

/**
 * 3. Clumsy Retro Robot with bouncy spring antenna & glowing visor!
 */
export function createClumsyRobotFigure(palette: CozyMaterialPalette): PlayfulToyHandle {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const metalBody = makeMat(0x88a4b3, 0.38, 0.48);
  const darkJoint = makeMat(0x37434d, 0.5, 0.4);
  const tealAccent = makeMat(0x3ea89c, 0.45, 0.25);
  const glowEye = makeMat(0xfff08a, 0.25, 0.1, 0xffd24d, 0.7);
  const redBtn = makeMat(0xd94c3d, 0.45, 0.1, 0xb82e20, 0.25);

  // Boxy robot legs
  for (const sx of [-0.075, 0.075]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.09), darkJoint);
    leg.position.set(sx, 0.09, 0);
    pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.045, 0.13), metalBody);
    foot.position.set(sx, 0.03, 0.02);
    pivot.add(foot);
  }

  // Boxy chest + colorful control panel buttons
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.24, 0.2), metalBody);
  chest.position.y = 0.29;
  pivot.add(chest);

  const chestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.025), darkJoint);
  chestPanel.position.set(0, 0.29, 0.105);
  pivot.add(chestPanel);

  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), redBtn);
  btn1.position.set(-0.045, 0.29, 0.12);
  pivot.add(btn1);
  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), tealAccent);
  btn2.position.set(0.015, 0.29, 0.12);
  pivot.add(btn2);
  const btn3 = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), glowEye);
  btn3.position.set(0.06, 0.29, 0.12);
  pivot.add(btn3);

  // Clumsy mismatched arms
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), tealAccent);
  leftArm.position.set(-0.18, 0.28, 0.02);
  leftArm.rotation.z = 0.25;
  pivot.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), tealAccent);
  rightArm.position.set(0.18, 0.31, 0.04);
  rightArm.rotation.set(-0.35, 0, -0.35);
  pivot.add(rightArm);

  // Square TV-style head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.21, 0.21), metalBody);
  head.position.y = 0.54;
  pivot.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.085, 0.03), darkJoint);
  visor.position.set(0, 0.55, 0.1);
  pivot.add(visor);

  for (const sx of [-0.05, 0.05]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), glowEye);
    eye.position.set(sx, 0.55, 0.115);
    pivot.add(eye);
  }

  // Bouncy spring antenna on top
  const springPivot = new THREE.Group();
  springPivot.position.set(0, 0.645, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), darkJoint);
  rod.position.y = 0.08;
  springPivot.add(rod);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 12), tealAccent);
  coil.rotation.x = Math.PI / 2;
  coil.position.y = 0.07;
  springPivot.add(coil);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), redBtn);
  bulb.position.y = 0.17;
  springPivot.add(bulb);
  pivot.add(springPivot);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 14), palette.woodOak);
  ped.position.y = 0.015;
  root.add(ped);

  configureShadows(root);
  return wrapToyWithComedy(root, pivot, (_dt, elapsed) => {
    springPivot.rotation.z = Math.sin(elapsed * 8.2) * 0.22;
    rightArm.rotation.x = -0.35 + Math.sin(elapsed * 3.1) * 0.18;
  });
}

/**
 * 4. Cute Tuxedo Penguin wearing a tiny golden crown!
 */
export function createCrownPenguinFigure(palette: CozyMaterialPalette): PlayfulToyHandle {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const tuxedoBlack = makeMat(0x232730, 0.65);
  const bellyWhite = makeMat(0xf7f5ee, 0.78);
  const beakOrange = makeMat(0xe88d32, 0.58);
  const eyeMat = makeMat(0x111318, 0.15);

  // Orange webbed feet
  for (const sx of [-0.07, 0.07]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.035, 0.12), beakOrange);
    foot.position.set(sx, 0.03, 0.04);
    pivot.add(foot);
  }

  // Round penguin body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), tuxedoBlack);
  body.scale.set(0.96, 1.3, 0.9);
  body.position.y = 0.26;
  pivot.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), bellyWhite);
  belly.scale.set(0.9, 1.15, 0.65);
  belly.position.set(0, 0.25, 0.08);
  pivot.add(belly);

  // Flappy flippers
  const leftWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 5, 8), tuxedoBlack);
  leftWing.position.set(-0.18, 0.26, 0.01);
  leftWing.rotation.z = 0.35;
  pivot.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 5, 8), tuxedoBlack);
  rightWing.position.set(0.18, 0.26, 0.01);
  rightWing.rotation.z = -0.35;
  pivot.add(rightWing);

  // Cute round head + beak + eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), tuxedoBlack);
  head.position.y = 0.5;
  pivot.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 6), beakOrange);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.48, 0.16);
  pivot.add(beak);

  for (const sx of [-0.052, 0.052]) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), bellyWhite);
    patch.position.set(sx, 0.52, 0.105);
    pivot.add(patch);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    eye.position.set(sx, 0.52, 0.13);
    pivot.add(eye);
  }

  // Tiny gold crown tilted jauntily on head
  const crown = new THREE.Group();
  const cBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.058, 0.055, 8),
    palette.goldCoin
  );
  crown.add(cBase);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.042, 4), palette.goldCoin);
    tip.position.set(Math.cos(a) * 0.054, 0.045, Math.sin(a) * 0.054);
    crown.add(tip);
  }
  crown.position.set(0.02, 0.65, 0);
  crown.rotation.z = -0.14;
  pivot.add(crown);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 14), palette.woodOak);
  ped.position.y = 0.015;
  root.add(ped);

  configureShadows(root);
  return wrapToyWithComedy(root, pivot, (_dt, elapsed) => {
    const flap = Math.sin(elapsed * 4.4) * 0.16;
    leftWing.rotation.z = 0.35 + flap;
    rightWing.rotation.z = -0.35 - flap;
  });
}

/**
 * 5. Toy Flying Saucer / UFO hovering gently with colorful lights!
 */
export function createToyUfoFigure(palette: CozyMaterialPalette): PlayfulToyHandle {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const hullMat = makeMat(0xa5b4c4, 0.32, 0.55);
  const rimMat = makeMat(0x52657a, 0.42, 0.45);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x99f0e8,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.68,
  });

  const saucer = new THREE.Group();
  saucer.position.y = 0.36;
  pivot.add(saucer);

  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.085, 18), hullMat);
  saucer.add(disk);

  const under = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.07, 14), rimMat);
  under.position.y = -0.065;
  saucer.add(under);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    domeMat
  );
  dome.position.y = 0.035;
  saucer.add(dome);

  // Tiny alien pilot silhouette inside glass dome
  const miniPilot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), makeMat(0x63d668, 0.5));
  miniPilot.position.y = 0.095;
  saucer.add(miniPilot);

  // Colorful glowing perimeter lights
  const lightColors = [0xff5c8a, 0x5ce1ff, 0xffe45c, 0x7cff6b];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const c = lightColors[i % lightColors.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 6, 6),
      makeMat(c, 0.3, 0.1, c, 0.7)
    );
    bulb.position.set(Math.cos(a) * 0.25, 0.005, Math.sin(a) * 0.25);
    saucer.add(bulb);
  }

  // Cute wooden display rod + base
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), palette.brass);
  rod.position.y = 0.15;
  root.add(rod);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.03, 14), palette.woodOak);
  ped.position.y = 0.015;
  root.add(ped);

  configureShadows(root);
  return wrapToyWithComedy(root, pivot, (_dt, elapsed) => {
    saucer.position.y = 0.36 + Math.sin(elapsed * 3.4) * 0.045;
    saucer.rotation.y = elapsed * 1.4;
    saucer.rotation.z = Math.sin(elapsed * 2.2) * 0.08;
  });
}

// =========================================================================
// POOLED 3D LOW-POLY CONFETTI / STARS CELEBRATION BURST (ZERO GC CHURN)
// =========================================================================
interface ConfettiPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface ConfettiBurstHandle {
  group: THREE.Group;
  trigger: (origin: THREE.Vector3) => void;
  update: (dt: number) => void;
}

export function createConfettiBurstSystem(): ConfettiBurstHandle {
  const group = new THREE.Group();
  const colors = [0xffcf48, 0xff6b6b, 0x52d68a, 0x58b8ff, 0xf285c8, 0xff9f45];
  const starGeo = new THREE.OctahedronGeometry(0.062, 0);
  const tileGeo = new THREE.BoxGeometry(0.09, 0.025, 0.07);
  const pieces: ConfettiPiece[] = [];

  for (let i = 0; i < 24; i++) {
    const col = colors[i % colors.length];
    const mat = makeMat(col, 0.45, 0.15, col, 0.25);
    const mesh = new THREE.Mesh(i % 2 === 0 ? starGeo : tileGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    pieces.push({
      mesh,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      life: 0,
      maxLife: 1.4,
    });
  }

  return {
    group,
    trigger(origin: THREE.Vector3) {
      pieces.forEach((p, idx) => {
        const angle = (idx / pieces.length) * Math.PI * 2 + (idx % 3) * 0.19;
        const speed = 1.15 + (idx % 5) * 0.32;
        p.mesh.position.copy(origin);
        p.mesh.position.y += 0.35;
        p.mesh.visible = true;
        p.mesh.scale.setScalar(1);
        p.vel.set(
          Math.cos(angle) * speed,
          2.1 + (idx % 4) * 0.42,
          Math.sin(angle) * speed * 0.65
        );
        p.rotVel.set(3.5 + (idx % 4), 4.2 + (idx % 3), 2.8);
        p.life = 0.001;
        p.maxLife = 1.25 + (idx % 4) * 0.14;
      });
    },
    update(dt: number) {
      for (const p of pieces) {
        if (p.life <= 0) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.life = 0;
          p.mesh.visible = false;
          continue;
        }
        p.vel.y -= 5.2 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;
        const remaining = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(Math.max(0.05, remaining));
      }
    },
  };
}

// =========================================================================
// GLIDING PAPER AIRPLANE IN UPPER CLASSROOM BACKGROUND
// =========================================================================
export interface PaperAirplaneHandle {
  group: THREE.Group;
  update: (dt: number, elapsed: number) => void;
}

export function createPaperAirplane(palette: CozyMaterialPalette): PaperAirplaneHandle {
  const group = new THREE.Group();
  const wingMat = palette.paperWarm;

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.18), wingMat);
  leftWing.position.set(0, 0.02, -0.09);
  leftWing.rotation.set(0.24, -0.18, 0);
  group.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.18), wingMat);
  rightWing.position.set(0, 0.02, 0.09);
  rightWing.rotation.set(-0.24, 0.18, 0);
  group.add(rightWing);

  const keel = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.46, 4), wingMat);
  keel.rotation.z = -Math.PI / 2;
  group.add(keel);

  group.scale.setScalar(0.9);
  group.visible = false;

  const cycleSec = 14;
  const glideSec = 5.4;

  return {
    group,
    update(_dt: number, elapsed: number) {
      const t = (elapsed + 5.5) % cycleSec;
      if (t > glideSec) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const u = t / glideSec;
      const x = -5.2 + u * 10.4;
      const y = 3.55 + Math.sin(u * Math.PI * 2.2) * 0.24;
      const z = -2.65 + Math.cos(u * Math.PI) * 0.35;
      group.position.set(x, y, z);
      group.rotation.set(
        Math.sin(u * Math.PI * 2.2) * 0.12,
        -0.08,
        Math.cos(u * Math.PI * 2.2) * 0.18
      );
    },
  };
}

// =========================================================================
// SUNLIT WINDOW EASTER EGG VISITOR (MINI T-REX & GREEN UFO PEEKING IN!)
// =========================================================================
export interface WindowVisitorHandle {
  group: THREE.Group;
  triggerPeek: () => 'dino' | 'ufo';
  update: (dt: number, elapsed: number) => void;
}

export function createWindowVisitor(palette: CozyMaterialPalette): WindowVisitorHandle {
  const group = new THREE.Group();

  const dino = createMiniTRexFigure(palette);
  dino.group.scale.setScalar(1.55);
  dino.group.rotation.y = -Math.PI / 2;
  dino.group.visible = false;
  group.add(dino.group);

  const ufo = createToyUfoFigure(palette);
  ufo.group.scale.setScalar(1.45);
  ufo.group.visible = false;
  group.add(ufo.group);

  let peekTimer = 0;
  const peekDuration = 2.5;
  let activeKind: 'dino' | 'ufo' = 'dino';
  let nextToggle = false;

  return {
    group,
    triggerPeek() {
      activeKind = nextToggle ? 'ufo' : 'dino';
      nextToggle = !nextToggle;
      peekTimer = peekDuration;
      dino.group.visible = activeKind === 'dino';
      ufo.group.visible = activeKind === 'ufo';
      if (activeKind === 'dino') {
        dino.hop();
      } else {
        ufo.celebrateSpin();
      }
      return activeKind;
    },
    update(dt: number, elapsed: number) {
      if (peekTimer <= 0) {
        dino.group.visible = false;
        ufo.group.visible = false;
        return;
      }
      peekTimer = Math.max(0, peekTimer - dt);
      const norm = 1 - peekTimer / peekDuration;
      // Smooth slide in -> wave -> slide out
      let emerge = 1;
      if (norm < 0.2) emerge = norm / 0.2;
      else if (norm > 0.8) emerge = (1 - norm) / 0.2;

      const target = activeKind === 'dino' ? dino : ufo;
      target.group.position.set(
        0.55 - emerge * 0.92,
        -0.38 + emerge * 0.34 + Math.sin(elapsed * 7) * 0.04,
        0.12
      );
      target.update(dt, elapsed);
    },
  };
}

// =========================================================================
// DANCING BOOK & PENCIL STACK EASTER EGG
// =========================================================================
export interface DancingBooksHandle {
  group: THREE.Group;
  triggerDance: () => void;
  update: (dt: number) => void;
}

export function createDancingBookStack(palette: CozyMaterialPalette): DancingBooksHandle {
  const group = new THREE.Group();
  const layers: THREE.Group[] = [];
  const mats = [palette.fabricCrimson, palette.fabricSage, palette.fabricNavy];

  mats.forEach((mat, i) => {
    const book = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.38 - i * 0.025, 0.075, 0.28 - i * 0.015),
      mat
    );
    cover.position.y = 0.038;
    book.add(cover);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.35 - i * 0.025, 0.055, 0.25 - i * 0.015),
      palette.paperWarm
    );
    pages.position.set(0.012, 0.038, 0);
    book.add(pages);
    book.position.y = i * 0.078;
    book.rotation.y = (i - 1) * 0.14;
    group.add(book);
    layers.push(book);
  });

  // Pencil cup next to stack
  const cup = new THREE.Group();
  const cupMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.058, 0.16, 10),
    palette.ceramicTerracotta
  );
  cupMesh.position.y = 0.08;
  cup.add(cupMesh);
  for (let i = 0; i < 3; i++) {
    const pencil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6),
      i === 0 ? palette.pencilYellow : i === 1 ? palette.fabricSage : palette.fabricCrimson
    );
    pencil.position.set((i - 1) * 0.025, 0.15, (i % 2 === 0 ? 0.01 : -0.01));
    pencil.rotation.z = (i - 1) * 0.18;
    cup.add(pencil);
  }
  cup.position.set(0.28, 0, 0.02);
  group.add(cup);
  layers.push(cup);

  configureShadows(group);

  let danceTimer = 0;
  const danceDuration = 1.65;

  return {
    group,
    triggerDance() {
      danceTimer = danceDuration;
    },
    update(dt: number) {
      if (danceTimer <= 0) {
        layers.forEach((layer, i) => {
          layer.position.y = i < 3 ? i * 0.078 : 0;
          layer.rotation.z = 0;
        });
        return;
      }
      danceTimer = Math.max(0, danceTimer - dt);
      const t = danceDuration - danceTimer;
      layers.forEach((layer, i) => {
        const phase = t * 11 - i * 0.65;
        const hop = Math.max(0, Math.sin(phase)) * 0.13;
        const baseY = i < 3 ? i * 0.078 : 0;
        layer.position.y = baseY + hop;
        layer.rotation.z = Math.sin(phase) * 0.16;
      });
    },
  };
}
