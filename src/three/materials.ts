import * as THREE from 'three';

export interface CozyMaterialPalette {
  woodOak: THREE.MeshStandardMaterial;
  woodWalnut: THREE.MeshStandardMaterial;
  woodLight: THREE.MeshStandardMaterial;
  wallCream: THREE.MeshStandardMaterial;
  wallSage: THREE.MeshStandardMaterial;
  wallTerracotta: THREE.MeshStandardMaterial;
  floorWood: THREE.MeshStandardMaterial;
  chalkboardGreen: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  ceramicCream: THREE.MeshStandardMaterial;
  ceramicTerracotta: THREE.MeshStandardMaterial;
  fabricSage: THREE.MeshStandardMaterial;
  fabricNavy: THREE.MeshStandardMaterial;
  fabricOchre: THREE.MeshStandardMaterial;
  fabricCrimson: THREE.MeshStandardMaterial;
  skinWarm: THREE.MeshStandardMaterial;
  hairBrown: THREE.MeshStandardMaterial;
  hairJetBlack: THREE.MeshStandardMaterial;
  hairGray: THREE.MeshStandardMaterial;
  hoodieCream: THREE.MeshStandardMaterial;
  paperWarm: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  glassSoft: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  windowSun: THREE.MeshStandardMaterial;
  goldCoin: THREE.MeshStandardMaterial;
  bottleGreen: THREE.MeshStandardMaterial;
  pencilYellow: THREE.MeshStandardMaterial;
  chalkboardTree: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  anisotropy: number,
  repeat = 1
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = grainHex;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.25;
      for (let y = 4; y < h; y += 9) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) {
          const wave = Math.sin((x / w) * Math.PI * 2 + y * 0.13) * 2.5;
          ctx.lineTo(x, y + wave);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 0.12;
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = grainHex;
        ctx.fillRect(0, y, w, 2);
      }
    },
    anisotropy,
    repeat,
    repeat
  );
}

export function createPlasterTexture(
  baseHex: string,
  speckHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = speckHex;
      for (let i = 0; i < 420; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        const r = (i % 3) + 0.6;
        ctx.globalAlpha = 0.06;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    anisotropy,
    2,
    2
  );
}

export function createChalkboardTexture(anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#254236';
      ctx.fillRect(0, 0, w, h);
      // Subtle chalk dust clouds
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 240);
      grad.addColorStop(0, 'rgba(244, 240, 224, 0.09)');
      grad.addColorStop(1, 'rgba(37, 66, 54, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Faint decorative chalk script
      ctx.strokeStyle = 'rgba(245, 241, 227, 0.28)';
      ctx.fillStyle = 'rgba(245, 241, 227, 0.55)';
      ctx.font = '600 26px Georgia, serif';
      ctx.fillText('Español A1–A2', 36, 58);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(36, 72);
      ctx.lineTo(240, 72);
      ctx.stroke();

      ctx.font = '18px Georgia, serif';
      ctx.fillStyle = 'rgba(245, 241, 227, 0.35)';
      ctx.fillText('el / la · un / una · +s / +es', 36, 114);
      ctx.fillText('¡Hola! Bienvenidos al estudio', 36, 152);
    },
    anisotropy
  );
}

/**
 * Green chalkboard with soft white chalk tree-branch sketch matching the concept classroom.
 */
