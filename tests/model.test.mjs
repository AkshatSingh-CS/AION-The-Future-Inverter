import test from 'node:test';
import assert from 'node:assert/strict';
import {costOf, evaluate, interventions, makeWorlds, optimize} from '../src/public/model.mjs';

test('optimizer agrees with independent ordering for each scenario', () => {
  for (const scenario of ['compound', 'heat', 'network']) {
    const worlds = makeWorlds(42, scenario, 115, 24, 8);
    for (const [budget, confidence] of [[0, 0.95], [8, 0.8], [28, 0.5]]) {
      const target = 48;
      const candidates = Array.from({length: 2 ** interventions.length}, (_, mask) => mask)
        .filter(mask => costOf(mask) <= budget)
        .map(mask => evaluate(mask, worlds, target));

      const feasible = candidates.filter(result => result.success >= confidence);
      const sorted = (feasible.length ? feasible : candidates).slice().sort(
        feasible.length
          ? (a, b) => a.cost - b.cost || b.success - a.success || b.meanMin - a.meanMin || a.mask - b.mask
          : (a, b) => b.success - a.success || b.meanMin - a.meanMin || a.cost - b.cost || a.mask - b.mask
      );
      const actual = optimize(worlds, target, budget, confidence);
      assert.equal(actual.tested, candidates.length);
      assert.equal(actual.feasible, feasible.length);
      assert.equal(actual.best.mask, sorted[0].mask, scenario + ' budget ' + budget);
    }
  }
});

test('detailed evaluation agrees with summary and traces are bounded and ordered', () => {
  const worlds = makeWorlds(123, 'network', 150, 16, 6);
  for (const mask of [0, 1, 127, 255]) {
    const summary = evaluate(mask, worlds, 60);
    const {traces, series, ...detailed} = evaluate(mask, worlds, 60, true);
    assert.deepEqual(detailed, summary);
    assert.equal(series.length, worlds.length);
    assert.ok(series.every(line => line.length === 7));
    assert.equal(traces.length, 7);
    for (const [low, median, high] of traces) {
      assert.ok(0 <= low && low <= median && median <= high && high <= 100);
    }
    const minimums = series.map(line => Math.min(...line));
    assert.equal(summary.success, minimums.filter(value => value >= 60).length / worlds.length);
    assert.ok(Math.abs(summary.meanMin - minimums.reduce((a, b) => a + b, 0) / worlds.length) < 1e-10);
    minimums.sort((a, b) => a - b);
    assert.equal(summary.p10, minimums[Math.floor((minimums.length - 1) * 0.1)]);
    assert.ok(summary.systems.every(system => system.pass >= summary.success));
  }
});

test('world generation is repeatable and varies with seed without mutating worlds', () => {
  const worlds = makeWorlds(29, 'heat', 100, 10, 4);
  const before = structuredClone(worlds);
  assert.deepEqual(worlds, makeWorlds(29, 'heat', 100, 10, 4));
  assert.notDeepEqual(worlds, makeWorlds(30, 'heat', 100, 10, 4));
  optimize(worlds, 50, 8, 0.8);
  assert.deepEqual(worlds, before);
});
