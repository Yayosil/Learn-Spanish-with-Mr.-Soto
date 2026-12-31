import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { CurriculumManifest, SceneId, UnitData } from './types';

const VALID_SCENES = new Set<SceneId>([
  'estudio_profesor',
  'galeria_personas',
  'aula_objetos',
  'mesa_inventario',
  'taquilla_tienda',
  'cafeteria_charla',
]);

const VALID_MECHANICS = new Set([
  'scene_click_tag',
  'tray_sort',
  'word_transform',
  'spot_the_error',
  'diorama_count',
  'roleplay_dialogue',
]);

function loadManifestAndUnitsFromPublic(): {
  manifest: CurriculumManifest;
  units: UnitData[];
} {
  const dataRoot = path.resolve(process.cwd(), 'public/data');
  const manifestPath = path.join(dataRoot, 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'public/data/manifest.json must exist');

  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, 'utf8')
  ) as CurriculumManifest;

  assert.equal(typeof manifest.version, 'number');
  assert.ok(Array.isArray(manifest.units) && manifest.units.length >= 5);

  const units: UnitData[] = [];
  const seenUnitIds = new Set<number>();
  const seenFiles = new Set<string>();

  for (const entry of manifest.units) {
    assert.ok(!seenUnitIds.has(entry.id), `Duplicate manifest unit id ${entry.id}`);
    seenUnitIds.add(entry.id);
    assert.ok(!seenFiles.has(entry.file), `Duplicate manifest file ${entry.file}`);
    seenFiles.add(entry.file);
    assert.ok(VALID_SCENES.has(entry.sceneId), `Invalid sceneId ${entry.sceneId}`);

    const unitPath = path.join(dataRoot, 'units', entry.file);
    assert.ok(fs.existsSync(unitPath), `Missing unit JSON file: ${unitPath}`);

    const unit = JSON.parse(fs.readFileSync(unitPath, 'utf8')) as UnitData;
    assert.equal(unit.id, entry.id, `Unit id mismatch in ${entry.file}`);
    assert.equal(unit.code, entry.code, `Unit code mismatch in ${entry.file}`);
    assert.equal(
      unit.primarySceneId,
      entry.sceneId,
      `Unit sceneId mismatch in ${entry.file}`
    );
    assert.equal(
      unit.exercises.length,
      entry.exerciseCount,
      `Manifest exerciseCount mismatch for ${entry.file}`
    );
    units.push(unit);
  }

  return { manifest, units };
}

test('manifest.json and external unit JSONs validate all 5 units, 16 exercises each (80 total), all 6 mechanics and all 6 scenes', () => {
  const { manifest, units } = loadManifestAndUnitsFromPublic();
  assert.equal(manifest.units.length, 5);
  assert.deepEqual(
    manifest.units.map((u) => u.file),
    [
      'unit-001.json',
      'unit-002.json',
      'unit-003.json',
      'unit-004.json',
      'unit-005.json',
    ]
  );

  const seenIds = new Set<string>();
  const allMechanics = new Set<string>();
  const allScenes = new Set<string>();
  let totalExercises = 0;

  for (const unit of units) {
    assert.ok(unit.theorySlides.length >= 2 && unit.theorySlides.length <= 3);
    assert.equal(
      unit.exercises.length,
      16,
      `Unit ${unit.id} should have 16 exercises, got ${unit.exercises.length}`
    );

    const practice = unit.exercises.filter((e) => e.block === 'practice');
    const exceptions = unit.exercises.filter((e) => e.block === 'exceptions');
    const finalBlock = unit.exercises.filter((e) => e.block === 'final');

    assert.equal(practice.length, 9, `Unit ${unit.id} practice count`);
    assert.equal(exceptions.length, 3, `Unit ${unit.id} exceptions count`);
    assert.equal(finalBlock.length, 4, `Unit ${unit.id} final block count`);

    for (const ex of unit.exercises) {
      assert.ok(!seenIds.has(ex.id), `Duplicate exercise id ${ex.id}`);
      seenIds.add(ex.id);
      assert.ok(VALID_MECHANICS.has(ex.mechanic), `Invalid mechanic ${ex.mechanic}`);
      assert.ok(VALID_SCENES.has(ex.sceneId), `Invalid sceneId ${ex.sceneId}`);
      allMechanics.add(ex.mechanic);
      allScenes.add(ex.sceneId);
      assert.ok(ex.promptEs.length > 5);
      assert.ok(ex.promptEn.length > 5);
      if (ex.block === 'final') {
        assert.equal(ex.isFinalTest, true);
      }
    }
    totalExercises += unit.exercises.length;
  }

  assert.equal(totalExercises, 80, `Expected 80 total exercises, got ${totalExercises}`);
  assert.equal(allMechanics.size, 6, 'All 6 interactive mechanics must be used');
  assert.equal(allScenes.size, 6, 'All 6 cozy 3D scenes must be used');
});

test('external JSON curriculum preserves key A1-A2 grammar exceptions and excludes adult themes in U5', () => {
  const { units } = loadManifestAndUnitsFromPublic();
  const serializedAll = JSON.stringify(units).toLowerCase();

  for (const mustHave of [
    'piloto',
    'mapa',
    'foto',
    'sofá',
    'lápices',
    'paraguas',
    'habitaciones',
    'águila',
    'hacha',
    'aula',
  ]) {
    assert.ok(
      serializedAll.includes(mustHave),
      `Curriculum must still cover key exception "${mustHave}"`
    );
  }

  // Unit 5 must remain 100% kid-friendly
  const unit5Text = JSON.stringify(units[4]).toLowerCase();
  for (const forbidden of ['vino', 'socialista', 'musulmán', 'católico', 'abogado']) {
    assert.ok(
      !unit5Text.includes(forbidden),
      `Unit 5 must not contain adult topic "${forbidden}"`
    );
  }
});
