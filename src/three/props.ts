import * as THREE from 'three';
import { CozyMaterialPalette, createLabelCardTexture } from './materials';

/**
 * Helper: enable shadows cleanly across a composite group.
 */
function configureShadows(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

/**
 * Adds a soft radial contact shadow disc at y = 0.015 so grounded props never appear floating.
 */
export function addContactShadow(
  parent: THREE.Object3D,
  radiusX: number,
  radiusZ = radiusX,
  yOffset = 0.015
): void {
  const geo = new THREE.CircleGeometry(1, 20);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x2a1b10,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.rotation.x = -Math.PI / 2;
  disc.scale.set(radiusX, radiusZ, 1);
  disc.position.y = yOffset;
  parent.add(disc);
}

/**
 * Cozy room architectural shell (floor, back wall, left wall with sunlit window, baseboard trim, warm rug).
 */
export function createRoomShell(
  p: CozyMaterialPalette,
  wallMat: THREE.Material = p.wallCream,
  width = 9.2,
  depth = 8.4,
  height = 5.4
): THREE.Group {
  const g = new THREE.Group();

  // Floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, depth), p.floorWood);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  g.add(floor);

  // Warm woven rug (offset by 0.025 on Y to prevent Z-fighting)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.03, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xb7684b, roughness: 0.94 })
  );
  rug.position.set(0, 0.025, 0.3);
  rug.receiveShadow = true;
  g.add(rug);

  const rugBorder = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.035, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xdfd0b4, roughness: 0.94 })
  );
  rugBorder.position.set(0, 0.028, 0.3);
  rugBorder.receiveShadow = true;
  g.add(rugBorder);

  // Subtle warm afternoon sunlight patch cast across the left floor
  const sunPatchMat = new THREE.MeshBasicMaterial({
    color: 0xffdf9e,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0), sunPatchMat);
  sunPatch.rotation.x = -Math.PI / 2;
  sunPatch.rotation.z = -0.18;
  sunPatch.position.set(-2.1, 0.045, 0.1);
  g.add(sunPatch);

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.24), wallMat);
  backWall.position.set(0, height / 2, -depth / 2);
  backWall.receiveShadow = true;
  g.add(backWall);

  // Left wall
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, height, depth), wallMat);
  leftWall.position.set(-width / 2, height / 2, 0);
  leftWall.receiveShadow = true;
  g.add(leftWall);

  // Right side wall for diorama warmth
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, height, depth), wallMat);
  rightWall.position.set(width / 2, height / 2, 0);
  rightWall.receiveShadow = true;
  g.add(rightWall);

  // Wooden baseboards
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.22, 0.08), p.woodWalnut);
  baseBack.position.set(0, 0.11, -depth / 2 + 0.15);
  g.add(baseBack);

  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, depth - 0.1), p.woodWalnut);
  baseLeft.position.set(-width / 2 + 0.15, 0.11, 0);
  g.add(baseLeft);

  // Afternoon sunlit window on left wall angled into view
  const winGroup = createSunlitWindow(p);
  winGroup.position.set(-width / 2 + 0.16, 2.65, -1.35);
  winGroup.rotation.y = Math.PI / 2;
  g.add(winGroup);

  return g;
}

export function createSunlitWindow(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, 0.16), p.woodWalnut);
  g.add(frameOuter);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.74), p.windowSun);
  glass.position.z = 0.09;
  g.add(glass);

  // Window mullions (cross bars)
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.18), p.woodOak);
  barV.position.z = 0.04;
  g.add(barV);

  const barH = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.18), p.woodOak);
  barH.position.set(0, 0.12, 0.04);
  g.add(barH);

  // Sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.1, 0.34), p.woodOak);
  sill.position.set(0, -1.03, 0.1);
  g.add(sill);

  return g;
}

/**
 * Composite stylized low-poly Professor (static cozy character seated behind desk).
 * Bottom-center pivot at y = 0.
 */
