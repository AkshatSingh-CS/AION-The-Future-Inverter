import assert from 'node:assert/strict';
import test from 'node:test';
import {evaluate, makeWorlds, optimize} from '../src/public/model.mjs';

const sample = () => makeWorlds(123, 'compound', 100, 2, 2);
function reject(worlds) {
  assert.throws(() => evaluate(0, worlds, 48, true), RangeError);
  assert.throws(() => optimize(worlds, 48, 4, 0.8), RangeError);
}

test('rejects malformed and sparse service vectors', () => {
  for (const mutate of [
    world => world.start.pop(),
    world => { world.start[0] = 101; },
    world => { delete world.start[0]; },
    world => world.shocks[0].pop(),
    world => { world.shocks[0][0] = NaN; },
    world => { world.shocks[0][0] = -1; },
    world => { world.shocks[0][0] = "2"; },
    world => { delete world.shocks[0]; },
    world => { world.recovery = Infinity; },
    world => { world.recovery = -1; },
  ]) {
    const worlds = sample();
    mutate(worlds[0]);
    reject(worlds);
  }
  reject([null]);
  reject(new Array(1));
});

test('rejects empty, oversized, or inconsistent week horizons', () => {
  for (const n of [0, 13]) {
    const worlds = sample();
    worlds[0].shocks = Array.from({length: n}, () => Array(6).fill(1));
    reject(worlds);
  }
  const worlds = sample();
  worlds[0].shocks.pop();
  reject(worlds);
});

test('generated worlds still produce finite and aligned details', () => {
  const worlds = sample();
  const result = optimize(worlds, 48, 4, 0.8);
  assert.ok(Number.isFinite(result.best.meanMin));
  assert.equal(result.best.traces.length, 3);
  assert.ok(result.best.series.every(line => line.length === 3));
  assert.deepEqual(result.best, evaluate(result.best.mask, worlds, 48, true));
});
