export type SceneId =
  | 'estudio_profesor'
  | 'galeria_personas'
  | 'aula_objetos'
  | 'mesa_inventario'
  | 'taquilla_tienda'
  | 'cafeteria_charla';

export type ExerciseBlock = 'practice' | 'exceptions' | 'final';

export type MechanicType =
  | 'scene_click_tag'
  | 'tray_sort'
  | 'word_transform'
  | 'spot_the_error'
  | 'diorama_count'
  | 'roleplay_dialogue';

export interface TheoryBullet {
  es: string;
  en: string;
  examples?: string[];
}

export interface TheorySlide {
  id: string;
  titleEs: string;
  titleEn: string;
  /** Exact text read automatically by TTS on entry (explanation only) */
  spokenEs: string;
  bullets: TheoryBullet[];
  attentionEs?: string;
  attentionEn?: string;
  sceneId: SceneId;
}

export interface BaseExercise {
  id: string;
  unitId: number;
  block: ExerciseBlock;
  mechanic: MechanicType;
  sceneId: SceneId;
  /** Main instruction read aloud by TTS */
  promptEs: string;
  promptEn: string;
  /** Optional "¡ATENCIÓN!" reminder (read aloud by TTS if present & not final block) */
  attentionEs?: string;
  attentionEn?: string;
  /** Explanation shown after answering */
  explanationEs: string;
  explanationEn: string;
  /** Whether hints/attention are hidden (true for Block 4 final test) */
  isFinalTest?: boolean;
}

export interface SceneTagTarget {
  /** Matches interactive object id in the 3D scene */
  objectId: string;
  labelEs: string;
  labelEn: string;
  correctTag: string;
}

export interface SceneClickTagExercise extends BaseExercise {
  mechanic: 'scene_click_tag';
  tags: string[];
  targets: SceneTagTarget[];
}

export interface TrayDefinition {
  id: string;
  labelEs: string;
  labelEn: string;
}

export interface TraySortItem {
  id: string;
  textEs: string;
  hintEn?: string;
  correctTrayId: string;
}

export interface TraySortExercise extends BaseExercise {
  mechanic: 'tray_sort';
  trays: TrayDefinition[];
  items: TraySortItem[];
}

export interface WordTransformExercise extends BaseExercise {
  mechanic: 'word_transform';
  sourceLabelEs: string;
  sourceLabelEn: string;
  sourceWord: string;
  targetDirectionEs: string;
  targetDirectionEn: string;
  /** Primary canonical answer (with accents) */
  acceptedAnswers: string[];
  /** Optional helper word-chip suggestions to compose or click */
  tileHints?: string[];
}

export interface SpotTheErrorExercise extends BaseExercise {
  mechanic: 'spot_the_error';
  tokens: string[];
  errorIndex: number;
  correctionOptions: string[];
  correctReplacement: string;
}

export interface DioramaCountSlot {
  labelEs: string;
  labelEn: string;
  options: string[];
  correctOption: string;
}

export interface DioramaCountExercise extends BaseExercise {
  mechanic: 'diorama_count';
  /** Highlighted object IDs in the 3D scene to look at */
  focusObjectIds: string[];
  contextEs: string;
  contextEn: string;
  slots: DioramaCountSlot[];
}

export interface DialogueBlank {
  id: string;
  options: string[];
  correctOption: string;
}

export interface DialogueLine {
  speaker: 'profesor' | 'estudiante' | 'vendedor' | 'amigo';
  speakerName: string;
  /** Text with optional {0}, {1} placeholders for blanks */
  textEs: string;
  textEn: string;
}

export interface RoleplayDialogueExercise extends BaseExercise {
  mechanic: 'roleplay_dialogue';
  lines: DialogueLine[];
  blanks: DialogueBlank[];
}

export type Exercise =
  | SceneClickTagExercise
  | TraySortExercise
  | WordTransformExercise
  | SpotTheErrorExercise
  | DioramaCountExercise
  | RoleplayDialogueExercise;

export interface UnitData {
  id: number;
  code: string;
  titleEs: string;
  subtitleEs: string;
  subtitleEn: string;
  primarySceneId: SceneId;
  accentColor: string;
  theorySlides: TheorySlide[];
  exercises: Exercise[];
}

export interface UnitManifestItem {
  id: number;
  number: number;
  code: string;
  titleEs: string;
  subtitleEs: string;
  subtitleEn: string;
  sceneId: SceneId;
  accentColor: string;
  exerciseCount: number;
  file: string;
}

export interface CurriculumManifest {
  version: number;
  units: UnitManifestItem[];
}

export interface UnitProgress {
  completedIds: string[];
  bestScore: number;
  stars: number; // 0..3
  completedAt?: string;
}

export interface PlayerSaveData {
  version: number;
  totalScore: number;
  streak: number;
  bestStreak: number;
  currentUnitId: number;
  englishSubtitles: boolean;
  voiceMuted: boolean;
  preferredVoiceURI?: string;
  units: Record<number, UnitProgress>;
}