export function createProfessor(p: CozyMaterialPalette, sweaterMat: THREE.Material = p.fabricSage): THREE.Group {
  const g = new THREE.Group();

  // Chair backrest behind professor
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.12), p.woodWalnut);
  chairBack.position.set(0, 1.45, -0.38);
  g.add(chairBack);

  // Torso (cozy knit sweater)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.43, 0.88, 12), sweaterMat);
  torso.position.set(0, 1.24, 0);
  g.add(torso);

  // Rounded shoulders + tucked cozy arms resting forward on desk
  const shoulderGeo = new THREE.SphereGeometry(0.16, 10, 8);
  const leftShoulder = new THREE.Mesh(shoulderGeo, sweaterMat);
  leftShoulder.position.set(-0.37, 1.54, 0.02);
  g.add(leftShoulder);
  const rightShoulder = new THREE.Mesh(shoulderGeo, sweaterMat);
  rightShoulder.position.set(0.37, 1.54, 0.02);
  g.add(rightShoulder);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.4, 6, 8), sweaterMat);
  leftArm.position.set(-0.39, 1.24, 0.16);
  leftArm.rotation.set(0.68, 0, 0.12);
  g.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.4, 6, 8), sweaterMat);
  rightArm.position.set(0.39, 1.24, 0.16);
  rightArm.rotation.set(0.68, 0, -0.12);
  g.add(rightArm);

  // Shirt collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.13, 10), p.paperWarm);
  collar.position.set(0, 1.69, 0.03);
  g.add(collar);

  // Hands resting politely near desk edge
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), p.skinWarm);
  leftHand.position.set(-0.34, 1.03, 0.39);
  g.add(leftHand);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), p.skinWarm);
  rightHand.position.set(0.34, 1.03, 0.39);
  g.add(rightHand);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 10), p.skinWarm);
  neck.position.set(0, 1.76, 0);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), p.skinWarm);
  head.scale.set(0.95, 1.08, 0.96);
  head.position.set(0, 2.04, 0.02);
  g.add(head);

  // Stylized hair cap
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), p.hairBrown);
  hairTop.position.set(0, 2.09, -0.02);
  hairTop.rotation.x = -0.22;
  g.add(hairTop);

  // Cozy neat professor beard seated cleanly on chin
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), p.hairBrown);
  beard.scale.set(0.96, 0.58, 0.66);
  beard.position.set(0, 1.84, 0.15);
  g.add(beard);

  // Round brass spectacles (signature professor silhouette)
  const rimGeo = new THREE.TorusGeometry(0.082, 0.015, 8, 16);
  const leftRim = new THREE.Mesh(rimGeo, p.brass);
  leftRim.position.set(-0.11, 2.06, 0.28);
  g.add(leftRim);

  const rightRim = new THREE.Mesh(rimGeo, p.brass);
  rightRim.position.set(0.11, 2.06, 0.28);
  g.add(rightRim);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.018), p.brass);
  bridge.position.set(0, 2.06, 0.28);
  g.add(bridge);

  // Warm eyes behind glasses
  const eyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, p.darkMetal);
  leftEye.position.set(-0.11, 2.06, 0.27);
  g.add(leftEye);
  const rightEye = new THREE.Mesh(eyeGeo, p.darkMetal);
  rightEye.position.set(0.11, 2.06, 0.27);
  g.add(rightEye);

  configureShadows(g);
  return g;
}

/**
 * Cozy wooden study desk (top surface sits cleanly at y = 0.96).
 */
