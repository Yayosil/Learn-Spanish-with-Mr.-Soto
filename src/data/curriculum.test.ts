import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS } from './units';

test('all 5 units have required blocks, 14-18 exercises each, >75 total, and all 6 mechanics used', () => {
  assert.equal(UNITS.length, 5);

  const seenIds = new Set<string>();
  const allMechanics = new Set<string>();
  const allScenes = new Set<string>();
  let totalExercises = 0;

  for (const unit of UNITS) {
    assert.ok(unit.theorySlides.length >= 2 && unit.theorySlides.length <= 3);
    assert.ok(
      unit.exercises.length >= 14 && unit.exercises.length <= 18,
      `Unit ${unit.id} has ${unit.exercises.length} exercises`
    );

    const practice = unit.exercises.filter((e) => e.block === 'practice');
    const exceptions = unit.exercises.filter((e) => e.block === 'exceptions');
    const finalBlock = unit.exercises.filter((e) => e.block === 'final');

    assert.ok(practice.length >= 8, `Unit ${unit.id} practice count`);
    assert.ok(exceptions.length >= 3, `Unit ${unit.id} exceptions count`);
    assert.equal(finalBlock.length, 4, `Unit ${unit.id} final block count`);

    for (const ex of unit.exercises) {
      assert.ok(!seenIds.has(ex.id), `Duplicate exercise id ${ex.id}`);
      seenIds.add(ex.id);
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

  assert.ok(totalExercises >= 75, `Expected >= 75 exercises, got ${totalExercises}`);
  assert.equal(allMechanics.size, 6, 'All 6 interactive mechanics must be used');
  assert.equal(allScenes.size, 6, 'All 6 cozy 3D scenes must be used');
});
