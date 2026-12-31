import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { SceneId } from '../data/types';
import {
  createMonigote,
  createProfesorEduardoSoto,
  createWoodenFamilyTree,
  type AnimatedMonigoteHandle,
  type MonigoteRole,
  type ProfesorEduardoHandle,
  type ProfesorMood,
  type WoodenFamilyTreeHandle,
} from './characters';
import { CozyMaterialPalette, createCozyPalette, createLabelCardTexture } from './materials';
import {
  addContactShadow,
  createAnimalVitrine,
  createArticulatedDeskLamp,
  createBook,
  createBottle,
  createBrassLamp,
  createCardboardBoxes,
  createChalkboard,
  createClassroomBookshelf,
  createCoffeeMug,
  createCoinsStack,
  createCozyChair,
  createFlowerVase,
  createFramedArtwork,
  createGlassesProp,
  createOpenNotebook,
  createPencil,
  createPottedPlant,
  createRetroPhone,
  createRoomShell,
  createScissorsProp,
  createSugarBowl,
  createSunlitWindow,
  createTicketStack,
  createTieProp,
  createUmbrella,
  createWallClock,
  createWoodenDesk,
} from './props';

import {
  createAlienFigure,
  createClumsyRobotFigure,
  createConfettiBurstSystem,
  createCrownPenguinFigure,
  createDancingBookStack,
  createMiniTRexFigure,
  createPaperAirplane,
  createToyUfoFigure,
  createWindowVisitor,
  type ConfettiBurstHandle,
  type DancingBooksHandle,
  type PaperAirplaneHandle,
  type PlayfulToyHandle,
  type WindowVisitorHandle,
} from './playfulToys';

export type CameraFocus = 'professor' | 'exercise';

export type EasterEggId =
  | 'easter_prof_boop'
  | 'easter_mug'
  | 'easter_lamp'
  | 'easter_window'
  | 'easter_books';

export interface StageMonigoteSpec {
  role: MonigoteRole;
  plaque: string;
  objectId?: string;
}

export type ActivityStageConfig =
  | { kind: 'family_tree' }
  | { kind: 'professions'; figures: StageMonigoteSpec[] }
  | { kind: 'default' };

export interface ProjectedAnchor {
  objectId: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  visible: boolean;
}

interface InteractableEntry {
  objectId: string;
  label: string;
  group: THREE.Object3D;
  hitMesh: THREE.Mesh;
  anchorLocal: THREE.Vector3;
  baseEmissiveMap: Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>;
  dynamic?: boolean;
}

interface CameraPreset {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  bgHex: number;
  fogHex: number;
}

