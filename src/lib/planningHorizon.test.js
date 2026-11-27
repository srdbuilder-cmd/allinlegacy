import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clampPlanningHorizon } from './planningHorizon.js';
import { projectScenario } from './projection.js';
import { createDefaultPlan } from '../state/defaults.js';

describe('clampPlanningHorizon', () => {
  it('defaults invalid values to 15', () => {
    assert.equal(clampPlanningHorizon(NaN), 15);
  });

  it('clamps to 5–40', () => {
    assert.equal(clampPlanningHorizon(3), 5);
    assert.equal(clampPlanningHorizon(50), 40);
    assert.equal(clampPlanningHorizon(25), 25);
  });
});

describe('long horizon projection', () => {
  it('emits one row per year through a 25-year horizon', () => {
    const plan = {
      ...createDefaultPlan(),
      careCosts: { ...createDefaultPlan().careCosts, totalYears: 25 },
    };
    const series = projectScenario(plan, 1);
    assert.equal(series.length, 25);
    assert.equal(series[24].year, 25);
  });
});