import assert from 'node:assert/strict';
import test from 'node:test';
import {makeWorlds, optimize} from '../src/public/model.mjs';

test('optimizer ranks affordable fallbacks when no plan reaches the target', () => {
  const worlds = makeWorlds(2027, 'compound', 120);
  const budget = 7;
  const confidence = 0.95;
  const {best, feasible, results} = optimize(worlds, 48, budget, confidence);

  assert.equal(feasible, 0);
  assert.ok(results.length > 1);
  assert.ok(results.every(plan => plan.cost <= budget && plan.success < confidence));

  const highestSuccess = Math.max(...results.map(plan => plan.success));
  const successLeaders = results.filter(plan => plan.success === highestSuccess);
  const highestMean = Math.max(...successLeaders.map(plan => plan.meanMin));
  const meanLeaders = successLeaders.filter(plan => plan.meanMin === highestMean);

  assert.equal(best.success, highestSuccess);
  assert.equal(best.meanMin, highestMean);
  assert.equal(best.cost, Math.min(...meanLeaders.map(plan => plan.cost)));
});