const CAMERA_PRESETS: Record<SceneId, CameraPreset> = {
  estudio_profesor: {
    position: new THREE.Vector3(0.35, 2.35, 4.35),
    lookAt: new THREE.Vector3(0.05, 1.48, -0.7),
    bgHex: 0x453528,
    fogHex: 0x453528,
  },
  galeria_personas: {
    // Framed to match concept art: full wooden family tree & monigotes fit cleanly between Top HUD and bottom-right dock
    position: new THREE.Vector3(-0.08, 2.32, 4.72),
    lookAt: new THREE.Vector3(0.16, 1.56, -0.58),
    bgHex: 0x4b3b2d,
    fogHex: 0x4b3b2d,
  },
  aula_objetos: {
    position: new THREE.Vector3(0.35, 2.8, 5.15),
    lookAt: new THREE.Vector3(0.0, 1.32, -0.9),
    bgHex: 0x3e352a,
    fogHex: 0x3e352a,
  },
  mesa_inventario: {
    position: new THREE.Vector3(0.0, 3.6, 3.55),
    lookAt: new THREE.Vector3(0.05, 0.98, -0.25),
    bgHex: 0x3f3124,
    fogHex: 0x3f3124,
  },
  taquilla_tienda: {
    position: new THREE.Vector3(0.12, 2.5, 4.5),
    lookAt: new THREE.Vector3(0.05, 1.42, -0.9),
    bgHex: 0x392e28,
    fogHex: 0x392e28,
  },
  cafeteria_charla: {
    position: new THREE.Vector3(0.25, 2.42, 4.18),
    lookAt: new THREE.Vector3(0.02, 1.32, -0.7),
    bgHex: 0x3d2c22,
    fogHex: 0x3d2c22,
  },
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Module-scope scratch vectors to avoid GC allocations in animation loop
const _projVec = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _hoverEmissive = new THREE.Color(0xffb84d);
const _focusEmissive = new THREE.Color(0xe8a547);
const _selectedEmissive = new THREE.Color(0x52c48c);

export interface SceneManagerCallbacks {
  onObjectClick?: (objectId: string) => void;
  onObjectHover?: (objectId: string | null) => void;
  onAnchorsUpdate?: (anchors: ProjectedAnchor[]) => void;
  onProfesorAnchorUpdate?: (anchor: ProjectedPoint) => void;
  onEasterEggTrigger?: (eggId: EasterEggId, variant?: 'dino' | 'ufo') => void;
  onContextLost?: (lost: boolean) => void;
}

export class CozySceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private palette: CozyMaterialPalette;
  private anisotropy: number;
  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();

  private sceneGroups = new Map<SceneId, THREE.Group>();
  private sceneInteractables = new Map<SceneId, InteractableEntry[]>();
  private sceneAnimatedMonigotes = new Map<SceneId, AnimatedMonigoteHandle[]>();
  private scenePlayfulToys = new Map<SceneId, PlayfulToyHandle[]>();
  private sceneEasterHitMeshes = new Map<SceneId, THREE.Mesh[]>();
  private currentSceneId: SceneId = 'estudio_profesor';

  // Persistent bottom-left Profesor Eduardo Soto avatar (active during lessons)
  private cornerProfesor: ProfesorEduardoHandle;
  private titleProfesor: ProfesorEduardoHandle | null = null;
  private lessonMode = false;

  // Dynamic stage inside galeria_personas (swaps between wooden family tree & profession monigotes)
  private galeriaStageRoot = new THREE.Group();
  private familyTreeHandle: WoodenFamilyTreeHandle | null = null;
  private dynamicMonigotes: AnimatedMonigoteHandle[] = [];
  private activeStageKey = '';

  // Playful classroom animation systems & easter egg props
  private confettiBurst!: ConfettiBurstHandle;
  private paperAirplane!: PaperAirplaneHandle;
  private windowVisitor: WindowVisitorHandle | null = null;
  private dancingBooks: DancingBooksHandle | null = null;
  private bookshelfPlush: PlayfulToyHandle | null = null;
  private lampLight: THREE.PointLight | null = null;
  private discoLampMeshes: THREE.MeshStandardMaterial[] = [];
  private discoTimer = 0;
  private lastEasterTriggerMs = 0;

  // Smooth cubic-eased camera choreography ('professor' <-> 'exercise')
  private cameraFocus: CameraFocus = 'exercise';
  private camStartPos = new THREE.Vector3();
  private camStartLook = new THREE.Vector3();
  private camCurrentPos = new THREE.Vector3();
  private camTargetPos = new THREE.Vector3();
  private camCurrentLook = new THREE.Vector3();
  private camTargetLook = new THREE.Vector3();
  private camLerpElapsed = 1;
  private camLerpDuration = 0.65;

  // Computed per-scene professor close-up camera targets
  private profClosePos = new THREE.Vector3();
  private profCloseLook = new THREE.Vector3();

  // Interactive selection / highlight state
  private hoveredObjectId: string | null = null;
  private activeTargetIds = new Set<string>();
  private selectedObjectId: string | null = null;
  private taggedObjectIds = new Set<string>();

  // Throttled anchor emission cache (avoid React setState spam at 60Hz)
  private lastAnchorSig = '';
  private lastProfAnchorSig = '';

  private callbacks: SceneManagerCallbacks;
  private resizeObserver: ResizeObserver;
  private frameId = 0;
  private disposed = false;
  private elapsedSec = 0;
  private lastFrameMs = 0;
  private lastRaycastMs = 0;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  constructor(container: HTMLElement, callbacks: SceneManagerCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    const initialPreset = CAMERA_PRESETS.estudio_profesor;
    this.scene.background = new THREE.Color(initialPreset.bgHex);
    this.scene.fog = new THREE.FogExp2(initialPreset.fogHex, 0.032);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 200);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    this.camCurrentPos.copy(initialPreset.position);
    this.camStartPos.copy(initialPreset.position);
    this.camTargetPos.copy(initialPreset.position);
    this.camCurrentLook.copy(initialPreset.lookAt);
    this.camStartLook.copy(initialPreset.lookAt);
    this.camTargetLook.copy(initialPreset.lookAt);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('data-testid', 'cozy-3d-canvas');
    container.appendChild(canvas);

    // Procedural RoomEnvironment for warm PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    // Warm sunlit afternoon studio lighting rig
    this.setupLighting();

    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.palette = createCozyPalette(this.anisotropy);

    // Build all 6 cozy diorama scenes
    this.buildEstudioProfesor(this.anisotropy);
    this.buildGaleriaPersonas(this.anisotropy);
    this.buildAulaObjetos(this.anisotropy);
    this.buildMesaInventario();
    this.buildTaquillaTienda(this.anisotropy);
    this.buildCafeteriaCharla(this.anisotropy);

    // Create persistent bottom-left Profesor Eduardo Soto tutor avatar
    this.cornerProfesor = createProfesorEduardoSoto(this.palette, this.anisotropy);
    this.cornerProfesor.group.visible = false;
    this.scene.add(this.cornerProfesor.group);

    // Pooled 3D low-poly confetti burst + gliding classroom paper airplane
    this.confettiBurst = createConfettiBurstSystem();
    this.scene.add(this.confettiBurst.group);
    this.paperAirplane = createPaperAirplane(this.palette);
    this.scene.add(this.paperAirplane.group);

    this.setScene('estudio_profesor', true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind pointer & context listeners
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Render first frame synchronously so canvas is immediately lit (zero dark flash)
    this.renderer.render(this.scene, this.camera);
    this.emitProjectedAnchors();

    // Start lightweight continuous animation loop (afterDraw-paced on Software WebGL!)
    this.lastFrameMs = performance.now();
    this.scheduleNextTick();
  }

  private setupLighting(): void {
    // Balanced warm cozy daylight hemisphere fill
    const hemi = new THREE.HemisphereLight(0xf6ead5, 0x8d6544, 0.78);
    hemi.position.set(0, 10, 0);
    this.scene.add(hemi);

    // Warm afternoon sun directional key light streaming from upper right window
    const sunKey = new THREE.DirectionalLight(0xffe1b5, 1.28);
    sunKey.position.set(5.2, 6.0, 4.4);
    sunKey.castShadow = !this.isSoftwareGl;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.near = 1;
    sunKey.shadow.camera.far = 22;
    const d = 6.5;
    sunKey.shadow.camera.left = -d;
    sunKey.shadow.camera.right = d;
    sunKey.shadow.camera.top = d;
    sunKey.shadow.camera.bottom = -d;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
    this.scene.add(sunKey);

    // Gentle front-left warm fill light preserving cream hoodie fold contrast
    const profFill = new THREE.DirectionalLight(0xffebd0, 0.36);
    profFill.position.set(-3.5, 3.2, 5.2);
    this.scene.add(profFill);

    // Cozy warm desk lamp point light (also powers disco easter-egg party colors!)
    this.lampLight = new THREE.PointLight(0xffc978, 1.75, 10, 1.7);
    this.lampLight.position.set(1.75, 2.25, 0.4);
    this.scene.add(this.lampLight);
  }

  private registerEasterEggHitbox(
    sceneId: SceneId,
    eggId: EasterEggId,
    parent: THREE.Object3D,
    size: [number, number, number],
    offset: [number, number, number]
  ): void {
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(size[0], size[1], size[2]),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(offset[0], offset[1], offset[2]);
    hit.userData.easterEggId = eggId;
    parent.add(hit);
    const list = this.sceneEasterHitMeshes.get(sceneId) ?? [];
    list.push(hit);
    this.sceneEasterHitMeshes.set(sceneId, list);
  }

  private registerInteractable(
    sceneId: SceneId,
    objectId: string,
    label: string,
    group: THREE.Object3D,
    hitSize: [number, number, number],
    hitOffset: [number, number, number] = [0, 0.25, 0],
    anchorOffset: [number, number, number] = [0, 0.45, 0],
    dynamic = false
  ): void {
    const baseEmissiveMap = new Map<
      THREE.MeshStandardMaterial,
      { color: THREE.Color; intensity: number }
    >();
    group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        const cloned = child.material.clone();
        child.material = cloned;
        baseEmissiveMap.set(cloned, {
          color: cloned.emissive.clone(),
          intensity: cloned.emissiveIntensity,
        });
      }
    });

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2]),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(hitOffset[0], hitOffset[1], hitOffset[2]);
    hitMesh.userData.objectId = objectId;
    group.add(hitMesh);

    const list = this.sceneInteractables.get(sceneId) ?? [];
    list.push({
      objectId,
      label,
      group,
      hitMesh,
      anchorLocal: new THREE.Vector3(anchorOffset[0], anchorOffset[1], anchorOffset[2]),
      baseEmissiveMap,
      dynamic,
    });
    this.sceneInteractables.set(sceneId, list);
  }

  // =========================================================================
  // 1. ESTUDIO PROFESOR (Menú & escena base)
  // =========================================================================
  private buildEstudioProfesor(anisotropy: number): void {
    const id: SceneId = 'estudio_profesor';
    const root = new THREE.Group();
    const p = this.palette;

    root.add(createRoomShell(p, p.wallCream));

    // Left cozy bookshelf
    const shelf = createClassroomBookshelf(p);
    shelf.position.set(-3.15, 0, -3.55);
    root.add(shelf);

    // Chalkboard centered on back wall
    const board = createChalkboard(p, 3.6, 1.85);
    board.position.set(0.05, 2.38, -3.95);
    root.add(board);
    this.registerInteractable(id, 'pizarra', 'pizarra', board, [3.7, 1.9, 0.3], [0, 0, 0], [0, 0.9, 0.2]);

    // Potted plant visible right of desk
    const plant = createPottedPlant(p);
    plant.scale.setScalar(1.3);
    plant.position.set(2.45, 0, -1.15);
    root.add(plant);

    // Title-screen hero Profesor Eduardo Soto seated behind desk (hidden during lessons when corner tutor is shown)
    this.titleProfesor = createProfesorEduardoSoto(p, anisotropy);
    this.titleProfesor.group.scale.setScalar(1.35);
    this.titleProfesor.group.position.set(0.45, 0.94, -1.05);
    root.add(this.titleProfesor.group);
    this.registerInteractable(
      id,
      'profesor',
      'Profesor Eduardo Soto',
      this.titleProfesor.group,
      [1.1, 1.6, 0.9],
      [0, 0.75, 0],
      [0, 1.6, 0]
    );

    // Study desk in front of professor
    const desk = createWoodenDesk(p, 3.6, 1.45, 0.96);
    desk.position.set(0.15, 0, -0.35);
    root.add(desk);

    // Warm articulated desk lamp
    const lamp = createArticulatedDeskLamp(p);
    lamp.position.set(1.42, 0.96, -0.5);
    lamp.rotation.y = -0.35;
    root.add(lamp);
    this.registerInteractable(id, 'lampara', 'lámpara', lamp, [0.55, 0.8, 0.55], [0, 0.38, 0], [0, 0.85, 0]);

    // Steaming coffee mug
    const mug = createCoffeeMug(p, p.ceramicTerracotta);
    mug.position.set(-0.95, 0.96, -0.1);
    root.add(mug);
    this.registerInteractable(id, 'taza', 'taza', mug, [0.32, 0.4, 0.32], [0, 0.16, 0], [0, 0.45, 0]);

    // Open notebook
    const notebook = createOpenNotebook(p);
    notebook.position.set(0.15, 0.96, -0.02);
    notebook.rotation.y = 0.08;
    root.add(notebook);
    this.registerInteractable(id, 'libreta', 'libreta', notebook, [0.75, 0.2, 0.55], [0, 0.08, 0], [0, 0.32, 0]);

    // Wall clock right side
    const clock = createWallClock(p, anisotropy);
    clock.position.set(2.95, 2.85, -3.95);
    root.add(clock);

    // Friendly mini alien & toy UFO keeping Profesor Soto company on the title screen
    const studioAlien = createAlienFigure(p);
    studioAlien.group.scale.setScalar(0.82);
    studioAlien.group.position.set(-1.38, 0.96, -0.58);
    studioAlien.group.rotation.y = 0.42;
    root.add(studioAlien.group);

    const studioUfo = createToyUfoFigure(p);
    studioUfo.group.scale.setScalar(0.75);
    studioUfo.group.position.set(1.02, 0.96, -0.82);
    root.add(studioUfo.group);
    this.scenePlayfulToys.set(id, [studioAlien, studioUfo]);

    // Also register studio lamp & mug as easter eggs
    this.registerEasterEggHitbox(id, 'easter_lamp', lamp, [0.65, 0.9, 0.65], [0, 0.42, 0]);
    this.registerEasterEggHitbox(id, 'easter_mug', mug, [0.42, 0.45, 0.42], [0, 0.16, 0]);

    this.sceneGroups.set(id, root);
    this.scene.add(root);
  }

  // =========================================================================
  // 2. GALERÍA PERSONAS -> AULA COZY CON MONIGOTES 3D Y ÁRBOL FAMILIAR (Unidad 1)
  //    (Adiós cuadros planos en la pared!)
  // =========================================================================
  private buildGaleriaPersonas(anisotropy: number): void {
    const id: SceneId = 'galeria_personas';
    const root = new THREE.Group();
    const p = this.palette;

    // Warm cream classroom shell matching concept image
    root.add(createRoomShell(p, p.wallCream, 9.8, 8.6, 5.4));

    // Left wooden bookshelf filled with books & potted plants + cute plush Mini T-Rex!
    const leftShelf = createClassroomBookshelf(p);
    leftShelf.position.set(-3.45, 0, -3.55);
    root.add(leftShelf);

    // Cute plush dinosaur sitting on top shelf nodding on every correct answer!
    this.bookshelfPlush = createMiniTRexFigure(p);
    this.bookshelfPlush.group.scale.setScalar(0.78);
    this.bookshelfPlush.group.position.set(-3.45, 2.95, -3.48);
    this.bookshelfPlush.group.rotation.y = 0.55;
    root.add(this.bookshelfPlush.group);

    // Center-back green chalkboard with soft white chalk tree-branch sketch (matching concept art!)
    const boardGroup = new THREE.Group();
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.1, 0.1), p.woodOak);
    boardGroup.add(boardFrame);
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.62, 1.88), p.chalkboardTree);
    boardFace.position.z = 0.056;
    boardGroup.add(boardFace);
    const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.08, 0.18), p.woodOak);
    chalkTray.position.set(0, -1.04, 0.09);
    boardGroup.add(chalkTray);
    boardGroup.position.set(-0.35, 2.68, -4.08);
    root.add(boardGroup);

    // Right background desk with articulated warm cream/wood lamp (DISCO EASTER EGG!)
    const backRightDesk = createWoodenDesk(p, 1.9, 0.95, 0.9);
    backRightDesk.position.set(2.35, 0, -3.25);
    root.add(backRightDesk);

    const artLamp = createArticulatedDeskLamp(p);
    artLamp.scale.setScalar(1.18);
    artLamp.position.set(2.45, 0.9, -3.25);
    artLamp.rotation.y = -0.25;
    // Clone shade/bulb material so disco colors pulse cleanly
    artLamp.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        if (child.material === p.lampGlow || child.material === p.ceramicCream) {
          const cloned = child.material.clone();
          child.material = cloned;
          this.discoLampMeshes.push(cloned);
        }
      }
    });
    root.add(artLamp);
    this.registerEasterEggHitbox(id, 'easter_lamp', artLamp, [0.9, 1.1, 0.9], [0, 0.48, 0]);

    // Dancing stack of colorful books & pencils on main classroom desk right side (EASTER EGG!)
    this.dancingBooks = createDancingBookStack(p);
    this.dancingBooks.group.position.set(2.12, 0.96, -0.82);
    this.dancingBooks.group.rotation.y = -0.35;
    root.add(this.dancingBooks.group);
    this.registerEasterEggHitbox(
      id,
      'easter_books',
      this.dancingBooks.group,
      [0.95, 0.65, 0.65],
      [0.1, 0.24, 0]
    );

    // Playful toy figures accenting classroom corners (Green Alien & Crowned Penguin)
    const shelfAlien = createAlienFigure(p);
    shelfAlien.group.scale.setScalar(0.68);
    shelfAlien.group.position.set(1.78, 0.9, -3.12);
    shelfAlien.group.rotation.y = -0.38;
    root.add(shelfAlien.group);

    const deskPenguin = createCrownPenguinFigure(p);
    deskPenguin.group.scale.setScalar(0.62);
    deskPenguin.group.position.set(-1.72, 0.96, -1.05);
    deskPenguin.group.rotation.y = 0.42;
    root.add(deskPenguin.group);
    this.scenePlayfulToys.set(id, [this.bookshelfPlush, shelfAlien, deskPenguin]);

    // Bright sunlit window on the right wall + Dino/UFO peeking easter egg + potted plant on sill
    const rightWindow = createSunlitWindow(p);
    rightWindow.scale.setScalar(1.12);
    rightWindow.position.set(4.72, 2.55, -2.55);
    rightWindow.rotation.y = -Math.PI / 2;
    root.add(rightWindow);
    this.registerEasterEggHitbox(id, 'easter_window', rightWindow, [2.4, 2.2, 0.85], [0, -0.05, 0.25]);

    this.windowVisitor = createWindowVisitor(p);
    this.windowVisitor.group.position.set(4.1, 2.25, -2.52);
    root.add(this.windowVisitor.group);

    const sillPlant = createPottedPlant(p);
    sillPlant.scale.setScalar(0.92);
    sillPlant.position.set(4.35, 1.38, -2.88);
    root.add(sillPlant);

    // Large light-oak foreground classroom desk holding the 3D Family Tree or Profession Monigotes
    const mainDesk = createWoodenDesk(p, 5.1, 2.05, 0.96);
    mainDesk.position.set(0.25, 0, -0.45);
    root.add(mainDesk);

    // Dynamic stage mount centered on desk surface
    this.galeriaStageRoot.position.set(0.22, 0.96, -0.58);
    root.add(this.galeriaStageRoot);

    // Pre-build reusable 3D Wooden Family Tree once (scaled cleanly to sit between Top HUD & dock)
    this.familyTreeHandle = createWoodenFamilyTree(p, anisotropy);
    this.familyTreeHandle.group.scale.setScalar(0.88);

    // Initialize default stage with profession monigotes
    this.setActivityStage({
      kind: 'professions',
      figures: [
        { role: 'cocinero', plaque: 'cocinero', objectId: 'retrato_cocinero' },
        { role: 'actriz', plaque: 'actriz', objectId: 'retrato_actriz' },
        { role: 'rey', plaque: 'rey', objectId: 'retrato_rey' },
      ],
    });

    this.sceneGroups.set(id, root);
    this.scene.add(root);
  }

  // =========================================================================
  // 3. AULA OBJETOS (Unidad 2)
  // =========================================================================
  private buildAulaObjetos(anisotropy: number): void {
    const id: SceneId = 'aula_objetos';
    const root = new THREE.Group();
    const p = this.palette;

    root.add(createRoomShell(p, p.wallCream, 9.6, 8.6, 5.4));

    const ventanaGroup = createSunlitWindow(p);
    ventanaGroup.scale.setScalar(0.74);
    ventanaGroup.position.set(-3.05, 2.7, -4.12);
    root.add(ventanaGroup);
    this.registerInteractable(id, 'ventana', 'ventana', ventanaGroup, [1.85, 1.7, 0.35], [0, 0, 0.05], [0, 0.92, 0.12]);

    const mapa = createFramedArtwork(p, anisotropy, 1.5, 1.05, 'Mapa', 'geografía', '#dcebe6', '#5d8a66', 'map');
    mapa.position.set(-1.1, 2.75, -4.12);
    root.add(mapa);
    this.registerInteractable(id, 'mapa', 'mapa', mapa, [1.65, 1.2, 0.25], [0, 0, 0.05], [0, 0.65, 0.1]);

    const foto = createFramedArtwork(p, anisotropy, 0.98, 0.92, 'Foto', 'recuerdo', '#f9efd8', '#c46a47', 'photo');
    foto.position.set(0.65, 2.75, -4.12);
    root.add(foto);
    this.registerInteractable(id, 'foto', 'foto', foto, [1.12, 1.08, 0.25], [0, 0, 0.05], [0, 0.58, 0.1]);

    const reloj = createWallClock(p, anisotropy);
    reloj.position.set(2.2, 2.85, -4.1);
    root.add(reloj);
    this.registerInteractable(id, 'reloj', 'reloj', reloj, [0.95, 0.95, 0.25], [0, 0, 0.05], [0, 0.56, 0.1]);

    const mesa = createWoodenDesk(p, 2.5, 1.35, 0.96);
    mesa.position.set(-0.55, 0, -0.55);
    root.add(mesa);
    this.registerInteractable(id, 'mesa', 'mesa', mesa, [2.5, 0.96, 1.35], [0, 0.48, 0], [-0.95, 0.72, 0.7]);

    const silla = createCozyChair(p);
    silla.position.set(-2.25, 0, 0.12);
    silla.rotation.y = 0.55;
    root.add(silla);
    this.registerInteractable(id, 'silla', 'silla', silla, [0.85, 1.25, 0.85], [0, 0.65, 0], [0, 1.32, 0]);

    const libro = createBook(p, p.fabricCrimson, 1.35);
    libro.position.set(-1.1, 0.96, -0.3);
    libro.rotation.y = 0.15;
    root.add(libro);
    this.registerInteractable(id, 'libro', 'libro', libro, [0.62, 0.25, 0.75], [0, 0.12, 0], [0, 0.38, 0]);

    const telefono = createRetroPhone(p);
    telefono.position.set(-0.15, 0.96, -0.35);
    telefono.rotation.y = -0.25;
    root.add(telefono);
    this.registerInteractable(id, 'telefono', 'teléfono', telefono, [0.55, 0.38, 0.45], [0, 0.16, 0], [0, 0.46, 0]);

    const lampara = createBrassLamp(p);
    lampara.position.set(0.38, 0.96, -0.78);
    root.add(lampara);
    this.registerInteractable(id, 'lampara', 'lámpara', lampara, [0.55, 0.78, 0.55], [0, 0.36, 0], [0, 0.84, 0]);

    const vitrina = createAnimalVitrine(p);
    vitrina.position.set(2.35, 0, -1.55);
    vitrina.rotation.y = -0.32;
    root.add(vitrina);
    this.registerInteractable(id, 'vitrina_animales', 'vitrina de animales', vitrina, [1.9, 1.8, 0.85], [0, 0.9, 0], [0, 1.92, 0]);

    // Fun kid-friendly low-poly figures decorating Unit 2 classroom (Crowned Penguin + Mini T-Rex + Clumsy Robot)
    const u2Dino = createMiniTRexFigure(p);
    u2Dino.group.scale.setScalar(0.92);
    u2Dino.group.position.set(2.0, 1.75, -1.45);
    u2Dino.group.rotation.y = -0.45;
    root.add(u2Dino.group);

    const u2Penguin = createCrownPenguinFigure(p);
    u2Penguin.group.scale.setScalar(0.85);
    u2Penguin.group.position.set(2.72, 1.75, -1.62);
    u2Penguin.group.rotation.y = -0.5;
    root.add(u2Penguin.group);

    const u2Robot = createClumsyRobotFigure(p);
    u2Robot.group.scale.setScalar(0.85);
    u2Robot.group.position.set(-1.55, 0.96, -0.82);
    u2Robot.group.rotation.y = 0.35;
    root.add(u2Robot.group);
    this.scenePlayfulToys.set(id, [u2Dino, u2Penguin, u2Robot]);

    // Easter egg hitboxes on non-active-target moments
    this.registerEasterEggHitbox(id, 'easter_lamp', lampara, [0.6, 0.82, 0.6], [0, 0.38, 0]);

    this.sceneGroups.set(id, root);
    this.scene.add(root);
  }

  // =========================================================================
  // 4. MESA INVENTARIO (Unidad 3)
  // =========================================================================
  private buildMesaInventario(): void {
    const id: SceneId = 'mesa_inventario';
    const root = new THREE.Group();
    const p = this.palette;

    root.add(createRoomShell(p, p.wallCream));

    const bigTable = createWoodenDesk(p, 4.1, 2.25, 0.96);
    bigTable.position.set(0, 0, -0.35);
    root.add(bigTable);

    const lamp = createBrassLamp(p);
    lamp.position.set(-1.55, 0.96, -0.95);
    root.add(lamp);
    this.registerInteractable(id, 'lampara_1', '1 lámpara', lamp, [0.55, 0.78, 0.55], [0, 0.38, 0], [0, 0.82, 0]);

    const bottles = new THREE.Group();
    const b1 = createBottle(p);
    b1.position.set(-0.14, 0, 0);
    const b2 = createBottle(p);
    b2.position.set(0.14, 0, -0.1);
    bottles.add(b1, b2);
    bottles.position.set(-0.65, 0.96, -0.85);
    root.add(bottles);
    this.registerInteractable(id, 'botellas_2', '2 botellas', bottles, [0.6, 0.6, 0.45], [0, 0.28, 0], [0, 0.68, 0]);

    const books = new THREE.Group();
    const bk1 = createBook(p, p.fabricNavy, 1.15);
    const bk2 = createBook(p, p.fabricCrimson, 1.1);
    bk2.position.set(0.03, 0.11, -0.02);
    bk2.rotation.y = 0.12;
    const bk3 = createBook(p, p.fabricSage, 1.05);
    bk3.position.set(-0.02, 0.21, 0.02);
    bk3.rotation.y = -0.14;
    books.add(bk1, bk2, bk3);
    books.position.set(0.45, 0.96, -0.78);
    root.add(books);
    this.registerInteractable(id, 'libros_3', '3 libros', books, [0.65, 0.45, 0.7], [0, 0.18, 0], [0, 0.54, 0]);

    const pencils = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const pc = createPencil(p);
      pc.position.set(0, 0.01, -0.16 + i * 0.11);
      pc.rotation.y = (i - 1.5) * 0.07;
      pencils.add(pc);
    }
    pencils.position.set(1.42, 0.96, -0.65);
    root.add(pencils);
    this.registerInteractable(id, 'lapices_4', '4 lápices', pencils, [0.62, 0.2, 0.58], [0, 0.08, 0], [0, 0.32, 0]);

    const gafas = createGlassesProp(p);
    gafas.scale.setScalar(1.35);
    gafas.position.set(-1.15, 0.96, 0.18);
    gafas.rotation.y = 0.3;
    root.add(gafas);
    this.registerInteractable(id, 'gafas', 'gafas', gafas, [0.62, 0.2, 0.45], [0, 0.08, 0], [0, 0.32, 0]);

    const tijeras = createScissorsProp(p);
    tijeras.scale.setScalar(1.45);
    tijeras.position.set(-0.05, 0.96, 0.22);
    tijeras.rotation.y = -0.35;
    root.add(tijeras);
    this.registerInteractable(id, 'tijeras', 'tijeras', tijeras, [0.65, 0.2, 0.45], [0, 0.08, 0], [0, 0.32, 0]);

    const monedas = createCoinsStack(p);
    monedas.scale.setScalar(1.45);
    monedas.position.set(1.05, 0.96, 0.22);
    root.add(monedas);
    this.registerInteractable(id, 'monedas', 'monedas', monedas, [0.55, 0.22, 0.45], [0, 0.09, 0], [0, 0.32, 0]);

    const sillas = new THREE.Group();
    const s1 = createCozyChair(p);
    s1.position.set(-2.55, 0, -0.35);
    s1.rotation.y = Math.PI / 2;
    const s2 = createCozyChair(p);
    s2.position.set(2.55, 0, -0.35);
    s2.rotation.y = -Math.PI / 2;
    sillas.add(s1, s2);
    root.add(sillas);
    this.registerInteractable(id, 'sillas_2', '2 sillas', sillas, [0.95, 1.2, 0.95], [2.55, 0.6, -0.35], [2.55, 1.35, -0.35]);

    // Playful Clumsy Robot & Toy UFO inspecting the inventory table!
    const u3Robot = createClumsyRobotFigure(p);
    u3Robot.group.scale.setScalar(1.05);
    u3Robot.group.position.set(-2.15, 0.96, -1.2);
    u3Robot.group.rotation.y = 0.52;
    root.add(u3Robot.group);

    const u3Ufo = createToyUfoFigure(p);
    u3Ufo.group.scale.setScalar(0.95);
    u3Ufo.group.position.set(2.1, 0.96, -1.15);
    root.add(u3Ufo.group);
    this.scenePlayfulToys.set(id, [u3Robot, u3Ufo]);
    this.registerEasterEggHitbox(id, 'easter_lamp', lamp, [0.6, 0.82, 0.6], [0, 0.38, 0]);

    this.sceneGroups.set(id, root);
    this.scene.add(root);
  }

  // =========================================================================
  // 5. TAQUILLA TIENDA (Unidad 4 — con monigote dependiente animado)
  // =========================================================================
  private buildTaquillaTienda(anisotropy: number): void {
    const id: SceneId = 'taquilla_tienda';
    const root = new THREE.Group();
    const p = this.palette;

    root.add(createRoomShell(p, p.wallTerracotta));

    const counter = new THREE.Group();
    const counterBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 1.15), p.woodWalnut);
    counterBody.position.y = 0.5;
    counter.add(counterBody);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 1.32), p.woodOak);
    counterTop.position.y = 1.05;
    counter.add(counterTop);
    addContactShadow(counter, 2.3, 0.72);
    counter.position.set(0, 0, -0.75);
    root.add(counter);

    // Animated 3D shopkeeper monigote behind counter
    const vendor = createMonigote('vendedor', p, anisotropy, { scale: 1.85, phaseOffset: 0.4 });
    vendor.group.position.set(-0.25, 0.58, -1.75);
    root.add(vendor.group);

    // Animated customer monigote + curious Green Alien browsing the shop!
    const customer = createMonigote('estudiante', p, anisotropy, { scale: 1.55, phaseOffset: 2.1 });
    customer.group.position.set(2.35, 0.0, -1.55);
    customer.group.rotation.y = -0.55;
    root.add(customer.group);
    this.sceneAnimatedMonigotes.set(id, [vendor, customer]);

    const shopAlien = createAlienFigure(p);
    shopAlien.group.scale.setScalar(1.25);
    shopAlien.group.position.set(1.25, 1.1, -0.95);
    shopAlien.group.rotation.y = -0.35;
    root.add(shopAlien.group);
    const shopUfo = createToyUfoFigure(p);
    shopUfo.group.scale.setScalar(0.85);
    shopUfo.group.position.set(-1.75, 1.1, -1.0);
    root.add(shopUfo.group);
    this.scenePlayfulToys.set(id, [shopAlien, shopUfo]);

    const cartel = createFramedArtwork(p, anisotropy, 1.18, 1.0, '', '', '#2f4b3e', '#d7c79e', 'aforo');
    cartel.position.set(-2.0, 2.7, -3.95);
    root.add(cartel);
    this.registerInteractable(id, 'cartel_aforo', 'cartel ~20 personas', cartel, [1.35, 1.15, 0.25], [0, 0, 0.05], [0, 0.65, 0.1]);

    const aguila = createFramedArtwork(p, anisotropy, 1.18, 1.0, 'Águila', 'fauna', '#dce8ea', '#5c402c', 'eagle');
    aguila.position.set(0.0, 2.7, -3.95);
    root.add(aguila);
    this.registerInteractable(id, 'cuadro_aguila', 'águila', aguila, [1.35, 1.15, 0.25], [0, 0, 0.05], [0, 0.65, 0.1]);

    const reloj = createWallClock(p, anisotropy);
    reloj.position.set(2.0, 2.75, -3.92);
    root.add(reloj);
    this.registerInteractable(id, 'reloj_tienda', 'reloj', reloj, [0.95, 0.95, 0.25], [0, 0, 0.05], [0, 0.56, 0.1]);

    const entradas = createTicketStack(p);
    entradas.scale.setScalar(1.3);
    entradas.position.set(-1.35, 1.1, -0.5);
    root.add(entradas);
    this.registerInteractable(id, 'entradas', 'entradas', entradas, [0.6, 0.22, 0.45], [0, 0.08, 0], [0, 0.36, 0]);

    const flores = createFlowerVase(p);
    flores.position.set(-0.45, 1.1, -0.62);
    root.add(flores);
    this.registerInteractable(id, 'flores', 'flores', flores, [0.48, 0.72, 0.48], [0, 0.34, 0], [0, 0.78, 0]);

    const libros = new THREE.Group();
    const l1 = createBook(p, p.fabricSage, 1.05);
    const l2 = createBook(p, p.fabricCrimson, 1.0);
    l2.position.set(0.02, 0.1, 0);
    l2.rotation.y = 0.18;
    libros.add(l1, l2);
    libros.position.set(0.5, 1.1, -0.55);
    root.add(libros);
    this.registerInteractable(id, 'libros_tienda', 'libros', libros, [0.58, 0.32, 0.65], [0, 0.14, 0], [0, 0.45, 0]);

    const cajas = createCardboardBoxes(p);
    cajas.position.set(1.5, 1.1, -0.62);
    root.add(cajas);
    this.registerInteractable(id, 'cajas', 'cajas', cajas, [0.65, 0.68, 0.55], [0, 0.32, 0], [0, 0.72, 0]);

    const paraguas = createUmbrella(p);
    paraguas.position.set(-2.35, 0.05, -0.35);
    paraguas.rotation.z = -0.18;
    root.add(paraguas);
    this.registerInteractable(id, 'paraguas', 'paraguas', paraguas, [0.85, 1.1, 0.85], [0, 0.55, 0], [0, 1.15, 0]);

    this.sceneGroups.set(id, root);
    this.scene.add(root);
  }

  // =========================================================================
  // 6. CAFETERÍA CHARLA (Unidad 5 — con monigotes de charla en la mesa)
  // =========================================================================
  private buildCafeteriaCharla(anisotropy: number): void {
    const id: SceneId = 'cafeteria_charla';
    const root = new THREE.Group();
    const p = this.palette;

    root.add(createRoomShell(p, p.wallSage));

    const table = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.1, 20), p.woodOak);
    top.position.y = 0.92;
    table.add(top);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.88, 12), p.woodWalnut);
    pedestal.position.y = 0.44;
    table.add(pedestal);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.07, 16), p.woodWalnut);
    foot.position.y = 0.035;
    table.add(foot);
    addContactShadow(table, 1.3, 1.3);
    table.position.set(0, 0, -0.35);
    root.add(table);

    // Animated companion monigotes seated across café table
    const companionA = createMonigote('amigo', p, anisotropy, { scale: 1.75, phaseOffset: 0.7 });
    companionA.group.position.set(-0.32, 0.52, -1.65);
    companionA.group.rotation.y = 0.18;
    root.add(companionA.group);

    const companionB = createMonigote('periodista', p, anisotropy, { scale: 1.72, phaseOffset: 2.3 });
    companionB.group.position.set(0.68, 0.52, -1.55);
    companionB.group.rotation.y = -0.32;
    root.add(companionB.group);
    this.sceneAnimatedMonigotes.set(id, [companionA, companionB]);

    // Kid-friendly Crowned Penguin & Mini T-Rex hanging out at the juice café!
    const cafePenguin = createCrownPenguinFigure(p);
    cafePenguin.group.scale.setScalar(0.92);
    cafePenguin.group.position.set(-1.42, 0.97, -0.78);
    cafePenguin.group.rotation.y = 0.45;
    root.add(cafePenguin.group);
    const cafeDino = createMiniTRexFigure(p);
    cafeDino.group.scale.setScalar(0.88);
    cafeDino.group.position.set(1.45, 0.97, -0.72);
    cafeDino.group.rotation.y = -0.5;
    root.add(cafeDino.group);
    this.scenePlayfulToys.set(id, [cafePenguin, cafeDino]);

    const menu = createChalkboard(p, 2.5, 1.45);
    menu.position.set(1.85, 2.6, -3.95);
    root.add(menu);

    const plant = createPottedPlant(p);
    plant.scale.setScalar(1.25);
    plant.position.set(-2.6, 0, -2.5);
    root.add(plant);

    const tazas = new THREE.Group();
    const c1 = createCoffeeMug(p, p.ceramicCream);
    c1.position.set(-0.22, 0, 0.08);
    const c2 = createCoffeeMug(p, p.ceramicTerracotta);
    c2.position.set(0.22, 0, -0.1);
    tazas.add(c1, c2);
    tazas.position.set(-0.55, 0.97, -0.5);
    root.add(tazas);
    this.registerInteractable(id, 'tazas_cafe', 'chocolate caliente', tazas, [0.75, 0.42, 0.5], [0, 0.18, 0], [0, 0.48, 0]);

    const azucar = createSugarBowl(p);
    azucar.position.set(0.05, 0.97, -0.78);
    root.add(azucar);
    this.registerInteractable(id, 'azucarero', 'azúcar', azucar, [0.34, 0.32, 0.34], [0, 0.14, 0], [0, 0.38, 0]);

    const jugo = createBottle(p);
    jugo.position.set(0.75, 0.97, -0.75);
    root.add(jugo);
    this.registerInteractable(id, 'jugo_espacial', 'jugo galáctico', jugo, [0.36, 0.58, 0.36], [0, 0.28, 0], [0, 0.65, 0]);

    const periodico = new THREE.Group();
    const newsTex = createLabelCardTexture('', '', '#f5ebd6', '#4f433a', anisotropy, 'newspaper');
    const newsMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.035, 0.42),
      new THREE.MeshStandardMaterial({ map: newsTex, color: 0xffffff, roughness: 0.85 })
    );
    newsMesh.position.y = 0.018;
    periodico.add(newsMesh);
    periodico.position.set(-0.72, 0.97, 0.15);
    periodico.rotation.y = 0.22;
    root.add(periodico);
    this.registerInteractable(id, 'periodico', 'periódico', periodico, [0.64, 0.2, 0.52], [0, 0.08, 0], [0, 0.3, 0]);

    const album = new THREE.Group();
    const stampTex = createLabelCardTexture('', '', '#efe3c8', '#7a5c8f', anisotropy, 'stamps');
    const albumMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.045, 0.44),
      new THREE.MeshStandardMaterial({ map: stampTex, color: 0xffffff, roughness: 0.72 })
    );
    albumMesh.position.y = 0.022;
    album.add(albumMesh);
    album.position.set(0.02, 0.97, 0.25);
    album.rotation.y = -0.08;
    root.add(album);
    this.registerInteractable(id, 'album_sellos', 'álbum de sellos', album, [0.68, 0.22, 0.55], [0, 0.08, 0], [0, 0.32, 0]);

    const corbata = createTieProp(p);
    corbata.position.set(0.68, 0.97, 0.02);
    corbata.rotation.y = -0.45;
    root.add(corbata);
    this.registerInteractable(id, 'corbata', 'corbata', corbata, [0.58, 0.18, 0.32], [0, 0.06, 0], [0, 0.28, 0]);

    const gafas = createGlassesProp(p);
    gafas.scale.setScalar(1.2);
    gafas.position.set(0.45, 0.97, 0.42);
    gafas.rotation.y = 0.4;
    root.add(gafas);
    this.registerInteractable(id, 'gafas_cafe', 'gafas', gafas, [0.52, 0.18, 0.36], [0, 0.06, 0], [0, 0.28, 0]);

    const tarjetas = new THREE.Group();
    const idTex = createLabelCardTexture('ID', '', '#f8f3e6', '#3f768c', anisotropy, 'id');
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.025, 0.24),
      new THREE.MeshStandardMaterial({ map: idTex, color: 0xffffff, roughness: 0.55 })
    );
    card.position.y = 0.015;
    tarjetas.add(card);
    tarjetas.position.set(-0.22, 0.97, -0.08);
    tarjetas.rotation.y = -0.18;
    root.add(tarjetas);
    this.registerInteractable(id, 'tarjetas_id', 'tarjetas ID', tarjetas, [0.46, 0.18, 0.34], [0, 0.06, 0], [0, 0.28, 0]);

    this.sceneGroups.set(id, root);
    this.scene.add(root);
  }

  /**
   * Swaps the 3D centerpiece on the galeria_personas desk between the Wooden Family Tree
   * and standing Profession Monigotes, triggering an elastic pop-in entrance!
   */
  public setActivityStage(stage: ActivityStageConfig): void {
    const key =
      stage.kind === 'professions'
        ? `prof:${stage.figures.map((f) => `${f.role}:${f.objectId ?? ''}`).join(',')}`
        : stage.kind;
    if (key === this.activeStageKey) return;
    this.activeStageKey = key;

    // Clear previous dynamic children & dynamic interactables
    while (this.galeriaStageRoot.children.length > 0) {
      this.galeriaStageRoot.remove(this.galeriaStageRoot.children[0]);
    }
    this.dynamicMonigotes = [];
    const existing = this.sceneInteractables.get('galeria_personas') ?? [];
    this.sceneInteractables.set(
      'galeria_personas',
      existing.filter((e) => !e.dynamic)
    );

    if (stage.kind === 'family_tree' && this.familyTreeHandle) {
      this.galeriaStageRoot.add(this.familyTreeHandle.group);
      this.familyTreeHandle.triggerPopIn();
      this.registerInteractable(
        'galeria_personas',
        'arbol_familiar',
        'árbol familiar',
        this.familyTreeHandle.group,
        [2.7, 2.1, 1.0],
        [0, 1.05, 0],
        [0, 2.2, 0.1],
        true
      );
    } else if (stage.kind === 'professions') {
      const figures = stage.figures.slice(0, 4);
      const count = Math.max(1, figures.length);

      // Warm oak stepped wooden display plinth on the desk
      const plinthWidth = Math.max(1.8, count * 0.92 + 0.45);
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(plinthWidth, 0.11, 0.84),
        this.palette.woodOak
      );
      plinth.position.y = 0.055;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      this.galeriaStageRoot.add(plinth);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(plinthWidth + 0.08, 0.045, 0.9),
        this.palette.woodWalnut
      );
      trim.position.y = 0.022;
      this.galeriaStageRoot.add(trim);

      const spacing = count === 1 ? 0 : count === 2 ? 1.05 : count === 3 ? 0.95 : 0.78;
      const startX = -((count - 1) * spacing) / 2;

      figures.forEach((spec, idx) => {
        const handle = createMonigote(spec.role, this.palette, this.anisotropy, {
          plaqueText: spec.plaque,
          scale: count <= 3 ? 1.38 : 1.18,
          phaseOffset: idx * 1.1,
          objectId: spec.objectId,
        });
        handle.group.position.set(startX + idx * spacing, 0.11, 0.02);
        handle.popIn();
        this.galeriaStageRoot.add(handle.group);
        this.dynamicMonigotes.push(handle);

        if (spec.objectId) {
          this.registerInteractable(
            'galeria_personas',
            spec.objectId,
            spec.plaque,
            handle.group,
            [0.68, 1.05, 0.55],
            [0, 0.48, 0.05],
            [0, 0.78, 0.05],
            true
          );
        }
      });
    }

    this.updateHighlights();
  }

  /**
   * Computes bottom-left world placement of Profesor Eduardo Soto + his close-up camera pose
   * cleanly aligned to the active scene's exercise camera frustum.
   */
  private alignCornerProfesorToPreset(preset: CameraPreset): void {
    _camForward.subVectors(preset.lookAt, preset.position).normalize();
    _camRight.crossVectors(_camForward, _worldUp).normalize();
    _camUp.crossVectors(_camRight, _camForward).normalize();

    const dist = 2.55;
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * dist;
    const refAspect = Math.max(1.38, Math.min(1.82, this.camera.aspect));
    const halfW = halfH * refAspect;

    // Position Profesor Eduardo Soto cleanly in bottom-left foreground corner with full nameplate visibility
    const profPos = new THREE.Vector3()
      .copy(preset.position)
      .addScaledVector(_camForward, dist)
      .addScaledVector(_camRight, -halfW * 0.67)
      .addScaledVector(_camUp, -halfH * 0.96);

    this.cornerProfesor.group.position.copy(profPos);
    this.cornerProfesor.group.scale.setScalar(0.88);

    // Orient Profesor Soto toward camera, turned slightly right toward the central diorama
    const yawToCam = Math.atan2(
      preset.position.x - profPos.x,
      preset.position.z - profPos.z
    );
    this.cornerProfesor.group.rotation.set(0, yawToCam + 0.22, 0);

    // Compute smooth close-up camera framing Profesor Soto ('focus: professor')
    this.profCloseLook
      .copy(profPos)
      .add(new THREE.Vector3(0.06, 0.54, 0.02));
    this.profClosePos
      .copy(profPos)
      .addScaledVector(_camForward, -1.42)
      .addScaledVector(_camRight, 0.22)
      .addScaledVector(_camUp, 0.62);
  }

  public setLessonMode(active: boolean): void {
    this.lessonMode = active;
    this.cornerProfesor.group.visible = active;
    if (this.titleProfesor) {
      this.titleProfesor.group.visible = !active;
    }
    this.lastProfAnchorSig = '';
  }

  public setProfesorMood(mood: ProfesorMood): void {
    this.cornerProfesor.setMood(mood);
    this.titleProfesor?.setMood(mood);
  }

  public triggerCorrectReaction(): void {
    this.cornerProfesor.setMood('correct');
    // Launch low-poly 3D confetti burst at the diorama centerpiece!
    const preset = CAMERA_PRESETS[this.currentSceneId];
    this.confettiBurst.trigger(preset.lookAt);

    if (this.currentSceneId === 'galeria_personas') {
      if (this.activeStageKey === 'family_tree') {
        this.familyTreeHandle?.triggerCelebrate();
      } else {
        this.dynamicMonigotes.forEach((m) => m.celebrateSpin());
      }
    } else {
      const anims = this.sceneAnimatedMonigotes.get(this.currentSceneId) ?? [];
      anims.forEach((m) => m.celebrateSpin());
    }
    const toys = this.scenePlayfulToys.get(this.currentSceneId) ?? [];
    toys.forEach((t) => t.celebrateSpin());
  }

  public triggerWrongReaction(): void {
    this.cornerProfesor.setMood('incorrect');
    if (this.currentSceneId === 'galeria_personas') {
      if (this.activeStageKey === 'family_tree') {
        this.familyTreeHandle?.triggerConfused();
      } else {
        this.dynamicMonigotes.forEach((m) => m.confusedWobble());
      }
    } else {
      const anims = this.sceneAnimatedMonigotes.get(this.currentSceneId) ?? [];
      anims.forEach((m) => m.confusedWobble());
    }
    const toys = this.scenePlayfulToys.get(this.currentSceneId) ?? [];
    toys.forEach((t) => t.confusedWobble());
  }

  public triggerMonigoteHop(objectId: string): void {
    const match = this.dynamicMonigotes.find((m) => m.objectId === objectId);
    match?.hop();
  }

  /**
   * Triggers a playful classroom 3D easter egg with ~1.8s cooldown (never affects active exercise!).
   */
  public triggerEasterEgg(eggId: EasterEggId): boolean {
    const now = performance.now();
    if (now - this.lastEasterTriggerMs < 1800) {
      return false;
    }
    this.lastEasterTriggerMs = now;

    let variant: 'dino' | 'ufo' | undefined;
    if (eggId === 'easter_prof_boop') {
      this.cornerProfesor.triggerBoop();
      this.titleProfesor?.triggerBoop();
    } else if (eggId === 'easter_mug') {
      this.cornerProfesor.triggerMugFall();
      this.titleProfesor?.triggerMugFall();
    } else if (eggId === 'easter_lamp') {
      this.discoTimer = 2.05;
    } else if (eggId === 'easter_window') {
      variant = this.windowVisitor?.triggerPeek() ?? 'dino';
    } else if (eggId === 'easter_books') {
      this.dancingBooks?.triggerDance();
    }

    this.callbacks.onEasterEggTrigger?.(eggId, variant);
    return true;
  }

  /**
   * Smoothly animates camera between 'professor' (close-up on Prof. Eduardo Soto)
   * and 'exercise' (pulled back framing the diorama / 3D family tree).
   */
  public setCameraFocus(focus: CameraFocus, immediate = false): void {
    this.cameraFocus = focus;
    const preset = CAMERA_PRESETS[this.currentSceneId];
    this.alignCornerProfesorToPreset(preset);

    const destPos =
      focus === 'professor' && this.lessonMode ? this.profClosePos : preset.position;
    const destLook =
      focus === 'professor' && this.lessonMode ? this.profCloseLook : preset.lookAt;

    if (immediate) {
      this.camStartPos.copy(destPos);
      this.camCurrentPos.copy(destPos);
      this.camTargetPos.copy(destPos);
      this.camStartLook.copy(destLook);
      this.camCurrentLook.copy(destLook);
      this.camTargetLook.copy(destLook);
      this.camLerpElapsed = this.camLerpDuration;
      this.camera.position.copy(destPos);
      this.camera.lookAt(destLook);
    } else {
      this.camStartPos.copy(this.camCurrentPos);
      this.camStartLook.copy(this.camCurrentLook);
      this.camTargetPos.copy(destPos);
      this.camTargetLook.copy(destLook);
      this.camLerpElapsed = 0;
    }
  }

  public setScene(sceneId: SceneId, immediate = false): void {
    this.currentSceneId = sceneId;
    for (const [id, group] of this.sceneGroups.entries()) {
      group.visible = id === sceneId;
    }

    const preset = CAMERA_PRESETS[sceneId];
    this.scene.background = new THREE.Color(preset.bgHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(preset.fogHex);
    }

    this.alignCornerProfesorToPreset(preset);
    this.setCameraFocus(this.cameraFocus, immediate);

    this.hoveredObjectId = null;
    this.lastAnchorSig = '';
    this.lastProfAnchorSig = '';
    this.updateHighlights();
  }

  public setInteractionHighlights(
    targetIds: string[],
    selectedId: string | null,
    taggedIds: string[]
  ): void {
    this.activeTargetIds = new Set(targetIds);
    this.selectedObjectId = selectedId;
    this.taggedObjectIds = new Set(taggedIds);
    this.lastAnchorSig = '';
    this.updateHighlights();
  }

  private updateHighlights(): void {
    const entries = this.sceneInteractables.get(this.currentSceneId) ?? [];
    for (const entry of entries) {
      const isHovered = this.hoveredObjectId === entry.objectId;
      const isSelected = this.selectedObjectId === entry.objectId;
      const isTagged = this.taggedObjectIds.has(entry.objectId);
      const isTarget = this.activeTargetIds.has(entry.objectId);

      for (const [mat, base] of entry.baseEmissiveMap.entries()) {
        if (isSelected) {
          mat.emissive.copy(_hoverEmissive);
          mat.emissiveIntensity = 0.48;
        } else if (isHovered && (isTarget || this.activeTargetIds.size === 0)) {
          mat.emissive.copy(_hoverEmissive);
          mat.emissiveIntensity = 0.34;
        } else if (isTagged) {
          mat.emissive.copy(_selectedEmissive);
          mat.emissiveIntensity = 0.28;
        } else if (isTarget) {
          mat.emissive.copy(_focusEmissive);
          mat.emissiveIntensity = 0.14;
        } else {
          mat.emissive.copy(base.color);
          mat.emissiveIntensity = base.intensity;
        }
      }
    }
  }

  private emitProjectedAnchors(): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.camera.updateMatrixWorld();

    // 1. Project interactive target anchors
    if (this.callbacks.onAnchorsUpdate) {
      const entries = this.sceneInteractables.get(this.currentSceneId) ?? [];
      const projected: ProjectedAnchor[] = [];
      let sig = '';
      for (const entry of entries) {
        if (!this.activeTargetIds.has(entry.objectId)) continue;
        _projVec.copy(entry.anchorLocal);
        entry.group.localToWorld(_projVec);
        _projVec.project(this.camera);

        const inFrustum = _projVec.z >= -1 && _projVec.z <= 1;
        const x = ((_projVec.x + 1) / 2) * rect.width;
        const y = ((-_projVec.y + 1) / 2) * rect.height;
        const visible =
          inFrustum && x >= 12 && x <= rect.width - 12 && y >= 12 && y <= rect.height - 12;

        projected.push({ objectId: entry.objectId, label: entry.label, x, y, visible });
        sig += `${entry.objectId}:${Math.round(x / 3)},${Math.round(y / 3)},${visible ? 1 : 0};`;
      }
      if (sig !== this.lastAnchorSig) {
        this.lastAnchorSig = sig;
        this.callbacks.onAnchorsUpdate(projected);
      }
    }

    // 2. Project Profesor Eduardo Soto speech-bubble anchor
    if (this.callbacks.onProfesorAnchorUpdate) {
      if (!this.lessonMode) {
        if (this.lastProfAnchorSig !== 'hidden') {
          this.lastProfAnchorSig = 'hidden';
          this.callbacks.onProfesorAnchorUpdate({ x: 0, y: 0, visible: false });
        }
      } else {
        _projVec.copy(this.cornerProfesor.speechAnchorLocal);
        this.cornerProfesor.group.localToWorld(_projVec);
        _projVec.project(this.camera);
        const x = ((_projVec.x + 1) / 2) * rect.width;
        const y = ((-_projVec.y + 1) / 2) * rect.height;
        const visible = _projVec.z >= -1 && _projVec.z <= 1;
        const sig = `${Math.round(x / 4)},${Math.round(y / 4)},${visible ? 1 : 0}`;
        if (sig !== this.lastProfAnchorSig) {
          this.lastProfAnchorSig = sig;
          this.callbacks.onProfesorAnchorUpdate({ x, y, visible });
          this.exportEasterCoordsToDom(rect);
        }
      }
    }
  }

  /**
   * Projects key playful easter-egg hit centers to body dataset for deterministic inspection
   * (zero visual UI; real pointerdown raycasting still runs through Three.js).
   */
  private exportEasterCoordsToDom(rect: DOMRect): void {
    const coords: Record<string, { x: number; y: number }> = {};
    const projectMesh = (key: string, mesh: THREE.Object3D | null | undefined) => {
      if (!mesh) return;
      mesh.updateWorldMatrix(true, false);
      _projVec.set(0, 0, 0);
      mesh.localToWorld(_projVec);
      _projVec.project(this.camera);
      if (_projVec.z >= -1 && _projVec.z <= 1) {
        coords[key] = {
          x: Math.round(rect.left + ((_projVec.x + 1) / 2) * rect.width),
          y: Math.round(rect.top + ((-_projVec.y + 1) / 2) * rect.height),
        };
      }
    };

    if (this.lessonMode) {
      projectMesh('easter_prof_boop', this.cornerProfesor.headHitMesh);
      projectMesh('easter_mug', this.cornerProfesor.mugHitMesh);
    } else if (this.titleProfesor) {
      projectMesh('easter_prof_boop', this.titleProfesor.headHitMesh);
      projectMesh('easter_mug', this.titleProfesor.mugHitMesh);
    }

    const sceneEggs = this.sceneEasterHitMeshes.get(this.currentSceneId) ?? [];
    for (const m of sceneEggs) {
      const id = m.userData.easterEggId as string | undefined;
      if (id && !coords[id]) {
        projectMesh(id, m);
      }
    }

    document.body.dataset.easterCoords = JSON.stringify(coords);
  }

  private getActiveEasterHitMeshes(): THREE.Mesh[] {
    const list: THREE.Mesh[] = [];
    if (this.lessonMode) {
      list.push(this.cornerProfesor.headHitMesh, this.cornerProfesor.mugHitMesh);
    } else if (this.currentSceneId === 'estudio_profesor' && this.titleProfesor) {
      list.push(this.titleProfesor.headHitMesh, this.titleProfesor.mugHitMesh);
    }
    const sceneEggs = this.sceneEasterHitMeshes.get(this.currentSceneId);
    if (sceneEggs) {
      list.push(...sceneEggs);
    }
    return list;
  }

  private raycastHit(
    clientX: number,
    clientY: number
  ): { objectId: string | null; easterEggId: EasterEggId | null } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { objectId: null, easterEggId: null };
    }

    _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_mouseNdc, this.camera);

    // 1. Always check active exercise targets FIRST so easter eggs never interfere with answers
    const entries = this.sceneInteractables.get(this.currentSceneId) ?? [];
    const activeTargetMeshes = entries
      .filter((e) => this.activeTargetIds.has(e.objectId))
      .map((e) => e.hitMesh);
    if (activeTargetMeshes.length) {
      const targetHits = this.raycaster.intersectObjects(activeTargetMeshes, false);
      if (targetHits.length) {
        return {
          objectId: (targetHits[0].object.userData.objectId as string) ?? null,
          easterEggId: null,
        };
      }
    }

    // 2. Check playful classroom easter eggs (Prof Soto forehead boop, mug, lamp, window, books)
    const eggMeshes = this.getActiveEasterHitMeshes();
    if (eggMeshes.length) {
      const eggHits = this.raycaster.intersectObjects(eggMeshes, false);
      if (eggHits.length) {
        const eggId = eggHits[0].object.userData.easterEggId as EasterEggId | undefined;
        if (eggId) {
          return { objectId: null, easterEggId: eggId };
        }
      }
    }

    // 3. Fallback to any other scene interactable
    if (entries.length) {
      const hits = this.raycaster.intersectObjects(
        entries.map((e) => e.hitMesh),
        false
      );
      if (hits.length) {
        return {
          objectId: (hits[0].object.userData.objectId as string) ?? null,
          easterEggId: null,
        };
      }
    }

    return { objectId: null, easterEggId: null };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 40) return;
    this.lastRaycastMs = now;

    const { objectId, easterEggId } = this.raycastHit(e.clientX, e.clientY);
    const clickable =
      easterEggId !== null ||
      (objectId !== null &&
        (this.activeTargetIds.size === 0 || this.activeTargetIds.has(objectId)));
    this.renderer.domElement.style.cursor = clickable ? 'pointer' : 'default';

    if (objectId !== this.hoveredObjectId) {
      this.hoveredObjectId = objectId;
      this.updateHighlights();
      this.callbacks.onObjectHover?.(objectId);
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    const { objectId, easterEggId } = this.raycastHit(e.clientX, e.clientY);
    if (objectId) {
      this.triggerMonigoteHop(objectId);
      this.callbacks.onObjectClick?.(objectId);
      return;
    }
    if (easterEggId) {
      this.triggerEasterEgg(easterEggId);
    }
  };

  private handlePointerLeave = (): void => {
    if (this.hoveredObjectId !== null) {
      this.hoveredObjectId = null;
      this.renderer.domElement.style.cursor = 'default';
      this.updateHighlights();
      this.callbacks.onObjectHover?.(null);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost?.(false);
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 200);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    const preset = CAMERA_PRESETS[this.currentSceneId];
    this.alignCornerProfesorToPreset(preset);
    if (this.camLerpElapsed >= this.camLerpDuration) {
      this.setCameraFocus(this.cameraFocus, true);
    }
    this.lastAnchorSig = '';
    this.lastProfAnchorSig = '';
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    if (this.disposed) return;

    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;

    // On mobile / background tab, skip heavy work when hidden
    if (document.hidden) {
      this.frameId = window.setTimeout(() => this.scheduleNextTick(), 250);
      return;
    }

    const animDt = Math.min(rawDt, 0.05);
    const camDt = this.isSoftwareGl ? Math.min(rawDt, 0.22) : animDt;
    this.elapsedSec += animDt;

    // 1. Update smooth 0.65s cubic-eased camera choreography
    if (this.camLerpElapsed < this.camLerpDuration) {
      this.camLerpElapsed = Math.min(this.camLerpDuration, this.camLerpElapsed + camDt);
      const t = easeInOutCubic(this.camLerpElapsed / this.camLerpDuration);
      this.camCurrentPos.lerpVectors(this.camStartPos, this.camTargetPos, t);
      this.camCurrentLook.lerpVectors(this.camStartLook, this.camTargetLook, t);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    }

    // 2. Update lightweight procedural character animations
    if (this.lessonMode) {
      this.cornerProfesor.update(animDt, this.elapsedSec);
    } else if (this.currentSceneId === 'estudio_profesor' && this.titleProfesor) {
      this.titleProfesor.update(animDt, this.elapsedSec);
    }

    if (this.currentSceneId === 'galeria_personas') {
      if (this.activeStageKey === 'family_tree') {
        this.familyTreeHandle?.update(animDt, this.elapsedSec);
      } else {
        for (const m of this.dynamicMonigotes) {
          m.update(animDt, this.elapsedSec);
        }
      }
    } else {
      const anims = this.sceneAnimatedMonigotes.get(this.currentSceneId);
      if (anims) {
        for (const m of anims) {
          m.update(animDt, this.elapsedSec);
        }
      }
    }

    // 2b. Update playful toys, 3D confetti, gliding paper airplane & easter egg props
    const activeToys = this.scenePlayfulToys.get(this.currentSceneId);
    if (activeToys) {
      for (const toy of activeToys) {
        toy.update(animDt, this.elapsedSec);
      }
    }
    this.confettiBurst.update(animDt);
    this.paperAirplane.update(animDt, this.elapsedSec);
    if (this.currentSceneId === 'galeria_personas') {
      this.windowVisitor?.update(animDt, this.elapsedSec);
      this.dancingBooks?.update(animDt);
    }

    // Disco party lamp color cycling for ~2s when easter_lamp is clicked!
    if (this.discoTimer > 0 && this.lampLight) {
      this.discoTimer = Math.max(0, this.discoTimer - animDt);
      if (this.discoTimer > 0) {
        const hue = (this.elapsedSec * 1.9) % 1;
        this.lampLight.color.setHSL(hue, 0.95, 0.6);
        this.lampLight.intensity = 3.2;
        for (const mat of this.discoLampMeshes) {
          mat.emissive.setHSL(hue, 0.95, 0.55);
          mat.emissiveIntensity = 1.4;
        }
      } else {
        this.lampLight.color.setHex(0xffc978);
        this.lampLight.intensity = 1.75;
        for (const mat of this.discoLampMeshes) {
          mat.emissive.setHex(0xffe0a8);
          mat.emissiveIntensity = mat.color.getHex() === 0xfff5db ? 0.95 : 0;
        }
      }
    }

    // 3. Render & project screen anchors
    this.renderer.render(this.scene, this.camera);
    this.emitProjectedAnchors();

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.scheduleNextTick());
    } else {
      this.scheduleNextTick();
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    this.palette.dispose();
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
