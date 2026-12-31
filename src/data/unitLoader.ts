import type {
  CurriculumManifest,
  UnitData,
  UnitManifestItem,
} from './types';

export type FetchLike = (input: string) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

let manifestCache: CurriculumManifest | null = null;
let manifestInFlight: Promise<CurriculumManifest> | null = null;

const unitCache = new Map<number, UnitData>();
const unitInFlight = new Map<number, Promise<UnitData>>();

function getBaseUrl(): string {
  try {
    const meta = import.meta as unknown as { env?: { BASE_URL?: string } };
    const base = meta?.env?.BASE_URL ?? '/';
    return base.endsWith('/') ? base : `${base}/`;
  } catch {
    return '/';
  }
}

function resolveFetch(customFetch?: FetchLike): FetchLike {
  if (customFetch) return customFetch;
  return (url: string) => window.fetch(url);
}

/**
 * Builds the default unit filename for a numeric unit id (e.g. 6 -> "unit-006.json").
 */
export function buildDefaultUnitFilename(unitId: number): string {
  return `unit-${String(unitId).padStart(3, '0')}.json`;
}

/**
 * Fetches and caches `public/data/manifest.json` so the app opens instantly
 * with only lightweight metadata (scaling cleanly to 100+ units).
 */
export async function fetchManifest(
  customFetch?: FetchLike
): Promise<CurriculumManifest> {
  if (!customFetch && manifestCache) {
    return manifestCache;
  }
  if (!customFetch && manifestInFlight) {
    return manifestInFlight;
  }

  const doFetch = resolveFetch(customFetch);
  const url = `${getBaseUrl()}data/manifest.json`;

  const promise = (async () => {
    const res = await doFetch(url);
    if (!res.ok) {
      throw new Error(`No se pudo cargar el catálogo de unidades (${res.status}).`);
    }
    const data = (await res.json()) as CurriculumManifest;
    if (!data || !Array.isArray(data.units)) {
      throw new Error('El archivo manifest.json tiene un formato inválido.');
    }
    if (!customFetch) {
      manifestCache = data;
    }
    return data;
  })();

  if (!customFetch) {
    manifestInFlight = promise.finally(() => {
      manifestInFlight = null;
    });
    return manifestInFlight;
  }

  return promise;
}

/**
 * Returns a previously downloaded unit from in-memory cache (if available).
 */
export function getCachedUnit(unitId: number): UnitData | undefined {
  return unitCache.get(unitId);
}

/**
 * Loads a single unit JSON on demand via fetch() and caches it in memory.
 * Concurrent calls for the same unit share a single network request.
 */
export async function fetchUnitById(
  unitId: number,
  manifestUnits?: UnitManifestItem[],
  customFetch?: FetchLike
): Promise<UnitData> {
  const cached = unitCache.get(unitId);
  if (cached) {
    return cached;
  }

  const pending = unitInFlight.get(unitId);
  if (pending) {
    return pending;
  }

  const manifestEntry =
    manifestUnits?.find((u) => u.id === unitId) ??
    manifestCache?.units.find((u) => u.id === unitId);
  const fileName = manifestEntry?.file ?? buildDefaultUnitFilename(unitId);
  const url = `${getBaseUrl()}data/units/${fileName}`;
  const doFetch = resolveFetch(customFetch);

  const promise = (async () => {
    const res = await doFetch(url);
    if (!res.ok) {
      throw new Error(
        `No se pudo cargar la unidad ${unitId} (${fileName}, HTTP ${res.status}).`
      );
    }
    const data = (await res.json()) as UnitData;
    if (!data || typeof data.id !== 'number' || !Array.isArray(data.exercises)) {
      throw new Error(`El archivo ${fileName} no tiene una estructura de unidad válida.`);
    }
    unitCache.set(unitId, data);
    return data;
  })();

  unitInFlight.set(unitId, promise);
  try {
    return await promise;
  } finally {
    unitInFlight.delete(unitId);
  }
}

/**
 * Clears in-memory manifest and unit caches (primarily for testing).
 */
export function clearUnitLoaderCache(): void {
  manifestCache = null;
  manifestInFlight = null;
  unitCache.clear();
  unitInFlight.clear();
}

function normalizeSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Accent-insensitive filter for browsing 100+ units by number, code, title, or topic.
 */
export function filterManifestUnits(
  units: UnitManifestItem[],
  query: string
): UnitManifestItem[] {
  const clean = normalizeSearchText(query);
  if (!clean) return units;

  const tokens = clean.split(/\s+/).filter(Boolean);
  return units.filter((u) => {
    const haystack = normalizeSearchText(
      `${u.number} u${u.number} unidad ${u.number} ${u.code} ${u.titleEs} ${u.subtitleEs} ${u.subtitleEn}`
    );
    return tokens.every((tok) => haystack.includes(tok));
  });
}