export function createChalkboardTreeTexture(anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#264438';
      ctx.fillRect(0, 0, w, h);

      // Soft chalk dust glow
      const grad = ctx.createRadialGradient(w * 0.45, h * 0.48, 25, w * 0.45, h * 0.48, 260);
      grad.addColorStop(0, 'rgba(246, 241, 224, 0.11)');
      grad.addColorStop(1, 'rgba(38, 68, 56, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft hand-drawn chalk branch & leaves on left half (matching concept art)
      ctx.strokeStyle = 'rgba(245, 241, 227, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(42, 168);
      ctx.quadraticCurveTo(118, 128, 215, 76);
      ctx.stroke();

      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(110, 134);
      ctx.quadraticCurveTo(132, 86, 152, 54);
      ctx.moveTo(155, 110);
      ctx.quadraticCurveTo(192, 116, 228, 132);
      ctx.stroke();

      // Chalk leaf ovals
      const leaves: Array<[number, number, number]> = [
        [102, 108, -0.5],
        [124, 82, -0.3],
        [146, 62, 0.2],
        [176, 86, -0.6],
        [204, 72, -0.2],
        [192, 124, 0.4],
        [222, 136, 0.7],
        [76, 146, -0.8],
      ];
      for (const [lx, ly, rot] of leaves) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle warm chalk title on right half
      ctx.fillStyle = 'rgba(245, 241, 227, 0.36)';
      ctx.font = '600 22px Georgia, serif';
      ctx.fillText('Español A1–A2', 292, 72);
      ctx.font = '16px Georgia, serif';
      ctx.fillStyle = 'rgba(245, 241, 227, 0.26)';
      ctx.fillText('el / la · un / una', 292, 108);
    },
    anisotropy
  );
}

/**
 * Crisp cream/parchment wooden plaque texture for monigote labels & Profesor Eduardo Soto nameplate.
 */
export function createWoodenPlaqueTexture(
  title: string,
  subtitle: string | undefined,
  anisotropy: number
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    96,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8eed9';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#a8845c';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (subtitle) {
        ctx.fillStyle = '#6c4d35';
        ctx.font = '600 22px Plus Jakarta Sans, sans-serif';
        ctx.fillText(subtitle, w / 2, h * 0.31);
        ctx.fillStyle = '#261b14';
        ctx.font = '700 28px Georgia, serif';
        ctx.fillText(title, w / 2, h * 0.68);
      } else {
        ctx.fillStyle = '#261b14';
        const fontSize = title.length > 10 ? 28 : 34;
        ctx.font = `700 ${fontSize}px Plus Jakarta Sans, sans-serif`;
        ctx.fillText(title, w / 2, h * 0.52);
      }
    },
    anisotropy
  );
}