export function createWoodenDesk(
  p: CozyMaterialPalette,
  width = 3.2,
  depth = 1.45,
  height = 0.96
): THREE.Group {
  const g = new THREE.Group();
  const topThickness = 0.1;

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, topThickness, depth), p.woodOak);
  top.position.set(0, height - topThickness / 2, 0);
  g.add(top);

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.22, 0.14, depth - 0.22),
    p.woodWalnut
  );
  apron.position.set(0, height - topThickness - 0.07, 0);
  g.add(apron);

  // Drawer fronts with brass knobs
  for (const xSign of [-1, 1]) {
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.11, 0.04), p.woodOak);
    drawer.position.set(xSign * (width * 0.24), height - topThickness - 0.07, depth / 2 - 0.1);
    g.add(drawer);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), p.brass);
    knob.position.set(xSign * (width * 0.24), height - topThickness - 0.07, depth / 2 - 0.06);
    g.add(knob);
  }

  // 4 tapered legs
  const legH = height - topThickness;
  const legGeo = new THREE.CylinderGeometry(0.055, 0.042, legH, 8);
  const dx = width / 2 - 0.18;
  const dz = depth / 2 - 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, p.woodWalnut);
      leg.position.set(sx * dx, legH / 2, sz * dz);
      g.add(leg);
    }
  }

  addContactShadow(g, width * 0.52, depth * 0.58);
  configureShadows(g);
  return g;
}

export function createBrassLamp(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 16), p.brass);
  base.position.y = 0.03;
  g.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.52, 10), p.brass);
  stem.position.y = 0.3;
  g.add(stem);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.22, 16, 1, true),
    p.fabricSage
  );
  shade.position.set(0.04, 0.56, 0);
  shade.rotation.z = -0.18;
  g.add(shade);

  const shadeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 0.22, 16), p.fabricSage);
  shadeTop.position.set(0.04, 0.56, 0);
  shadeTop.rotation.z = -0.18;
  g.add(shadeTop);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), p.lampGlow);
  bulb.position.set(0.06, 0.48, 0);
  g.add(bulb);

  configureShadows(g);
  return g;
}

export function createCoffeeMug(p: CozyMaterialPalette, bodyMat: THREE.Material = p.ceramicTerracotta): THREE.Group {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.19, 14), bodyMat);
  cup.position.y = 0.095;
  g.add(cup);

  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.078, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.2 })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.182;
  g.add(coffee);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 12, Math.PI), bodyMat);
  handle.position.set(0.085, 0.1, 0);
  handle.rotation.z = -Math.PI / 2;
  g.add(handle);

  // Stylized static warm steam curls
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xfff8eb,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.028 + i * 0.008, 8, 8), steamMat);
    puff.position.set((i % 2 === 0 ? -0.02 : 0.025), 0.25 + i * 0.075, 0);
    g.add(puff);
  }

  configureShadows(g);
  return g;
}

export function createOpenNotebook(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.024, 0.44), p.fabricNavy);
  cover.position.y = 0.012;
  g.add(cover);

  const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.4), p.paperWarm);
  leftPage.position.set(-0.15, 0.032, 0);
  leftPage.rotation.z = 0.03;
  g.add(leftPage);

  const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.4), p.paperWarm);
  rightPage.position.set(0.15, 0.032, 0);
  rightPage.rotation.z = -0.03;
  g.add(rightPage);

  // Resting pen
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), p.brass);
  pen.rotation.set(0, 0.25, Math.PI / 2);
  pen.position.set(0.18, 0.055, 0.08);
  g.add(pen);

  configureShadows(g);
  return g;
}

export function createChalkboard(p: CozyMaterialPalette, width = 3.5, height = 1.8): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, height + 0.2, 0.1), p.woodWalnut);
  g.add(frame);

  const board = new THREE.Mesh(new THREE.PlaneGeometry(width, height), p.chalkboardGreen);
  board.position.z = 0.055;
  g.add(board);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.08, 0.2), p.woodOak);
  tray.position.set(0, -height / 2 - 0.1, 0.09);
  g.add(tray);

  const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), p.paperWarm);
  chalk.rotation.z = Math.PI / 2;
  chalk.position.set(-0.6, -height / 2 - 0.04, 0.14);
  g.add(chalk);

  const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.09), p.ceramicTerracotta);
  eraser.position.set(0.7, -height / 2 - 0.03, 0.13);
  g.add(eraser);

  configureShadows(g);
  return g;
}

