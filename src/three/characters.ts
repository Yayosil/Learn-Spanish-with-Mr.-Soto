import * as THREE from 'three';
import {
  CozyMaterialPalette,
  createWoodenPlaqueTexture,
} from './materials';

export type ProfesorMood = 'idle' | 'speaking' | 'correct' | 'incorrect';

export type MonigoteRole =
  | 'cocinero'
  | 'actriz'
  | 'actor'
  | 'rey'
  | 'reina'
  | 'piloto'
  | 'estudiante'
  | 'profesor'
  | 'profesora'
  | 'doctor'
  | 'doctora'
  | 'cantante'
  | 'pianista'
  | 'bailarin'
  | 'bailarina'
  | 'escritor'
  | 'dependiente'
  | 'principe'
  | 'princesa'
  | 'taxista'
  | 'periodista'
  | 'artista'
  | 'vendedor'
  | 'amigo'
  | 'abuelo'
  | 'abuela'
  | 'madre'
  | 'padre'
  | 'tio'
  | 'tia'
  | 'hijo'
  | 'hija';

export interface AnimatedMonigoteHandle {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  role: MonigoteRole;
  objectId?: string;
  phaseOffset: number;
  baseY: number;
  popIn: () => void;
  hop: () => void;
  celebrateSpin: () => void;
  confusedWobble: () => void;
  update: (dt: number, elapsed: number) => void;
}

export interface ProfesorEduardoHandle {
  group: THREE.Group;
  speechAnchorLocal: THREE.Vector3;
  headHitMesh: THREE.Mesh;
  mugHitMesh: THREE.Mesh;
  setMood: (mood: ProfesorMood) => void;
  getMood: () => ProfesorMood;
  triggerBoop: () => void;
  triggerMugFall: () => void;
  update: (dt: number, elapsed: number) => void;
}

export interface WoodenFamilyTreeHandle {
  group: THREE.Group;
  monigotes: AnimatedMonigoteHandle[];
  triggerPopIn: () => void;
  triggerCelebrate: () => void;
  triggerConfused: () => void;
  update: (dt: number, elapsed: number) => void;
}

function configureShadows(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

function makeMat(hex: number, roughness = 0.78, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

interface RoleVisualPreset {
  shirtHex: number;
  pantsHex: number;
  hairHex: number;
  skinHex?: number;
  hairStyle: 'short' | 'bob' | 'bun' | 'pigtails' | 'wavy' | 'bald_sides';
  glasses?: boolean;
  mustache?: boolean;
  beard?: boolean;
  skirt?: boolean;
  accessory?:
    | 'chef_hat'
    | 'crown'
    | 'pilot'
    | 'stethoscope'
    | 'mic'
    | 'beret'
    | 'book'
    | 'mask'
    | 'cane'
    | 'apron'
    | 'tie'
    | 'scarf';
  scaleY?: number;
}

const ROLE_PRESETS: Record<MonigoteRole, RoleVisualPreset> = {
  cocinero: {
    shirtHex: 0xfaf7f0,
    pantsHex: 0x3b444f,
    hairHex: 0x3d2a1f,
    hairStyle: 'short',
    mustache: true,
    accessory: 'chef_hat',
  },
  actriz: {
    shirtHex: 0xb84c57,
    pantsHex: 0x5c2b33,
    hairHex: 0x4b2e21,
    hairStyle: 'bob',
    skirt: true,
    accessory: 'mask',
  },
  actor: {
    shirtHex: 0x5e4a73,
    pantsHex: 0x2f283d,
    hairHex: 0x2a211d,
    hairStyle: 'wavy',
    accessory: 'scarf',
  },
  rey: {
    shirtHex: 0x8e333a,
    pantsHex: 0x332b2d,
    hairHex: 0x594233,
    hairStyle: 'short',
    beard: true,
    accessory: 'crown',
  },
  reina: {
    shirtHex: 0x7e3b64,
    pantsHex: 0x4e223d,
    hairHex: 0x5a3926,
    hairStyle: 'bun',
    skirt: true,
    accessory: 'crown',
  },
  piloto: {
    shirtHex: 0x2d4663,
    pantsHex: 0x223247,
    hairHex: 0x35251c,
    hairStyle: 'short',
    accessory: 'pilot',
  },
  estudiante: {
    shirtHex: 0x588663,
    pantsHex: 0x3d4d5e,
    hairHex: 0x2d211b,
    hairStyle: 'wavy',
    accessory: 'book',
  },
  profesor: {
    shirtHex: 0x5c7d66,
    pantsHex: 0x443931,
    hairHex: 0x2c201a,
    hairStyle: 'short',
    glasses: true,
    accessory: 'book',
  },
  profesora: {
    shirtHex: 0x62806d,
    pantsHex: 0x473930,
    hairHex: 0x4b3022,
    hairStyle: 'bun',
    glasses: true,
    skirt: true,
    accessory: 'book',
  },
  doctor: {
    shirtHex: 0xf7f5ef,
    pantsHex: 0x3f6b82,
    hairHex: 0x3a2a20,
    hairStyle: 'short',
    glasses: true,
    accessory: 'stethoscope',
  },
  doctora: {
    shirtHex: 0xf7f5ef,
    pantsHex: 0x3f6b82,
    hairHex: 0x4a2f22,
    hairStyle: 'bob',
    accessory: 'stethoscope',
  },
  cantante: {
    shirtHex: 0xc96846,
    pantsHex: 0x322b36,
    hairHex: 0x231b19,
    hairStyle: 'wavy',
    accessory: 'mic',
  },
  pianista: {
    shirtHex: 0x2f2d32,
    pantsHex: 0x222024,
    hairHex: 0x3c2c22,
    hairStyle: 'wavy',
    accessory: 'tie',
  },
  bailarin: {
    shirtHex: 0x3d6e82,
    pantsHex: 0x283a47,
    hairHex: 0x2e221b,
    hairStyle: 'short',
    accessory: 'scarf',
  },
  bailarina: {
    shirtHex: 0xd67c72,
    pantsHex: 0xa6544d,
    hairHex: 0x492d1e,
    hairStyle: 'bun',
    skirt: true,
  },
  escritor: {
    shirtHex: 0x9c6e46,
    pantsHex: 0x4c3c31,
    hairHex: 0x4f3a2c,
    hairStyle: 'wavy',
    glasses: true,
    accessory: 'book',
  },
  dependiente: {
    shirtHex: 0x4b7769,
    pantsHex: 0x383635,
    hairHex: 0x38281f,
    hairStyle: 'short',
    accessory: 'apron',
  },
  principe: {
    shirtHex: 0x3a5d8c,
    pantsHex: 0x293b59,
    hairHex: 0x4d3422,
    hairStyle: 'wavy',
    accessory: 'crown',
  },
  princesa: {
    shirtHex: 0xd47d8c,
    pantsHex: 0xa85566,
    hairHex: 0x613e25,
    hairStyle: 'bob',
    skirt: true,
    accessory: 'crown',
  },
  taxista: {
    shirtHex: 0xd4a13c,
    pantsHex: 0x363636,
    hairHex: 0x30231c,
    hairStyle: 'short',
    mustache: true,
    accessory: 'pilot',
  },
  periodista: {
    shirtHex: 0x7e644d,
    pantsHex: 0x3e352f,
    hairHex: 0x452d20,
    hairStyle: 'bob',
    glasses: true,
    accessory: 'book',
  },
  artista: {
    shirtHex: 0x4b6e80,
    pantsHex: 0x36312e,
    hairHex: 0x33221a,
    hairStyle: 'wavy',
    accessory: 'beret',
  },
  vendedor: {
    shirtHex: 0x354f6b,
    pantsHex: 0x2a3542,
    hairHex: 0x473326,
    hairStyle: 'short',
    accessory: 'apron',
  },
  amigo: {
    shirtHex: 0xc98a42,
    pantsHex: 0x3d4854,
    hairHex: 0x38251a,
    hairStyle: 'wavy',
    accessory: 'scarf',
  },
  // Family tree roles matching concept image palette
  abuelo: {
    shirtHex: 0x9b704c,
    pantsHex: 0x5c4636,
    hairHex: 0xd2cec8,
    hairStyle: 'bald_sides',
    glasses: true,
    mustache: true,
    accessory: 'cane',
  },
  abuela: {
    shirtHex: 0xb78b7e,
    pantsHex: 0x7a5c53,
    hairHex: 0xd4d0ca,
    hairStyle: 'bun',
    glasses: true,
    skirt: true,
  },
  madre: {
    shirtHex: 0x6f9460,
    pantsHex: 0x4d6b41,
    hairHex: 0x68452e,
    hairStyle: 'bob',
    skirt: true,
  },
  padre: {
    shirtHex: 0x6385a8,
    pantsHex: 0x34485e,
    hairHex: 0x4d3423,
    hairStyle: 'short',
  },
  tio: {
    shirtHex: 0x937c5b,
    pantsHex: 0x544736,
    hairHex: 0x593d29,
    hairStyle: 'short',
    mustache: true,
  },
  tia: {
    shirtHex: 0xc28a7c,
    pantsHex: 0x6c4c44,
    hairHex: 0x5f3d28,
    hairStyle: 'bob',
    skirt: true,
  },
  hijo: {
    shirtHex: 0xe3a849,
    pantsHex: 0x486e8a,
    hairHex: 0x5a3c28,
    hairStyle: 'short',
    scaleY: 0.84,
  },
  hija: {
    shirtHex: 0xde827b,
    pantsHex: 0xb55d57,
    hairHex: 0x63412b,
    hairStyle: 'pigtails',
    skirt: true,
    scaleY: 0.84,
  },
};

/**
 * Creates a small cream/wood rectangular name plaque positioned cleanly at the foot of a monigote.
 */
export function createMiniPlaque(
  text: string,
  palette: CozyMaterialPalette,
  anisotropy: number,
  width = 0.56,
  height = 0.16,
  subtext?: string
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.045),
    palette.woodOak
  );
  base.position.y = height / 2;
  g.add(base);

  const tex = createWoodenPlaqueTexture(text, subtext, anisotropy);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.03, height - 0.025),
    new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xffffff,
      roughness: 0.58,
      metalness: 0.02,
    })
  );
  face.position.set(0, height / 2, 0.024);
  g.add(face);
  configureShadows(g, true, true);
  return g;
}