export function createLabelCardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  anisotropy: number,
  iconType?: 'portrait' | 'map' | 'photo' | 'clock' | 'eagle' | 'aforo' | 'family' | 'newspaper' | 'stamps' | 'id'
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);

      // Border inset
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      if (iconType === 'portrait') {
        // Cozy stylized bust silhouette
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(w / 2, 102, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(w / 2, 178, 56, 42, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (iconType === 'map') {
        ctx.fillStyle = '#a7c8be';
        ctx.fillRect(20, 20, w - 40, h - 40);
        ctx.fillStyle = '#d9be8b';
        ctx.beginPath();
        ctx.ellipse(105, 110, 50, 38, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(175, 150, 34, 46, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9c523b';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(85, 115);
        ctx.lineTo(170, 145);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (iconType === 'photo') {
        ctx.fillStyle = '#f2c88b';
        ctx.fillRect(22, 22, w - 44, 120);
        ctx.fillStyle = '#e08b55';
        ctx.beginPath();
        ctx.arc(178, 66, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5a7d62';
        ctx.beginPath();
        ctx.moveTo(22, 180);
        ctx.lineTo(95, 100);
        ctx.lineTo(165, 155);
        ctx.lineTo(234, 115);
        ctx.lineTo(234, 210);
        ctx.lineTo(22, 210);
        ctx.closePath();
        ctx.fill();
      } else if (iconType === 'clock') {
        ctx.fillStyle = '#fbf6eb';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 104, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4e3729';
        ctx.lineWidth = 10;
        ctx.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(w / 2 + Math.cos(a) * 82, h / 2 + Math.sin(a) * 82);
          ctx.lineTo(w / 2 + Math.cos(a) * 94, h / 2 + Math.sin(a) * 94);
          ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
          ctx.stroke();
        }
        // Hands (4:10 cozy afternoon)
        ctx.strokeStyle = '#2d2018';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2 + 46, h / 2 + 28);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2 + 56, h / 2 - 42);
        ctx.stroke();
        return;
      } else if (iconType === 'eagle') {
        ctx.fillStyle = '#dce8ea';
        ctx.fillRect(18, 18, w - 36, h - 74);
        ctx.fillStyle = '#5c402c';
        // Stylized soaring eagle silhouette
        ctx.beginPath();
        ctx.moveTo(42, 105);
        ctx.quadraticCurveTo(95, 55, 128, 102);
        ctx.quadraticCurveTo(162, 55, 214, 105);
        ctx.quadraticCurveTo(162, 102, 128, 134);
        ctx.quadraticCurveTo(95, 102, 42, 105);
        ctx.fill();
      } else if (iconType === 'aforo') {
        ctx.fillStyle = '#2f4b3e';
        ctx.fillRect(18, 18, w - 36, h - 36);
        ctx.fillStyle = '#f8f2e4';
        ctx.textAlign = 'center';
        ctx.font = '700 54px Georgia, serif';
        ctx.fillText('~20', w / 2, 122);
        ctx.font = '600 24px sans-serif';
        ctx.fillText('PERSONAS', w / 2, 166);
        ctx.font = '500 18px sans-serif';
        ctx.fillStyle = '#d7c79e';
        ctx.fillText('AFORO APROX.', w / 2, 206);
        return;
      } else if (iconType === 'family') {
        ctx.strokeStyle = '#6c4d38';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(74, 72);
        ctx.lineTo(182, 72);
        ctx.moveTo(128, 72);
        ctx.lineTo(128, 148);
        ctx.moveTo(80, 148);
        ctx.lineTo(176, 148);
        ctx.stroke();
        const nodes = [
          [74, 72, '#c46a47'],
          [182, 72, '#5d8a66'],
          [80, 148, '#b8823c'],
          [176, 148, '#3f768c'],
        ] as const;
        for (const [nx, ny, col] of nodes) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(nx, ny, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (iconType === 'newspaper') {
        ctx.fillStyle = '#332922';
        ctx.font = '700 24px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('EL DIARIO', w / 2, 54);
        ctx.fillRect(28, 68, w - 56, 3);
        ctx.fillStyle = '#8b7b6c';
        ctx.fillRect(28, 86, 88, 64);
        ctx.fillStyle = '#4f433a';
        for (let y = 92; y < 216; y += 18) {
          const xStart = y < 160 ? 128 : 28;
          ctx.fillRect(xStart, y, w - xStart - 28, 7);
        }
        return;
      } else if (iconType === 'stamps') {
        const cols = ['#c46a47', '#3f768c', '#5d8a66', '#b8823c'];
        for (let i = 0; i < 4; i++) {
          const cx = 36 + (i % 2) * 102;
          const cy = 40 + Math.floor(i / 2) * 90;
          ctx.fillStyle = '#fff9ee';
          ctx.fillRect(cx - 4, cy - 4, 84, 68);
          ctx.fillStyle = cols[i];
          ctx.fillRect(cx, cy, 76, 60);
        }
        return;
      } else if (iconType === 'id') {
        ctx.fillStyle = '#3f768c';
        ctx.fillRect(20, 20, w - 40, 40);
        ctx.fillStyle = '#e7d8c1';
        ctx.fillRect(30, 80, 64, 82);
        ctx.fillStyle = '#4f433a';
        ctx.fillRect(110, 92, 104, 12);
        ctx.fillRect(110, 120, 82, 10);
        ctx.fillRect(110, 146, 94, 10);
      }

      if (title) {
        ctx.fillStyle = '#2a211b';
        ctx.textAlign = 'center';
        ctx.font = '700 26px Georgia, serif';
        ctx.fillText(title, w / 2, h - 44);
      }
      if (subtitle) {
        ctx.fillStyle = '#6c584c';
        ctx.textAlign = 'center';
        ctx.font = '600 17px sans-serif';
        ctx.fillText(subtitle, w / 2, h - 20);
      }
    },
    anisotropy
  );
}

export function createCozyPalette(anisotropy: number): CozyMaterialPalette {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const oakTex = trackTex(createWoodTexture('#b8875a', '#7c5331', anisotropy, 2));
  const walnutTex = trackTex(createWoodTexture('#6b4831', '#3f2718', anisotropy, 2));
  const floorTex = trackTex(createWoodTexture('#9c704c', '#69462b', anisotropy, 4));
  const plasterTex = trackTex(createPlasterTexture('#f1e6d2', '#c8b498', anisotropy));
  const chalkTex = trackTex(createChalkboardTexture(anisotropy));
  const chalkTreeTex = trackTex(createChalkboardTreeTexture(anisotropy));

  const palette: CozyMaterialPalette = {
    woodOak: trackMat(
      new THREE.MeshStandardMaterial({
        map: oakTex,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.04,
      })
    ),
    woodWalnut: trackMat(
      new THREE.MeshStandardMaterial({
        map: walnutTex,
        color: 0xffffff,
        roughness: 0.65,
        metalness: 0.06,
      })
    ),
    woodLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8b48a,
        roughness: 0.76,
        metalness: 0.03,
      })
    ),
    wallCream: trackMat(
      new THREE.MeshStandardMaterial({
        map: plasterTex,
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    wallSage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2ceb8,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    wallTerracotta: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc97b5d,
        roughness: 0.86,
        metalness: 0.02,
      })
    ),
    floorWood: trackMat(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.03,
      })
    ),
    chalkboardGreen: trackMat(
      new THREE.MeshStandardMaterial({
        map: chalkTex,
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    brass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd2a44c,
        roughness: 0.28,
        metalness: 0.82,
      })
    ),
    ceramicCream: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7efe1,
        roughness: 0.24,
        metalness: 0.05,
      })
    ),
    ceramicTerracotta: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb95f42,
        roughness: 0.74,
        metalness: 0.04,
      })
    ),
    fabricSage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c7d66,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    fabricNavy: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x354b66,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    fabricOchre: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd09343,
        roughness: 0.88,
        metalness: 0.0,
      })
    ),
    fabricCrimson: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa4463d,
        roughness: 0.85,
        metalness: 0.0,
      })
    ),
    skinWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe8bc96,
        roughness: 0.74,
        metalness: 0.0,
      })
    ),
    hairBrown: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4b3426,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    hairJetBlack: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x141416,
        roughness: 0.84,
        metalness: 0.02,
      })
    ),
    hairGray: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd0ccc6,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    hoodieCream: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeae3d5,
        roughness: 0.88,
        metalness: 0.0,
      })
    ),
    paperWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfaf3e3,
        roughness: 0.86,
        metalness: 0.0,
      })
    ),
    foliage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x587f52,
        roughness: 0.82,
        metalness: 0.0,
      })
    ),
    foliageLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x779e59,
        roughness: 0.78,
        metalness: 0.0,
      })
    ),
    glassSoft: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd7ebee,
        roughness: 0.14,
        metalness: 0.12,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    ),
    darkMetal: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3a3430,
        roughness: 0.36,
        metalness: 0.72,
      })
    ),
    lampGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff0c2,
        emissive: 0xffc66d,
        emissiveIntensity: 1.35,
        roughness: 0.3,
      })
    ),
    windowSun: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4ad,
        emissive: 0xffcf82,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    ),
    goldCoin: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe3b84c,
        roughness: 0.22,
        metalness: 0.88,
      })
    ),
    bottleGreen: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3f7b58,
        roughness: 0.18,
        metalness: 0.08,
      })
    ),
    pencilYellow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6b63e,
        roughness: 0.58,
        metalness: 0.02,
      })
    ),
    chalkboardTree: trackMat(
      new THREE.MeshStandardMaterial({
        map: chalkTreeTex,
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };

  return palette;
}