export function createPottedPlant(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.28, 12), p.ceramicTerracotta);
  pot.position.y = 0.14;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.05, 12), p.ceramicTerracotta);
  rim.position.y = 0.27;
  g.add(rim);

  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), p.hairBrown);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.285;
  g.add(soil);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), p.foliage);
    leaf.scale.set(0.75, 1.55, 0.45);
    leaf.position.set(Math.cos(a) * 0.12, 0.44 + (i % 2) * 0.08, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * 0.45, a, Math.cos(a) * 0.45);
    g.add(leaf);
  }

  configureShadows(g);
  return g;
}

export function createCozyChair(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.66), p.woodOak);
  seat.position.y = 0.56;
  g.add(seat);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.56), p.fabricOchre);
  cushion.position.y = 0.625;
  g.add(cushion);

  const legGeo = new THREE.CylinderGeometry(0.036, 0.03, 0.56, 8);
  for (const sx of [-0.26, 0.26]) {
    for (const sz of [-0.25, 0.25]) {
      const leg = new THREE.Mesh(legGeo, p.woodWalnut);
      leg.position.set(sx, 0.28, sz);
      g.add(leg);
    }
  }

  for (const sx of [-0.26, 0.26]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.68, 8), p.woodWalnut);
    post.position.set(sx, 0.92, -0.26);
    g.add(post);
  }
  const backSlat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.06), p.woodOak);
  backSlat.position.set(0, 1.08, -0.26);
  g.add(backSlat);

  addContactShadow(g, 0.42, 0.42);
  configureShadows(g);
  return g;
}

export function createBook(
  p: CozyMaterialPalette,
  coverMat: THREE.Material = p.fabricCrimson,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.48), p.paperWarm);
  pages.position.y = 0.045;
  g.add(pages);

  const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.018, 0.51), coverMat);
  topCover.position.y = 0.088;
  g.add(topCover);

  const botCover = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.018, 0.51), coverMat);
  botCover.position.y = 0.009;
  g.add(botCover);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.095, 0.51), coverMat);
  spine.position.set(-0.185, 0.048, 0);
  g.add(spine);

  g.scale.setScalar(scale);
  configureShadows(g);
  return g;
}

export function createRetroPhone(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.28), p.fabricOchre);
  base.position.y = 0.07;
  g.add(base);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16), p.ceramicCream);
  dial.position.set(0, 0.13, 0.07);
  dial.rotation.x = 0.45;
  g.add(dial);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 10), p.darkMetal);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.2, -0.02);
  g.add(bar);

  for (const sx of [-0.17, 0.17]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), p.darkMetal);
    ear.position.set(sx, 0.18, -0.02);
    g.add(ear);
  }

  configureShadows(g);
  return g;
}

export function createFramedArtwork(
  p: CozyMaterialPalette,
  anisotropy: number,
  width: number,
  height: number,
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  iconType: 'portrait' | 'map' | 'photo' | 'clock' | 'eagle' | 'aforo' | 'family' | 'newspaper' | 'stamps' | 'id'
): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.08), p.woodWalnut);
  g.add(frame);

  const tex = createLabelCardTexture(title, subtitle, bgHex, accentHex, anisotropy, iconType);
  const artMat = new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xffffff,
    roughness: 0.55,
  });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(width, height), artMat);
  art.position.z = 0.044;
  g.add(art);

  configureShadows(g);
  return g;
}

export function createWallClock(p: CozyMaterialPalette, anisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 24), p.woodWalnut);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const tex = createLabelCardTexture('', '', '#fbf6eb', '#4e3729', anisotropy, 'clock');
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 24),
    new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.45 })
  );
  face.position.z = 0.055;
  g.add(face);

  configureShadows(g);
  return g;
}