/**
 * Reusable stylized low-poly cozy wooden/clay Monigote generator.
 * Bottom pivot sits cleanly at y = 0.
 */
export function createMonigote(
  role: MonigoteRole,
  palette: CozyMaterialPalette,
  anisotropy: number,
  options: {
    plaqueText?: string;
    scale?: number;
    phaseOffset?: number;
    objectId?: string;
  } = {}
): AnimatedMonigoteHandle {
  const preset = ROLE_PRESETS[role];
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shirtMat = makeMat(preset.shirtHex, 0.84);
  const pantsMat = makeMat(preset.pantsHex, 0.88);
  const hairMat = makeMat(preset.hairHex, 0.8);
  const skinMat = preset.skinHex ? makeMat(preset.skinHex, 0.72) : palette.skinWarm;
  const eyeMat = makeMat(0x231a15, 0.22);
  const whiteMat = makeMat(0xffffff, 0.35);
  const cheekMat = makeMat(0xdf8f7d, 0.85);
  const shoeMat = makeMat(0x4c3728, 0.8);

  const heightMul = preset.scaleY ?? 1;

  // Feet / Legs
  if (preset.skirt) {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.19, 0.24 * heightMul, 12),
      shirtMat
    );
    skirt.position.y = 0.17 * heightMul;
    bodyPivot.add(skirt);

    for (const sx of [-0.06, 0.06]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.03, 0.1 * heightMul, 8),
        skinMat
      );
      leg.position.set(sx, 0.055 * heightMul, 0);
      bodyPivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), shoeMat);
      shoe.scale.set(0.95, 0.65, 1.35);
      shoe.position.set(sx, 0.024, 0.015);
      bodyPivot.add(shoe);
    }
  } else {
    for (const sx of [-0.062, 0.062]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.044, 0.19 * heightMul, 8),
        pantsMat
      );
      leg.position.set(sx, 0.11 * heightMul, 0);
      bodyPivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), shoeMat);
      shoe.scale.set(0.95, 0.65, 1.35);
      shoe.position.set(sx, 0.025, 0.018);
      bodyPivot.add(shoe);
    }
  }

  // Torso (cozy clay-figurine rounded capsule/cylinder)
  const torsoH = 0.25 * heightMul;
  const torsoY = (preset.skirt ? 0.34 : 0.31) * heightMul;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.142, torsoH, 12),
    shirtMat
  );
  torso.position.y = torsoY;
  bodyPivot.add(torso);

  // Soft collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.022, 6, 12),
    palette.paperWarm
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = torsoY + torsoH * 0.46;
  bodyPivot.add(collar);

  // Arms (pivoted at shoulders for subtle animation)
  const armY = torsoY + torsoH * 0.35;
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.145, armY, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 5, 8), shirtMat);
  leftSleeve.position.set(-0.015, -0.075, 0.015);
  leftSleeve.rotation.z = -0.18;
  leftArmPivot.add(leftSleeve);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), skinMat);
  leftHand.position.set(-0.03, -0.155, 0.025);
  leftArmPivot.add(leftHand);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.145, armY, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 5, 8), shirtMat);
  rightSleeve.position.set(0.015, -0.075, 0.015);
  rightSleeve.rotation.z = 0.18;
  rightArmPivot.add(rightSleeve);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), skinMat);
  rightHand.position.set(0.03, -0.155, 0.025);
  rightArmPivot.add(rightHand);
  bodyPivot.add(rightArmPivot);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.y = torsoY + torsoH * 0.56;
  bodyPivot.add(headPivot);

  const headRadius = 0.175;
  const head = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 16, 12), skinMat);
  head.scale.set(1.02, 0.98, 0.96);
  head.position.y = headRadius * 0.92;
  headPivot.add(head);

  // Cute ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), skinMat);
    ear.position.set(sx * 0.17, headRadius * 0.88, 0);
    headPivot.add(ear);
  }

  // Expressive eyes + tiny white catchlights
  const eyeY = headRadius * 0.96;
  const eyeZ = headRadius * 0.88;
  for (const sx of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), eyeMat);
    eye.position.set(sx, eyeY, eyeZ);
    headPivot.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), whiteMat);
    glint.position.set(sx + 0.007, eyeY + 0.007, eyeZ + 0.017);
    headPivot.add(glint);
    // Rosy cheek dot
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), cheekMat);
    cheek.scale.set(1.2, 0.65, 0.4);
    cheek.position.set(sx * 1.55, eyeY - 0.04, eyeZ - 0.012);
    headPivot.add(cheek);
  }

  // Cozy nose & gentle smile
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), skinMat);
  nose.position.set(0, eyeY - 0.025, eyeZ + 0.022);
  headPivot.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.007, 6, 10, Math.PI),
    makeMat(0x6e3a2c, 0.8)
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, eyeY - 0.056, eyeZ + 0.005);
  headPivot.add(smile);

  // Hair styles
  if (preset.hairStyle === 'bald_sides') {
    for (const sx of [-0.155, 0.155]) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), hairMat);
      tuft.scale.set(0.6, 0.9, 1.1);
      tuft.position.set(sx, headRadius * 1.12, -0.02);
      headPivot.add(tuft);
    }
    const backFringe = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.035, 6, 12, Math.PI),
      hairMat
    );
    backFringe.rotation.x = Math.PI / 2;
    backFringe.rotation.z = Math.PI;
    backFringe.position.set(0, headRadius * 1.05, -0.03);
    headPivot.add(backFringe);
  } else {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.06, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.position.set(0, headRadius * 0.97, -0.015);
    cap.rotation.x = -0.22;
    headPivot.add(cap);

    if (preset.hairStyle === 'bob') {
      for (const sx of [-0.14, 0.14]) {
        const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.12, 6, 8), hairMat);
        side.position.set(sx, headRadius * 0.72, -0.02);
        side.rotation.z = sx < 0 ? 0.18 : -0.18;
        headPivot.add(side);
      }
    } else if (preset.hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), hairMat);
      bun.position.set(0, headRadius * 1.88, -0.05);
      headPivot.add(bun);
    } else if (preset.hairStyle === 'pigtails') {
      for (const sx of [-0.18, 0.18]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), hairMat);
        puff.position.set(sx, headRadius * 0.92, -0.03);
        headPivot.add(puff);
      }
    } else if (preset.hairStyle === 'wavy') {
      const waveL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), hairMat);
      waveL.scale.set(1.25, 0.75, 0.9);
      waveL.position.set(-0.075, headRadius * 1.56, 0.08);
      headPivot.add(waveL);
      const waveR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), hairMat);
      waveR.scale.set(1.25, 0.75, 0.9);
      waveR.position.set(0.075, headRadius * 1.56, 0.08);
      headPivot.add(waveR);
    }
  }

  // Facial hair / glasses
  if (preset.mustache) {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.065, 4, 8), hairMat);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, eyeY - 0.045, eyeZ + 0.015);
    headPivot.add(stache);
  }
  if (preset.beard) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hairMat);
    beard.scale.set(1.0, 0.65, 0.7);
    beard.position.set(0, eyeY - 0.11, eyeZ - 0.05);
    headPivot.add(beard);
  }
  if (preset.glasses) {
    const rimGeo = new THREE.TorusGeometry(0.042, 0.008, 6, 14);
    for (const sx of [-0.06, 0.06]) {
      const rim = new THREE.Mesh(rimGeo, palette.darkMetal);
      rim.position.set(sx, eyeY, eyeZ + 0.018);
      headPivot.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.009, 0.009), palette.darkMetal);
    bridge.position.set(0, eyeY, eyeZ + 0.018);
    headPivot.add(bridge);
  }

  // Role-specific miniature accessories
  if (preset.accessory === 'chef_hat') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.13, 0.07, 12), whiteMat);
    band.position.y = headRadius * 1.82;
    headPivot.add(band);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), whiteMat);
    puff.scale.set(1.1, 0.85, 1.05);
    puff.position.y = headRadius * 2.25;
    headPivot.add(puff);
  } else if (preset.accessory === 'crown') {
    const crownBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.095, 0.085, 10),
      palette.goldCoin
    );
    crownBase.position.y = headRadius * 1.95;
    headPivot.add(crownBase);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 5), palette.goldCoin);
      tip.position.set(Math.cos(a) * 0.09, headRadius * 2.26, Math.sin(a) * 0.09);
      headPivot.add(tip);
    }
  } else if (preset.accessory === 'pilot') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.07, 12), makeMat(0x233852));
    cap.position.y = headRadius * 1.82;
    headPivot.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.1), makeMat(0x191b1f));
    visor.position.set(0, headRadius * 1.64, 0.12);
    headPivot.add(visor);
    for (const sx of [-0.055, 0.055]) {
      const goggle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 6, 12), palette.brass);
      goggle.position.set(sx, headRadius * 1.78, 0.145);
      headPivot.add(goggle);
    }
  } else if (preset.accessory === 'stethoscope') {
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 14, Math.PI), palette.darkMetal);
    tube.position.set(0, torsoY + torsoH * 0.25, 0.095);
    tube.rotation.z = Math.PI;
    bodyPivot.add(tube);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 10), palette.brass);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0.07, torsoY + 0.01, 0.14);
    bodyPivot.add(bell);
  } else if (preset.accessory === 'mic') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.13, 8), palette.darkMetal);
    handle.position.set(0.02, -0.12, 0.07);
    handle.rotation.x = 0.6;
    rightArmPivot.add(handle);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), palette.brass);
    micHead.position.set(0.02, -0.06, 0.12);
    rightArmPivot.add(micHead);
    rightArmPivot.rotation.x = -0.65;
  } else if (preset.accessory === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 8), palette.fabricCrimson);
    beret.scale.set(1.2, 0.42, 1.15);
    beret.position.set(0.03, headRadius * 1.85, -0.01);
    beret.rotation.z = -0.22;
    headPivot.add(beret);
  } else if (preset.accessory === 'book') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.04), palette.fabricCrimson);
    book.position.set(0.03, -0.12, 0.08);
    book.rotation.set(0.3, -0.2, 0.1);
    rightArmPivot.add(book);
    rightArmPivot.rotation.x = -0.45;
  } else if (preset.accessory === 'mask') {
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.022, 10), palette.paperWarm);
    mask.rotation.x = Math.PI / 2;
    mask.position.set(0.04, -0.11, 0.09);
    rightArmPivot.add(mask);
    rightArmPivot.rotation.x = -0.7;
  } else if (preset.accessory === 'cane') {
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.34, 6), palette.woodWalnut);
    cane.position.set(-0.04, -0.24, 0.04);
    leftArmPivot.add(cane);
  } else if (preset.accessory === 'apron') {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.02), palette.paperWarm);
    apron.position.set(0, torsoY - 0.02, 0.13);
    bodyPivot.add(apron);
  } else if (preset.accessory === 'tie') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.14, 0.02), palette.fabricCrimson);
    tie.position.set(0, torsoY + 0.02, 0.13);
    bodyPivot.add(tie);
  } else if (preset.accessory === 'scarf') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 6, 12), palette.fabricOchre);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = torsoY + torsoH * 0.44;
    bodyPivot.add(scarf);
  }

  // Optional front name plaque (sits cleanly at feet without blocking torso)
  if (options.plaqueText) {
    const plaque = createMiniPlaque(options.plaqueText, palette, anisotropy, 0.56, 0.14);
    plaque.position.set(0, -0.02, 0.27);
    group.add(plaque);
  }

  // Floating yellow '?' low-poly indicator shown briefly during confused wobble
  const questionMark = new THREE.Group();
  const qMat = new THREE.MeshStandardMaterial({
    color: 0xffcc33,
    roughness: 0.45,
    emissive: 0xffaa00,
    emissiveIntensity: 0.25,
  });
  const qHook = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.018, 6, 12, Math.PI * 1.45),
    qMat
  );
  qHook.position.y = 0.07;
  qHook.rotation.z = -0.3;
  questionMark.add(qHook);
  const qStem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 0.03), qMat);
  qStem.position.y = 0.015;
  questionMark.add(qStem);
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), qMat);
  qDot.position.y = -0.04;
  questionMark.add(qDot);
  questionMark.position.set(0, 1.02 * heightMul, 0.06);
  questionMark.visible = false;
  group.add(questionMark);

  const baseScale = options.scale ?? 1;
  group.scale.setScalar(baseScale);
  configureShadows(group);

  // Lightweight procedural comic animation state
  const phaseOffset = options.phaseOffset ?? Math.random() * Math.PI * 2;
  let popProgress = 1;
  let hopProgress = 1;
  let spinProgress = 1;
  let confusedProgress = 1;

  const handle: AnimatedMonigoteHandle = {
    group,
    bodyPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    role,
    objectId: options.objectId,
    phaseOffset,
    baseY: 0,
    popIn() {
      popProgress = 0;
      bodyPivot.scale.setScalar(0.01);
    },
    hop() {
      hopProgress = 0;
    },
    celebrateSpin() {
      spinProgress = 0;
    },
    confusedWobble() {
      confusedProgress = 0;
    },
    update(dt: number, elapsed: number) {
      // Comic idle: soft breathing + occasional curious mini-hop & quick glance left/right
      const breath = Math.sin(elapsed * 2.1 + phaseOffset);
      const sway = Math.sin(elapsed * 1.15 + phaseOffset * 0.7);
      const idleCycle = (elapsed + phaseOffset * 1.4) % 7.5;
      const curiousHop =
        idleCycle < 0.34 ? Math.sin((idleCycle / 0.34) * Math.PI) * 0.05 : 0;
      const quickGlance =
        idleCycle > 3.2 && idleCycle < 4.5
          ? Math.sin(((idleCycle - 3.2) / 1.3) * Math.PI) * 0.28 * (phaseOffset % 2 > 1 ? 1 : -1)
          : 0;

      bodyPivot.position.y = Math.max(0, breath * 0.01) + curiousHop;
      headPivot.rotation.z = sway * 0.055;
      headPivot.rotation.x = breath * 0.03;
      headPivot.rotation.y = quickGlance;

      // Elastic pop-in
      if (popProgress < 1) {
        popProgress = Math.min(1, popProgress + dt * 2.6);
        const s = easeOutBack(popProgress);
        bodyPivot.scale.setScalar(Math.max(0.01, s));
      } else {
        bodyPivot.scale.setScalar(1);
      }

      // Click hop
      if (hopProgress < 1) {
        hopProgress = Math.min(1, hopProgress + dt * 2.4);
        const arc = Math.sin(hopProgress * Math.PI);
        bodyPivot.position.y += arc * 0.16;
        bodyPivot.rotation.y = Math.sin(hopProgress * Math.PI * 2) * 0.22;
      } else if (spinProgress >= 1) {
        bodyPivot.rotation.y *= 0.85;
      }

      // Celebratory 360° mid-air spin + happy arm wave on correct answer!
      if (spinProgress < 1) {
        spinProgress = Math.min(1, spinProgress + dt * 1.55);
        const arc = Math.sin(spinProgress * Math.PI);
        bodyPivot.position.y += arc * 0.28;
        bodyPivot.rotation.y = spinProgress * Math.PI * 2;
        leftArmPivot.rotation.z = -arc * 1.1;
        rightArmPivot.rotation.z = arc * 1.1;
      } else {
        leftArmPivot.rotation.z *= 0.85;
        rightArmPivot.rotation.z *= 0.85;
      }

      // Confused comic wobble + floating yellow '?' on wrong answer!
      if (confusedProgress < 1) {
        confusedProgress = Math.min(1, confusedProgress + dt * 0.85);
        const decay = 1 - confusedProgress;
        headPivot.rotation.z = 0.26 * decay + Math.sin(confusedProgress * Math.PI * 6) * 0.14 * decay;
        headPivot.rotation.y = Math.sin(confusedProgress * Math.PI * 5) * 0.24 * decay;
        questionMark.visible = true;
        questionMark.position.y =
          1.02 * heightMul + Math.sin(confusedProgress * Math.PI) * 0.15;
        questionMark.rotation.y = elapsed * 3.8;
      } else {
        questionMark.visible = false;
      }
    },
  };

  return handle;
}

/**
 * Custom 3D Avatar of "Profesor Eduardo Soto" based on creator reference photo + concept scene:
 * - Strictly JET BLACK (#141416) medium wavy hair with natural messy center part
 * - Thick dark eyebrows, dark brown eyes, warm friendly smile, short trimmed dark beard
 * - Cream/off-white hoodie (#EAE3D5) with sculpted hood & drawstrings
 * - Thin black cord necklace + silver clasp + black wristwatch
 * - Mini wooden foreground desk corner + wooden nameplate "Profesor Eduardo Soto"
 */
export function createProfesorEduardoSoto(
  palette: CozyMaterialPalette,
  anisotropy: number
): ProfesorEduardoHandle {
  const group = new THREE.Group();

  const jetBlackHair = palette.hairJetBlack; // #141416 strictly!
  const hoodieMat = palette.hoodieCream; // #EAE3D5
  const hoodieShadowMat = makeMat(0xd5cab6, 0.92);
  const drawstringMat = makeMat(0xc9bda7, 0.88);
  const skinMat = makeMat(0xe2b089, 0.72);
  const beardMat = makeMat(0x222024, 0.94);
  const eyeIrisMat = makeMat(0x2d1b11, 0.22);
  const whiteMat = makeMat(0xffffff, 0.35);
  const blackCordMat = makeMat(0x141416, 0.55);
  const silverClaspMat = makeMat(0xc5c8cc, 0.28, 0.85);
  const watchBandMat = makeMat(0x18181b, 0.45);
  const lipMat = makeMat(0xb67763, 0.78);

  // Mini foreground desk surface under Profesor Soto
  const deskCorner = new THREE.Group();
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.085, 0.58), palette.woodOak);
  deskTop.position.set(0.02, 0.042, 0.32);
  deskCorner.add(deskTop);
  const deskFront = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.5), palette.woodWalnut);
  deskFront.position.set(0.02, -0.16, 0.32);
  deskCorner.add(deskFront);

  // Wooden Nameplate Plaque ("Profesor Eduardo Soto") positioned clearly to left of ExerciseDock
  const nameplate = createMiniPlaque(
    'Eduardo Soto',
    palette,
    anisotropy,
    0.56,
    0.2,
    'Profesor'
  );
  nameplate.position.set(0.28, 0.085, 0.42);
  nameplate.rotation.y = -0.12;
  nameplate.rotation.x = -0.14;
  deskCorner.add(nameplate);

  // Wooden coaster + Interactive Terracotta Coffee Mug visibly positioned on Profesor Soto's desk!
  const mugBasePos = new THREE.Vector3(-0.18, 0.095, 0.24);
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.11, 0.018, 14),
    palette.woodWalnut
  );
  coaster.position.set(mugBasePos.x, 0.088, mugBasePos.z);
  deskCorner.add(coaster);

  const mugPivot = new THREE.Group();
  mugPivot.position.copy(mugBasePos);
  const mugCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.068, 0.165, 14),
    palette.ceramicTerracotta
  );
  mugCup.position.y = 0.082;
  mugPivot.add(mugCup);
  const mugCoffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.066, 12),
    makeMat(0x3b2214, 0.2)
  );
  mugCoffee.rotation.x = -Math.PI / 2;
  mugCoffee.position.y = 0.16;
  mugPivot.add(mugCoffee);
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.014, 8, 12, Math.PI),
    palette.ceramicTerracotta
  );
  mugHandle.position.set(-0.074, 0.086, 0);
  mugHandle.rotation.z = Math.PI / 2;
  mugPivot.add(mugHandle);

  const mugHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.34, 0.32),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  mugHitMesh.position.set(0, 0.12, 0);
  mugHitMesh.userData.easterEggId = 'easter_mug';
  mugPivot.add(mugHitMesh);
  deskCorner.add(mugPivot);

  group.add(deskCorner);

  // Animated upper body pivot seated behind desk
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(-0.1, 0.0, 0.0);
  group.add(bodyPivot);

  // Torso (cream hoodie #EAE3D5)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.275, 0.54, 16),
    hoodieMat
  );
  torso.position.set(0, 0.23, 0);
  bodyPivot.add(torso);

  // Subtle front pocket seam detail on hoodie
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.04), hoodieShadowMat);
  pocket.position.set(0, 0.13, 0.24);
  bodyPivot.add(pocket);

  // Rounded shoulders
  for (const sx of [-0.22, 0.22]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), hoodieMat);
    sh.position.set(sx, 0.44, 0.01);
    bodyPivot.add(sh);
  }

  // Sculpted hoodie hood collar draped around neck/shoulders (open V at front to show necklace)
  const hoodBack = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.062, 10, 18),
    hoodieShadowMat
  );
  hoodBack.rotation.x = Math.PI / 2 - 0.16;
  hoodBack.position.set(0, 0.48, -0.02);
  bodyPivot.add(hoodBack);

  // Two contrasting hoodie drawstrings hanging cleanly down chest
  for (const sx of [-0.052, 0.052]) {
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6),
      drawstringMat
    );
    string.position.set(sx, 0.34, 0.228);
    string.rotation.z = sx < 0 ? 0.05 : -0.05;
    bodyPivot.add(string);

    const aglet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6),
      silverClaspMat
    );
    aglet.position.set(sx * 1.15, 0.225, 0.236);
    bodyPivot.add(aglet);
  }

  // Visible thin black cord necklace + silver clasp on neck (signature detail from photo)
  const necklace = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.0085, 6, 18),
    blackCordMat
  );
  necklace.rotation.x = Math.PI / 2 + 0.35;
  necklace.position.set(0, 0.525, 0.065);
  bodyPivot.add(necklace);

  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.018), silverClaspMat);
  clasp.position.set(0, 0.485, 0.155);
  bodyPivot.add(clasp);

  // Left arm resting comfortably on desk (with black wristwatch clearly visible)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.23, 0.43, 0.03);
  const leftUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 6, 10), hoodieMat);
  leftUpper.position.set(-0.035, -0.14, 0.075);
  leftUpper.rotation.set(0.55, 0, 0.22);
  leftArmPivot.add(leftUpper);
  const leftForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.19, 6, 10), hoodieMat);
  leftForearm.position.set(0.03, -0.3, 0.22);
  leftForearm.rotation.set(1.22, 0, -0.45);
  leftArmPivot.add(leftForearm);
  // Black wristwatch on left wrist
  const watchBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.036, 12),
    watchBandMat
  );
  watchBand.position.set(0.095, -0.32, 0.3);
  watchBand.rotation.set(1.2, 0, -0.45);
  leftArmPivot.add(watchBand);
  const watchFace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.048), watchBandMat);
  watchFace.position.set(0.105, -0.29, 0.31);
  leftArmPivot.add(watchFace);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), skinMat);
  leftHand.scale.set(1.15, 0.72, 1.2);
  leftHand.position.set(0.145, -0.33, 0.34);
  leftArmPivot.add(leftHand);
  bodyPivot.add(leftArmPivot);

  // Right arm (presents warmly toward central diorama / family tree when speaking)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.23, 0.43, 0.04);
  const rightUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.21, 6, 10), hoodieMat);
  rightUpper.position.set(0.065, -0.13, 0.065);
  rightUpper.rotation.set(0.55, 0, -0.32);
  rightArmPivot.add(rightUpper);
  const rightForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.18, 6, 10), hoodieMat);
  rightForearm.position.set(0.17, -0.18, 0.19);
  rightForearm.rotation.set(1.0, 0.25, -0.78);
  rightArmPivot.add(rightForearm);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
  rightHand.scale.set(1.1, 0.78, 1.15);
  rightHand.position.set(0.27, -0.14, 0.27);
  rightArmPivot.add(rightHand);
  bodyPivot.add(rightArmPivot);

  // Neck + Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0.02);
  bodyPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.16, 10), skinMat);
  neck.position.y = 0.05;
  headPivot.add(neck);

  // Sculpted warm cozy head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.212, 18, 14), skinMat);
  head.scale.set(0.95, 1.07, 0.96);
  head.position.set(0, 0.26, 0.01);
  headPivot.add(head);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    ear.scale.set(0.6, 1.08, 0.72);
    ear.position.set(sx * 0.202, 0.25, -0.01);
    headPivot.add(ear);
  }

  // Short neat trimmed beard hugging the lower jawline & chin (subtle, natural, not boxy)
  const jawBeard = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 16, 10, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4),
    beardMat
  );
  jawBeard.scale.set(0.98, 0.96, 0.94);
  jawBeard.position.set(0, 0.235, 0.022);
  headPivot.add(jawBeard);

  // Subtle thin mustache arch hugging upper lip
  const mustache = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.0085, 6, 12, Math.PI),
    beardMat
  );
  mustache.position.set(0, 0.166, 0.202);
  headPivot.add(mustache);

  // Eyes (with scale-Y blink pivots)
  const leftEyeGroup = new THREE.Group();
  leftEyeGroup.position.set(-0.07, 0.285, 0.194);
  const rightEyeGroup = new THREE.Group();
  rightEyeGroup.position.set(0.07, 0.285, 0.194);

  for (const eg of [leftEyeGroup, rightEyeGroup]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), whiteMat);
    sclera.scale.set(1.0, 0.92, 0.58);
    eg.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), eyeIrisMat);
    iris.position.set(0, 0, 0.012);
    eg.add(iris);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), whiteMat);
    glint.position.set(0.007, 0.007, 0.026);
    eg.add(glint);
    headPivot.add(eg);
  }

  // Thick jet-black eyebrows (#141416)
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.02, 0.022), jetBlackHair);
    brow.position.set(sx * 0.072, 0.338, 0.194);
    brow.rotation.z = sx * -0.09;
    headPivot.add(brow);
  }

  // Cozy sculpted nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), skinMat);
  nose.scale.set(0.88, 1.08, 1.12);
  nose.position.set(0, 0.238, 0.218);
  headPivot.add(nose);

  // Warm friendly smile + subtle speaking mouth
  const smileArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.04, 0.009, 6, 12, Math.PI),
    lipMat
  );
  smileArch.rotation.z = Math.PI;
  smileArch.position.set(0, 0.172, 0.204);
  headPivot.add(smileArch);

  const mouthInner = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), whiteMat);
  mouthInner.scale.set(1.2, 0.36, 0.32);
  mouthInner.position.set(0, 0.156, 0.202);
  headPivot.add(mouthInner);

  // =========================================================================
  // STRICTLY JET BLACK (#141416) NATURAL WAVY MEDIUM HAIR WITH CENTER PART
  // (Smooth sculpted overlapping waves hugging skull — NO spiky protrusions!)
  // =========================================================================
  const hairBackDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 18, 14),
    jetBlackHair
  );
  hairBackDome.scale.set(1.06, 1.0, 0.96);
  hairBackDome.position.set(0, 0.3, -0.045);
  headPivot.add(hairBackDome);

  // Left and right natural center-parted wavy curtains arching gently over forehead & temples
  const leftCurtain = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), jetBlackHair);
  leftCurtain.scale.set(1.08, 0.84, 1.18);
  leftCurtain.position.set(-0.098, 0.415, 0.04);
  leftCurtain.rotation.set(0.14, 0.18, 0.38);
  headPivot.add(leftCurtain);

  const rightCurtain = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), jetBlackHair);
  rightCurtain.scale.set(1.08, 0.84, 1.18);
  rightCurtain.position.set(0.098, 0.415, 0.04);
  rightCurtain.rotation.set(0.14, -0.18, -0.38);
  headPivot.add(rightCurtain);

  // Soft wavy temple side-sweeps framing ears smoothly
  for (const sx of [-1, 1]) {
    const templeWave = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), jetBlackHair);
    templeWave.scale.set(0.68, 1.32, 1.05);
    templeWave.position.set(sx * 0.182, 0.325, 0.018);
    templeWave.rotation.z = sx * -0.16;
    headPivot.add(templeWave);

    // Subtle soft forehead fringe tuck framing the center part
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), jetBlackHair);
    fringe.scale.set(1.25, 0.65, 0.8);
    fringe.position.set(sx * 0.088, 0.382, 0.148);
    fringe.rotation.z = sx * -0.34;
    headPivot.add(fringe);
  }

  // Invisible generous click hitbox on Profesor Soto's head/forehead for Boop Easter Egg!
  const headHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  headHitMesh.position.set(0, 0.3, 0.04);
  headHitMesh.userData.easterEggId = 'easter_prof_boop';
  headPivot.add(headHitMesh);

  configureShadows(group);

  let mood: ProfesorMood = 'idle';
  let moodTimer = 0;
  let blinkTimer = 2.6;
  let blinkDuration = 0;

  // Boop elastic spring animation timer
  let boopTimer = 0;
  const boopDuration = 1.15;

  // Falling mug animation state: 'rest' -> 'falling' -> 'hidden' -> 'pop_in'
  let mugState: 'rest' | 'falling' | 'hidden' | 'pop_in' = 'rest';
  let mugTimer = 0;

  return {
    group,
    speechAnchorLocal: new THREE.Vector3(0.48, 0.86, 0.12),
    headHitMesh,
    mugHitMesh,
    setMood(nextMood: ProfesorMood) {
      if (mood !== nextMood) {
        mood = nextMood;
        moodTimer = 0;
      }
    },
    getMood() {
      return mood;
    },
    triggerBoop() {
      boopTimer = boopDuration;
    },
    triggerMugFall() {
      if (mugState !== 'rest') return;
      mugState = 'falling';
      mugTimer = 0;
    },
    update(dt: number, elapsed: number) {
      moodTimer += dt;

      // Gentle continuous breathing
      const breath = Math.sin(elapsed * 2.15);
      bodyPivot.position.y = breath * 0.012;

      // Natural eye blink every ~3.2–4.2s
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkDuration = 0.14;
        blinkTimer = 3.0 + (Math.sin(elapsed * 7.3) + 1) * 0.75;
      }
      if (blinkDuration > 0) {
        blinkDuration = Math.max(0, blinkDuration - dt);
        const blinkScale = blinkDuration > 0.07 ? 0.15 : 0.65;
        leftEyeGroup.scale.y = blinkScale;
        rightEyeGroup.scale.y = blinkScale;
      } else {
        leftEyeGroup.scale.y = 1;
        rightEyeGroup.scale.y = 1;
      }

      if (mood === 'speaking') {
        headPivot.rotation.x = Math.sin(elapsed * 5.2) * 0.06;
        headPivot.rotation.y = 0.16 + Math.sin(elapsed * 2.4) * 0.07;
        headPivot.rotation.z = Math.sin(elapsed * 2.8) * 0.04;
        mouthInner.scale.y = 0.4 + Math.abs(Math.sin(elapsed * 11.5)) * 0.9;
        rightArmPivot.rotation.x = THREE.MathUtils.damp(
          rightArmPivot.rotation.x,
          -0.35 + Math.sin(elapsed * 3.8) * 0.09,
          7,
          dt
        );
        rightArmPivot.rotation.z = THREE.MathUtils.damp(
          rightArmPivot.rotation.z,
          0.24 + Math.sin(elapsed * 3.2) * 0.06,
          7,
          dt
        );
      } else if (mood === 'correct') {
        const bounce =
          Math.abs(Math.sin(moodTimer * 8.5)) * Math.max(0, 1 - moodTimer * 0.75);
        bodyPivot.position.y += bounce * 0.065;
        headPivot.rotation.x =
          Math.sin(moodTimer * 10.5) * 0.16 * Math.max(0, 1 - moodTimer * 0.6);
        headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, 0.14, 6, dt);
        headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, 0.05, 6, dt);
        mouthInner.scale.y = 0.95;
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.45, 7, dt);
        rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0.32, 7, dt);
      } else if (mood === 'incorrect') {
        const decay = Math.max(0, 1 - moodTimer * 0.65);
        headPivot.rotation.y = Math.sin(moodTimer * 9.0) * 0.18 * decay;
        headPivot.rotation.z = Math.sin(moodTimer * 4.5) * 0.09 * decay;
        headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, 0.03, 6, dt);
        mouthInner.scale.y = 0.3;
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.1, 6, dt);
        rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0.08, 6, dt);
      } else {
        headPivot.rotation.x = THREE.MathUtils.damp(
          headPivot.rotation.x,
          Math.sin(elapsed * 1.4) * 0.025,
          5,
          dt
        );
        headPivot.rotation.y = THREE.MathUtils.damp(
          headPivot.rotation.y,
          0.14 + Math.sin(elapsed * 0.8) * 0.04,
          5,
          dt
        );
        headPivot.rotation.z = THREE.MathUtils.damp(
          headPivot.rotation.z,
          Math.sin(elapsed * 1.1) * 0.025,
          5,
          dt
        );
        mouthInner.scale.y = THREE.MathUtils.damp(mouthInner.scale.y, 0.45, 8, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.16, 5, dt);
        rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0.12, 5, dt);
      }

      // Overlay elastic forehead BOOP reaction (snaps head playfully back & wobbles!)
      if (boopTimer > 0) {
        boopTimer = Math.max(0, boopTimer - dt);
        const p = 1 - boopTimer / boopDuration;
        const spring = Math.exp(-4.2 * p) * Math.sin(p * Math.PI * 5.2);
        const initialSnap = Math.exp(-6.5 * p) * -0.42;
        headPivot.rotation.x += initialSnap + spring * 0.32;
        headPivot.rotation.z += spring * 0.24;
        mouthInner.scale.y = 1.1;
      }

      // Update falling & magically reappearing desk coffee mug
      if (mugState === 'falling') {
        mugTimer += dt;
        const t = mugTimer;
        // Hop slightly left/forward, tip over, and drop off desk edge!
        mugPivot.position.set(
          mugBasePos.x - t * 0.55,
          mugBasePos.y + t * 0.58 - 2.65 * t * t,
          mugBasePos.z + t * 0.22
        );
        mugPivot.rotation.z = t * 4.8;
        mugPivot.rotation.x = t * 2.1;
        if (mugTimer >= 0.72) {
          mugState = 'hidden';
          mugTimer = 0;
          mugPivot.visible = false;
        }
      } else if (mugState === 'hidden') {
        mugTimer += dt;
        if (mugTimer >= 1.8) {
          mugState = 'pop_in';
          mugTimer = 0;
          mugPivot.visible = true;
          mugPivot.position.copy(mugBasePos);
          mugPivot.rotation.set(0, 0, 0);
          mugPivot.scale.setScalar(0.01);
        }
      } else if (mugState === 'pop_in') {
        mugTimer += dt;
        const u = Math.min(1, mugTimer / 0.38);
        mugPivot.scale.setScalar(Math.max(0.01, easeOutBack(u)));
        if (u >= 1) {
          mugPivot.scale.setScalar(1);
          mugState = 'rest';
        }
      }
    },
  };
}