/**
 * Display vitrine holding stylized low-poly animal figurines (Unit 2).
 */
export function createAnimalVitrine(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // Cabinet base
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 0.68), p.woodWalnut);
  base.position.y = 0.36;
  g.add(base);

  const shelfTop = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.74), p.woodOak);
  shelfTop.position.y = 0.75;
  g.add(shelfTop);

  // Glass enclosure frame posts
  for (const sx of [-0.82, 0.82]) {
    for (const sz of [-0.28, 0.28]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), p.woodWalnut);
      post.position.set(sx, 1.24, sz);
      g.add(post);
    }
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.07, 0.74), p.woodWalnut);
  cap.position.y = 1.72;
  g.add(cap);

  // Glass pane front
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.88), p.glassSoft);
  glass.position.set(0, 1.24, 0.31);
  g.add(glass);

  // Figurine 1: Jirafa (tall ochre giraffe)
  const giraffe = new THREE.Group();
  const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), p.fabricOchre);
  gBody.position.y = 0.2;
  giraffe.add(gBody);
  const gNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.36, 8), p.fabricOchre);
  gNeck.position.set(0.06, 0.42, 0);
  giraffe.add(gNeck);
  const gHead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.07), p.fabricOchre);
  gHead.position.set(0.1, 0.59, 0);
  giraffe.add(gHead);
  for (const lx of [-0.06, 0.06]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.18, 6), p.fabricOchre);
    leg.position.set(lx, 0.09, 0);
    giraffe.add(leg);
  }
  giraffe.position.set(-0.5, 0.79, 0);
  g.add(giraffe);

  // Figurine 2: Cocodrilo (green low-poly croc)
  const croc = new THREE.Group();
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.16), p.foliage);
  cBody.position.y = 0.08;
  croc.add(cBody);
  const cSnout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.11), p.foliage);
  cSnout.position.set(0.28, 0.06, 0);
  croc.add(cSnout);
  const cTail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), p.foliage);
  cTail.rotation.z = Math.PI / 2;
  cTail.position.set(-0.3, 0.07, 0);
  croc.add(cTail);
  croc.position.set(0.04, 0.79, 0.04);
  g.add(croc);

  // Figurine 3: Mariposa (terracotta wings on little pedestal)
  const butterfly = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 10), p.woodOak);
  ped.position.y = 0.06;
  butterfly.add(ped);
  const bCore = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), p.darkMetal);
  bCore.position.y = 0.22;
  butterfly.add(bCore);
  for (const wx of [-0.1, 0.1]) {
    const wing = new THREE.Mesh(new THREE.CircleGeometry(0.11, 8), p.wallTerracotta);
    wing.position.set(wx, 0.24, 0);
    wing.rotation.y = wx < 0 ? 0.35 : -0.35;
    butterfly.add(wing);
  }
  butterfly.position.set(0.56, 0.79, 0);
  g.add(butterfly);

  addContactShadow(g, 0.95, 0.42);
  configureShadows(g);
  return g;
}

export function createBottle(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.34, 12), p.bottleGreen);
  body.position.y = 0.17;
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.06, 0.14, 10), p.bottleGreen);
  neck.position.y = 0.4;
  g.add(neck);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.05, 8), p.woodLight);
  cork.position.y = 0.48;
  g.add(cork);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.12, 12), p.paperWarm);
  label.position.y = 0.19;
  g.add(label);
  configureShadows(g);
  return g;
}

export function createPencil(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), p.pencilYellow);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.y = 0.02;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 6), p.woodLight);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.245, 0.02, 0);
  g.add(tip);
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.045, 8), p.ceramicTerracotta);
  eraser.rotation.z = Math.PI / 2;
  eraser.position.set(-0.23, 0.02, 0);
  g.add(eraser);
  configureShadows(g);
  return g;
}