/**
 * 3D Sculpted Wooden Family Tree centerpiece matching the concept image:
 * - Rounded wooden base with small green bush clusters
 * - Central wooden trunk & curved branches
 * - 3 wooden shelf tiers holding 8 animated monigotes:
 *   Top: el abuelo, la abuela
 *   Middle: la madre, el padre (left) | el tío, la tía (right)
 *   Bottom: el hijo, la hija
 */
export function createWoodenFamilyTree(
  palette: CozyMaterialPalette,
  anisotropy: number
): WoodenFamilyTreeHandle {
  const group = new THREE.Group();
  const monigotes: AnimatedMonigoteHandle[] = [];

  // Rounded light-oak base platform
  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.1, 0.92),
    palette.woodOak
  );
  baseSlab.position.y = 0.05;
  group.add(baseSlab);

  const baseTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.74, 0.05, 0.98),
    palette.woodWalnut
  );
  baseTrim.position.y = 0.025;
  group.add(baseTrim);

  // Central sculpted wooden trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.24, 1.48, 12),
    palette.woodOak
  );
  trunk.position.set(0, 0.82, -0.08);
  group.add(trunk);

  // Flared wooden roots at base
  for (const rx of [-0.2, 0.2]) {
    const rootLeg = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), palette.woodOak);
    rootLeg.position.set(rx, 0.2, -0.05);
    rootLeg.rotation.z = rx < 0 ? 0.55 : -0.55;
    group.add(rootLeg);
  }

  // Curved wooden branches reaching left and right mid-shelves
  const leftBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.1, 0.92, 10),
    palette.woodOak
  );
  leftBranch.position.set(-0.46, 0.72, -0.08);
  leftBranch.rotation.z = 1.1;
  group.add(leftBranch);

  const rightBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.1, 0.92, 10),
    palette.woodOak
  );
  rightBranch.position.set(0.46, 0.72, -0.08);
  rightBranch.rotation.z = -1.1;
  group.add(rightBranch);

  // Small sub-branches for leaves
  const leafPositions: Array<[number, number, number, number]> = [
    [-0.64, 1.66, -0.06, 0.6],
    [0.64, 1.66, -0.06, -0.6],
    [-0.28, 1.24, -0.08, 0.45],
    [0.32, 1.2, -0.08, -0.45],
    [-0.96, 0.72, -0.04, 0.8],
    [0.98, 0.72, -0.04, -0.8],
  ];
  for (const [lx, ly, lz, rz] of leafPositions) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), palette.foliageLight);
    leaf.scale.set(0.65, 1.45, 0.35);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.z = rz;
    group.add(leaf);
  }

  // 3 Wooden Oval Shelf Tiers
  const topShelf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.56, 0.08, 18),
    palette.woodOak
  );
  topShelf.scale.set(1.22, 1, 0.72);
  topShelf.position.set(0, 1.56, -0.04);
  group.add(topShelf);

  const midLeftShelf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.54, 0.08, 18),
    palette.woodOak
  );
  midLeftShelf.scale.set(1.22, 1, 0.72);
  midLeftShelf.position.set(-0.92, 0.88, -0.02);
  group.add(midLeftShelf);

  const midRightShelf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.54, 0.08, 18),
    palette.woodOak
  );
  midRightShelf.scale.set(1.22, 1, 0.72);
  midRightShelf.position.set(0.92, 0.88, -0.02);
  group.add(midRightShelf);

  // Small cute low-poly green bush clusters on the wooden base
  const bushClusters: Array<[number, number, number]> = [
    [-1.08, 0.14, 0.1],
    [-1.2, 0.12, 0.24],
    [1.06, 0.14, 0.12],
    [1.22, 0.12, 0.25],
  ];
  for (const [bx, by, bz] of bushClusters) {
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), palette.foliageLight);
    b1.scale.set(1.25, 0.82, 0.9);
    b1.position.set(bx, by, bz);
    group.add(b1);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), palette.foliage);
    b2.position.set(bx + 0.08, by - 0.02, bz + 0.04);
    group.add(b2);
  }

  // Place the 8 Family Monigotes matching concept image!
  const familyLayout: Array<{
    role: MonigoteRole;
    plaque: string;
    pos: [number, number, number];
  }> = [
    { role: 'abuelo', plaque: 'el abuelo', pos: [-0.3, 1.6, -0.04] },
    { role: 'abuela', plaque: 'la abuela', pos: [0.3, 1.6, -0.04] },
    { role: 'madre', plaque: 'la madre', pos: [-1.22, 0.92, -0.02] },
    { role: 'padre', plaque: 'el padre', pos: [-0.62, 0.92, -0.02] },
    { role: 'tio', plaque: 'el tío', pos: [0.62, 0.92, -0.02] },
    { role: 'tia', plaque: 'la tía', pos: [1.22, 0.92, -0.02] },
    { role: 'hijo', plaque: 'el hijo', pos: [-0.52, 0.1, 0.14] },
    { role: 'hija', plaque: 'la hija', pos: [0.52, 0.1, 0.14] },
  ];

  familyLayout.forEach((member, idx) => {
    const m = createMonigote(member.role, palette, anisotropy, {
      plaqueText: member.plaque,
      scale: 0.72,
      phaseOffset: idx * 0.85,
    });
    m.group.position.set(...member.pos);
    group.add(m.group);
    monigotes.push(m);
  });

  configureShadows(group);

  return {
    group,
    monigotes,
    triggerPopIn() {
      monigotes.forEach((m) => m.popIn());
    },
    triggerCelebrate() {
      monigotes.forEach((m) => m.celebrateSpin());
    },
    triggerConfused() {
      monigotes.forEach((m) => m.confusedWobble());
    },
    update(dt: number, elapsed: number) {
      for (const m of monigotes) {
        m.update(dt, elapsed);
      }
    },
  };
}