export function createGlassesProp(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const rimGeo = new THREE.TorusGeometry(0.085, 0.014, 8, 16);
  const left = new THREE.Mesh(rimGeo, p.darkMetal);
  left.rotation.x = Math.PI / 2;
  left.position.set(-0.11, 0.02, 0.05);
  g.add(left);
  const right = new THREE.Mesh(rimGeo, p.darkMetal);
  right.rotation.x = Math.PI / 2;
  right.position.set(0.11, 0.02, 0.05);
  g.add(right);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), p.darkMetal);
  bridge.position.set(0, 0.02, 0.05);
  g.add(bridge);
  for (const sx of [-0.19, 0.19]) {
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.016, 0.24), p.darkMetal);
    temple.position.set(sx, 0.02, -0.07);
    g.add(temple);
  }
  configureShadows(g);
  return g;
}

export function createScissorsProp(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.04), p.darkMetal);
  blade1.position.set(0.06, 0.015, 0.02);
  blade1.rotation.y = 0.22;
  g.add(blade1);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.04), p.darkMetal);
  blade2.position.set(0.06, 0.022, -0.02);
  blade2.rotation.y = -0.22;
  g.add(blade2);

  for (const sz of [-0.07, 0.07]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 14), p.fabricCrimson);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(-0.14, 0.02, sz);
    g.add(handle);
  }
  configureShadows(g);
  return g;
}

export function createCoinsStack(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const coinGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.018, 14);
  const offsets: [number, number, number][] = [
    [0, 0.009, 0],
    [0, 0.028, 0],
    [0, 0.047, 0],
    [0.12, 0.009, 0.04],
    [0.12, 0.028, 0.04],
    [-0.1, 0.009, 0.08],
  ];
  for (const [x, y, z] of offsets) {
    const c = new THREE.Mesh(coinGeo, p.goldCoin);
    c.position.set(x, y, z);
    g.add(c);
  }
  configureShadows(g);
  return g;
}

export function createUmbrella(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 8), p.woodWalnut);
  shaft.position.y = 0.46;
  g.add(shaft);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.24, 10), p.fabricNavy);
  canopy.position.y = 0.88;
  g.add(canopy);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 10, Math.PI), p.woodWalnut);
  hook.position.set(0.06, 0.04, 0);
  hook.rotation.z = Math.PI;
  g.add(hook);
  configureShadows(g);
  return g;
}

export function createFlowerVase(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 12), p.ceramicCream);
  vase.position.y = 0.17;
  g.add(vase);
  const flowerMats = [p.fabricCrimson, p.fabricOchre, p.wallTerracotta, p.paperWarm];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), p.foliage);
    stem.position.set(Math.cos(a) * 0.05, 0.42, Math.sin(a) * 0.05);
    stem.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
    g.add(stem);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), flowerMats[i]);
    bloom.position.set(Math.cos(a) * 0.09, 0.56 + (i % 2) * 0.04, Math.sin(a) * 0.09);
    g.add(bloom);
  }
  configureShadows(g);
  return g;
}

export function createTicketStack(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ticket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.16), i % 2 === 0 ? p.fabricOchre : p.paperWarm);
    ticket.position.set(i * 0.025, 0.01 + i * 0.016, i * 0.015);
    ticket.rotation.y = (i - 1.5) * 0.14;
    g.add(ticket);
  }
  configureShadows(g);
  return g;
}

export function createCardboardBoxes(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.38), p.woodLight);
  b1.position.set(0, 0.16, 0);
  g.add(b1);
  const tape1 = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.04, 0.08), p.woodOak);
  tape1.position.set(0, 0.31, 0);
  g.add(tape1);

  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.3), p.woodLight);
  b2.position.set(0.04, 0.44, -0.02);
  b2.rotation.y = 0.22;
  g.add(b2);
  configureShadows(g);
  return g;
}

export function createTieProp(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.08), p.fabricCrimson);
  knot.position.set(-0.22, 0.016, 0);
  g.add(knot);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.016, 0.11), p.fabricCrimson);
  blade.position.set(0.02, 0.012, 0);
  g.add(blade);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.112), p.fabricOchre);
  stripe.position.set(0.04, 0.013, 0);
  g.add(stripe);
  configureShadows(g);
  return g;
}

export function createSugarBowl(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), p.ceramicCream);
  bowl.scale.set(1, 0.85, 1);
  bowl.position.y = 0.095;
  g.add(bowl);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 12), p.ceramicCream);
  lid.position.y = 0.18;
  g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), p.brass);
  knob.position.y = 0.21;
  g.add(knob);
  configureShadows(g);
  return g;
}

/**
 * Warm articulated wood & cream desk lamp matching the concept classroom right side.
 */
export function createArticulatedDeskLamp(p: CozyMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16), p.woodOak);
  base.position.y = 0.03;
  g.add(base);

  const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.045), p.woodOak);
  lowerArm.position.set(0.09, 0.26, 0);
  lowerArm.rotation.z = -0.35;
  g.add(lowerArm);

  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), p.brass);
  joint.position.set(0.17, 0.48, 0);
  g.add(joint);

  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.44, 0.042), p.woodOak);
  upperArm.position.set(0.02, 0.65, 0);
  upperArm.rotation.z = 0.72;
  g.add(upperArm);

  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.23, 0.22, 16), p.ceramicCream);
  shade.position.set(-0.16, 0.72, 0);
  shade.rotation.z = 0.55;
  g.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), p.lampGlow);
  bulb.position.set(-0.21, 0.65, 0);
  g.add(bulb);

  configureShadows(g);
  return g;
}

/**
 * Cozy open wooden classroom bookshelf with colorful books and potted plants (left wall).
 */
export function createClassroomBookshelf(p: CozyMaterialPalette): THREE.Group {
  const shelf = new THREE.Group();
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.95, 0.06), p.woodWalnut);
  backPanel.position.set(0, 1.48, -0.22);
  shelf.add(backPanel);

  for (const sx of [-0.75, 0.75]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.95, 0.48), p.woodOak);
    side.position.set(sx, 1.48, 0);
    shelf.add(side);
  }

  // Lower cabinet doors
  const cabinetBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.42), p.woodOak);
  cabinetBody.position.set(0, 0.48, 0);
  shelf.add(cabinetBody);
  for (const kx of [-0.08, 0.08]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), p.woodWalnut);
    knob.position.set(kx, 0.54, 0.23);
    shelf.add(knob);
  }

  // 3 open upper shelves
  for (const sy of [0.96, 1.62, 2.28, 2.92]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.07, 0.48), p.woodOak);
    plank.position.set(0, sy, 0);
    shelf.add(plank);
  }

  // Books on middle & top shelves
  const bookMats = [p.fabricNavy, p.fabricSage, p.fabricOchre, p.fabricCrimson];
  for (let b = 0; b < 4; b++) {
    const bk = createBook(p, bookMats[b % 4], 0.75);
    bk.rotation.z = Math.PI / 2;
    bk.position.set(-0.48 + b * 0.2, 2.48, 0.02);
    shelf.add(bk);
  }
  for (let b = 0; b < 4; b++) {
    const bk = createBook(p, bookMats[(b + 2) % 4], 0.75);
    bk.rotation.z = Math.PI / 2;
    bk.position.set(0.02 + b * 0.16, 1.82, 0.02);
    shelf.add(bk);
  }

  // Small potted plants on shelves (matching concept art)
  const plantTop = createPottedPlant(p);
  plantTop.scale.setScalar(0.65);
  plantTop.position.set(0.42, 2.31, 0.02);
  shelf.add(plantTop);

  const plantMid = createPottedPlant(p);
  plantMid.scale.setScalar(0.62);
  plantMid.position.set(-0.44, 1.65, 0.02);
  shelf.add(plantMid);

  configureShadows(shelf);
  return shelf;
}

